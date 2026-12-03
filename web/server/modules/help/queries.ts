import { desc, eq } from "drizzle-orm";
import { supportTickets, type InsertSupportTicket } from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

export async function createSupportTicket(input: {
  userId: number | null;
  name: string;
  email: string;
  category: InsertSupportTicket["category"];
  subject: string;
  message: string;
  platform: "web" | "mobile";
}) {
  const db = await getDb();
  if (!db) {
    throw new Error("Banco de dados indisponível no momento.");
  }

  const [result] = await db.insert(supportTickets).values({
    userId: input.userId,
    name: input.name,
    email: input.email,
    category: input.category,
    subject: input.subject,
    message: input.message,
    platform: input.platform,
    status: "open",
  });

  const insertId =
    typeof (result as { insertId?: unknown })?.insertId === "number"
      ? (result as { insertId: number }).insertId
      : 0;

  return {
    id: insertId,
    status: "open" as const,
    createdAt: new Date(),
  };
}

export async function listUserSupportTickets(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, userId))
    .orderBy(desc(supportTickets.createdAt))
    .limit(20);
}
