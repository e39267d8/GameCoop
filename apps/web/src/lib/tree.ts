import { db, games, users } from "@opengame/db";
import { and, asc, eq, or } from "drizzle-orm";

export interface TreeNode {
  id: number;
  title: string;
  authorId: number;
  authorNickname: string;
  parentId: number | null;
  rootId: number | null;
  depth: number;
  licenseCode: string;
  children: TreeNode[];
}

export async function getDerivativeTree(gameId: number): Promise<{
  root: TreeNode | null;
  totalNodes: number;
  directChildrenCount: number;
  parentNode: { id: number; title: string; authorId: number; authorNickname: string } | null;
}> {
  try {
    const [target] = await db
      .select({
        id: games.id,
        rootId: games.rootId,
        parentId: games.parentId,
      })
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);

    if (!target) {
      return { root: null, totalNodes: 0, directChildrenCount: 0, parentNode: null };
    }

    const rootId = target.rootId ?? target.id;
    const rows = await db
      .select({
        id: games.id,
        title: games.title,
        authorId: games.authorId,
        authorNickname: users.nickname,
        parentId: games.parentId,
        rootId: games.rootId,
        depth: games.depth,
        licenseCode: games.licenseCode,
      })
      .from(games)
      .innerJoin(users, eq(games.authorId, users.id))
      .where(
        and(
          eq(games.status, "live"),
          or(eq(games.id, rootId), eq(games.rootId, rootId))
        )
      )
      .orderBy(asc(games.depth), asc(games.createdAt));

    const map = new Map<number, TreeNode>();
    for (const r of rows) {
      map.set(r.id, { ...r, children: [] });
    }

    let root: TreeNode | null = null;
    for (const node of map.values()) {
      if (node.parentId && map.has(node.parentId)) {
        map.get(node.parentId)!.children.push(node);
      } else if (node.id === rootId) {
        root = node;
      }
    }

    const currentNode = map.get(gameId);
    const parentNode =
      target.parentId && map.has(target.parentId)
        ? {
            id: map.get(target.parentId)!.id,
            title: map.get(target.parentId)!.title,
            authorId: map.get(target.parentId)!.authorId,
            authorNickname: map.get(target.parentId)!.authorNickname,
          }
        : null;

    return {
      root,
      totalNodes: rows.length,
      directChildrenCount: currentNode?.children.length ?? 0,
      parentNode,
    };
  } catch {
    return { root: null, totalNodes: 0, directChildrenCount: 0, parentNode: null };
  }
}
