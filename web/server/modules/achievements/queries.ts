import { and, asc, desc, eq } from "drizzle-orm";
import {
  type ShareCard,
  notifications,
  shareCardComments,
  shareCardPosts,
  shareCardReactions,
  shareCardReports,
  shareCards,
  users,
} from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

export function extractMentionTokens(body: string) {
  return (body.match(/@[A-Za-zÀ-ÿ0-9._-]+/g) || []).map(match =>
    match.slice(1).toLowerCase()
  );
}

export async function listShareCards(userId: number): Promise<ShareCard[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(shareCards)
    .where(eq(shareCards.userId, userId))
    .orderBy(desc(shareCards.createdAt))
    .limit(30);
}

export async function createShareCard(
  card: Omit<typeof shareCards.$inferInsert, "id" | "createdAt">
) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(shareCards).values(card);
  const rows = await db
    .select()
    .from(shareCards)
    .where(eq(shareCards.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function updateShareCard(
  userId: number,
  cardId: number,
  changes: Partial<
    Omit<typeof shareCards.$inferInsert, "id" | "userId" | "createdAt">
  >
) {
  const db = await getDb();
  if (!db) return undefined;
  await db
    .update(shareCards)
    .set(changes)
    .where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId)));
  const rows = await db
    .select()
    .from(shareCards)
    .where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId)))
    .limit(1);
  return rows[0];
}

export async function deleteShareCard(userId: number, cardId: number) {
  const db = await getDb();
  if (!db) return undefined;
  await db
    .delete(shareCards)
    .where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId)));
  return { success: true };
}

export async function listPublicShareCards(userId?: number) {
  const db = await getDb();
  if (!db) return [];
  const posts = await db
    .select()
    .from(shareCardPosts)
    .orderBy(desc(shareCardPosts.createdAt))
    .limit(40);
  const reactions = await db.select().from(shareCardReactions);
  return posts.map(post => ({
    ...post,
    likes: reactions.filter(
      reaction => reaction.postId === post.id && reaction.type === "like"
    ).length,
    celebrates: reactions.filter(
      reaction => reaction.postId === post.id && reaction.type === "celebrate"
    ).length,
    reacted: userId
      ? reactions
          .filter(
            reaction =>
              reaction.postId === post.id && reaction.userId === userId
          )
          .map(reaction => reaction.type)
      : [],
  }));
}

export async function publishShareCard(userId: number, cardId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const source = (
    await db
      .select()
      .from(shareCards)
      .where(and(eq(shareCards.id, cardId), eq(shareCards.userId, userId)))
      .limit(1)
  )[0];
  if (!source) return undefined;
  const result = await db.insert(shareCardPosts).values({
    userId,
    shareCardId: source.id,
    title: source.title,
    format: source.format,
    theme: source.theme,
    imageData: source.imageData,
    score: source.score,
    streak: source.streak,
  });
  const rows = await db
    .select()
    .from(shareCardPosts)
    .where(eq(shareCardPosts.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function toggleShareCardReaction(
  userId: number,
  postId: number,
  type: "like" | "celebrate"
) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await db
    .select()
    .from(shareCardReactions)
    .where(
      and(
        eq(shareCardReactions.postId, postId),
        eq(shareCardReactions.userId, userId),
        eq(shareCardReactions.type, type)
      )
    )
    .limit(1);
  if (existing[0]) {
    await db
      .delete(shareCardReactions)
      .where(eq(shareCardReactions.id, existing[0].id));
  } else {
    await db.insert(shareCardReactions).values({ postId, userId, type });
  }
  return { active: !existing[0] };
}

export async function listShareCardComments(postId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: shareCardComments.id,
      postId: shareCardComments.postId,
      userId: shareCardComments.userId,
      parentId: shareCardComments.parentId,
      author: users.name,
      body: shareCardComments.body,
      mentions: shareCardComments.mentions,
      createdAt: shareCardComments.createdAt,
    })
    .from(shareCardComments)
    .leftJoin(users, eq(users.id, shareCardComments.userId))
    .where(eq(shareCardComments.postId, postId))
    .orderBy(asc(shareCardComments.createdAt));
}

export async function addShareCardComment(
  userId: number,
  postId: number,
  body: string,
  parentId?: number
) {
  const db = await getDb();
  if (!db) return undefined;
  const post = (
    await db
      .select({ id: shareCardPosts.id, ownerId: shareCardPosts.userId })
      .from(shareCardPosts)
      .where(eq(shareCardPosts.id, postId))
      .limit(1)
  )[0];
  if (!post) return undefined;
  const names = extractMentionTokens(body);
  const allUsers = await db
    .select({ id: users.id, name: users.name })
    .from(users);
  const mentioned = allUsers.filter(
    user => user.name && names.includes(user.name.split(" ")[0].toLowerCase())
  );
  const mentions = mentioned.map(user => user.id);
  const result = await db.insert(shareCardComments).values({
    postId,
    userId,
    parentId: parentId || null,
    body,
    mentions: JSON.stringify(mentions),
  });
  const recipients = new Set([post.ownerId, ...mentioned.map(user => user.id)]);
  recipients.delete(userId);
  for (const recipient of Array.from(recipients)) {
    await db.insert(notifications).values({
      userId: recipient,
      actorId: userId,
      postId,
      type: "comment",
      message: mentioned.some(user => user.id === recipient)
        ? "Você foi mencionado em um comentário."
        : "Alguém comentou no seu card de ranking.",
    });
  }
  return (
    await db
      .select()
      .from(shareCardComments)
      .where(eq(shareCardComments.id, Number(result[0].insertId)))
      .limit(1)
  )[0];
}

export async function createShareCardReport(
  reporterId: number,
  postId: number,
  reason: string
) {
  const db = await getDb();
  if (!db) return undefined;
  const post = (
    await db
      .select({ id: shareCardPosts.id, ownerId: shareCardPosts.userId })
      .from(shareCardPosts)
      .where(eq(shareCardPosts.id, postId))
      .limit(1)
  )[0];
  if (!post) return undefined;
  const result = await db.insert(shareCardReports).values({
    postId,
    reporterId,
    reason,
    status: "pending",
  });
  if (post.ownerId !== reporterId) {
    await db.insert(notifications).values({
      userId: post.ownerId,
      actorId: reporterId,
      postId,
      type: "report",
      message: "Seu card foi encaminhado para moderação.",
    });
  }
  return (
    await db
      .select()
      .from(shareCardReports)
      .where(eq(shareCardReports.id, Number(result[0].insertId)))
      .limit(1)
  )[0];
}
