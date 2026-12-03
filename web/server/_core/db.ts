import fs from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../../drizzle/schema";
import { ENV } from "./env";

export {
  type LearningLayer,
  learningLayerOrder,
} from "../../shared/learningLayers";

let _db: ReturnType<typeof drizzle> | null = null;
let _migrated = false;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

const IDEMPOTENT_MYSQL_DDL_ERRNOS = new Set([1050, 1060, 1061, 1091, 1826]);

function extractMysqlErrno(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const direct = (error as { errno?: unknown }).errno;
  if (typeof direct === "number") return direct;
  const cause = (error as { cause?: unknown }).cause;
  if (
    cause &&
    typeof cause === "object" &&
    typeof (cause as { errno?: unknown }).errno === "number"
  ) {
    return (cause as { errno: number }).errno;
  }
  return null;
}

export async function ensureDbMigrated() {
  if (_migrated || !process.env.DATABASE_URL) return;
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  const journalPath = path.join(migrationsFolder, "meta", "_journal.json");
  if (!fs.existsSync(journalPath)) {
    _migrated = true;
    return;
  }
  const journal = JSON.parse(fs.readFileSync(journalPath, "utf-8")) as {
    entries?: Array<{ tag: string }>;
  };
  const entries = journal.entries ?? [];

  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database handle unavailable");
      await db.execute(
        sql.raw(
          "CREATE TABLE IF NOT EXISTS `__trivia_schema_migrations` (`tag` varchar(180) NOT NULL PRIMARY KEY, `applied_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP)"
        )
      );
      const [appliedRows] = (await db.execute(
        sql.raw("SELECT `tag` FROM `__trivia_schema_migrations`")
      )) as unknown as [Array<{ tag: string }>];
      const applied = new Set((appliedRows || []).map(r => r.tag));

      for (const entry of entries) {
        if (applied.has(entry.tag)) continue;
        const sqlFile = path.join(migrationsFolder, `${entry.tag}.sql`);
        if (!fs.existsSync(sqlFile)) continue;
        const rawSql = fs.readFileSync(sqlFile, "utf-8");
        const statements = rawSql
          .split(/--> statement-breakpoint|;\s*(?:\r?\n|$)/g)
          .map(part => part.trim())
          .filter(Boolean);
        for (const stmt of statements) {
          try {
            await db.execute(sql.raw(stmt));
          } catch (stmtErr) {
            const errno = extractMysqlErrno(stmtErr);
            if (errno !== null && IDEMPOTENT_MYSQL_DDL_ERRNOS.has(errno)) {
              continue;
            }
            throw stmtErr;
          }
        }
        await db.execute(
          sql`INSERT IGNORE INTO __trivia_schema_migrations (tag) VALUES (${entry.tag})`
        );
      }

      _migrated = true;
      console.log("[Database] Drizzle migrations verified successfully.");
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (attempt === 12) {
        console.error("[Database] Migration failed after retries:", msg);
        throw error;
      }
      console.warn(`[Database] Waiting for MySQL (${attempt}/12): ${msg}`);
      _db = null;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] === undefined) continue;
    values[field] = user[field] ?? null;
    updateSet[field] = user[field] ?? null;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db
    .insert(users)
    .values(values)
    .onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return result[0];
}

export async function acceptUserTerms(userId: number, version: string) {
  const db = await getDb();
  if (!db) throw new Error("Database handle unavailable");
  const acceptedAt = new Date();
  await db
    .update(users)
    .set({
      termsStatus: "accepted",
      termsVersion: version,
      termsAcceptedAt: acceptedAt,
    })
    .where(eq(users.id, userId));
  return {
    termsStatus: "accepted" as const,
    termsVersion: version,
    termsAcceptedAt: acceptedAt,
  };
}
