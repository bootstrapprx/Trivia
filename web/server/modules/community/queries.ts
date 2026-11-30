import { asc, desc, eq, sql } from "drizzle-orm";
import {
  communityPosts,
  communityReplies,
  users,
} from "../../../drizzle/schema";
import { getDb } from "../../_core/db";

async function requireCommunityDb() {
  const db = await getDb();
  if (!db) throw new Error("The community database is unavailable.");
  return db;
}

export function calculateContributionScore(posts: number, comments: number) {
  return Math.max(0, posts) * 3 + Math.max(0, comments) * 2;
}

export async function listCommunityPosts() {
  const db = await requireCommunityDb();
  return db
    .select({
      id: communityPosts.id,
      userId: communityPosts.userId,
      author: users.name,
      authorRole: users.role,
      title: communityPosts.title,
      body: communityPosts.body,
      tag: communityPosts.tag,
      createdAt: communityPosts.createdAt,
      replyCount: sql<number>`count(distinct community_replies.id)`,
    })
    .from(communityPosts)
    .leftJoin(users, eq(users.id, communityPosts.userId))
    .leftJoin(communityReplies, eq(communityReplies.postId, communityPosts.id))
    .groupBy(
      communityPosts.id,
      communityPosts.userId,
      users.name,
      users.role,
      communityPosts.title,
      communityPosts.body,
      communityPosts.tag,
      communityPosts.createdAt
    )
    .orderBy(desc(communityPosts.createdAt));
}

export async function addCommunityPost(
  userId: number,
  title: string,
  body: string,
  tag: string
) {
  const db = await requireCommunityDb();
  const result = await db
    .insert(communityPosts)
    .values({ userId, title, body, tag });
  const rows = await db
    .select()
    .from(communityPosts)
    .where(eq(communityPosts.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}

export async function listCommunityLeaderboard() {
  const db = await requireCommunityDb();
  const rows = await db
    .select({
      userId: users.id,
      name: users.name,
      role: users.role,
      posts: sql<number>`count(distinct community_posts.id)`,
      comments: sql<number>`count(distinct community_replies.id)`,
    })
    .from(users)
    .leftJoin(communityPosts, eq(communityPosts.userId, users.id))
    .leftJoin(communityReplies, eq(communityReplies.userId, users.id))
    .groupBy(users.id, users.name, users.role)
    .orderBy(
      desc(
        sql`count(distinct community_posts.id) * 3 + count(distinct community_replies.id) * 2`
      )
    )
    .limit(8);
  return rows
    .filter(row => Number(row.posts || 0) + Number(row.comments || 0) > 0)
    .map((row, index) => ({
      ...row,
      score: calculateContributionScore(
        Number(row.posts || 0),
        Number(row.comments || 0)
      ),
      position: index + 1,
    }));
}

export async function listCommunityReplies(postId: number) {
  const db = await requireCommunityDb();
  return db
    .select({
      id: communityReplies.id,
      postId: communityReplies.postId,
      body: communityReplies.body,
      author: users.name,
      authorRole: users.role,
      userId: communityReplies.userId,
      createdAt: communityReplies.createdAt,
    })
    .from(communityReplies)
    .leftJoin(users, eq(users.id, communityReplies.userId))
    .where(eq(communityReplies.postId, postId))
    .orderBy(asc(communityReplies.createdAt));
}

export async function addCommunityReply(
  userId: number,
  postId: number,
  body: string
) {
  const db = await requireCommunityDb();
  const post = await db
    .select({ id: communityPosts.id })
    .from(communityPosts)
    .where(eq(communityPosts.id, postId))
    .limit(1);
  if (!post[0]) throw new Error("The community post was not found.");
  const result = await db
    .insert(communityReplies)
    .values({ postId, userId, body });
  const rows = await db
    .select()
    .from(communityReplies)
    .where(eq(communityReplies.id, Number(result[0].insertId)))
    .limit(1);
  return rows[0];
}
