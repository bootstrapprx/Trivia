import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  adminPermissions,
  shareCardPosts,
  shareCardReports,
  users,
} from "../../../drizzle/schema";
import { getDb } from "../../_core/db";
import { adminProcedure } from "../../_core/trpc";

export type AdminCapability = "import" | "moderate";

export async function hasAdminCapability(
  userId: number,
  capability: AdminCapability
) {
  const db = await getDb();
  if (!db) return false;
  const row = (
    await db
      .select()
      .from(adminPermissions)
      .where(eq(adminPermissions.userId, userId))
      .limit(1)
  )[0];
  if (!row) return true;
  return capability === "import"
    ? row.canImportContent === 1
    : row.canModerateFeed === 1;
}

export const importAdminProcedure = adminProcedure.use(
  async ({ ctx, next }) => {
    if (!(await hasAdminCapability(ctx.user.id, "import"))) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Você não tem permissão para importar conteúdo.",
      });
    }
    return next({ ctx });
  }
);

export const moderateAdminProcedure = adminProcedure.use(
  async ({ ctx, next }) => {
    if (!(await hasAdminCapability(ctx.user.id, "moderate"))) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Você não tem permissão para moderar o feed.",
      });
    }
    return next({ ctx });
  }
);

export async function listAdminPermissions() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      userId: adminPermissions.userId,
      name: users.name,
      email: users.email,
      canImportContent: adminPermissions.canImportContent,
      canModerateFeed: adminPermissions.canModerateFeed,
    })
    .from(adminPermissions)
    .leftJoin(users, eq(users.id, adminPermissions.userId))
    .orderBy(asc(users.name));
}

export async function upsertAdminPermissions(
  userId: number,
  canImportContent: boolean,
  canModerateFeed: boolean
) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = (
    await db
      .select()
      .from(adminPermissions)
      .where(eq(adminPermissions.userId, userId))
      .limit(1)
  )[0];
  if (existing) {
    await db
      .update(adminPermissions)
      .set({
        canImportContent: canImportContent ? 1 : 0,
        canModerateFeed: canModerateFeed ? 1 : 0,
      })
      .where(eq(adminPermissions.userId, userId));
  } else {
    await db.insert(adminPermissions).values({
      userId,
      canImportContent: canImportContent ? 1 : 0,
      canModerateFeed: canModerateFeed ? 1 : 0,
    });
  }
  return { userId, canImportContent, canModerateFeed };
}

export function isDestructiveModerationDecision(
  decision: "dismissed" | "removed"
) {
  return decision === "removed";
}

export async function listShareCardReports(filters?: {
  status?: "pending" | "reviewed" | "removed" | "dismissed";
  reason?: string;
  from?: Date;
  to?: Date;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.status)
    conditions.push(eq(shareCardReports.status, filters.status));
  if (filters?.reason) {
    conditions.push(
      sql`lower(${shareCardReports.reason}) like ${`%${filters.reason.toLowerCase()}%`}`
    );
  }
  if (filters?.from)
    conditions.push(sql`${shareCardReports.createdAt} >= ${filters.from}`);
  if (filters?.to)
    conditions.push(sql`${shareCardReports.createdAt} <= ${filters.to}`);
  return db
    .select({
      id: shareCardReports.id,
      postId: shareCardReports.postId,
      reason: shareCardReports.reason,
      status: shareCardReports.status,
      createdAt: shareCardReports.createdAt,
      title: shareCardPosts.title,
    })
    .from(shareCardReports)
    .innerJoin(shareCardPosts, eq(shareCardPosts.id, shareCardReports.postId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(shareCardReports.createdAt));
}

export async function reviewShareCardReport(
  adminId: number,
  reportId: number,
  decision: "dismissed" | "removed"
) {
  const db = await getDb();
  if (!db) return undefined;
  const report = (
    await db
      .select()
      .from(shareCardReports)
      .where(eq(shareCardReports.id, reportId))
      .limit(1)
  )[0];
  if (!report) return undefined;
  await db
    .update(shareCardReports)
    .set({ status: decision, reviewedBy: adminId, reviewedAt: new Date() })
    .where(eq(shareCardReports.id, reportId));
  if (isDestructiveModerationDecision(decision)) {
    await db.delete(shareCardPosts).where(eq(shareCardPosts.id, report.postId));
  }
  return { success: true, decision };
}
