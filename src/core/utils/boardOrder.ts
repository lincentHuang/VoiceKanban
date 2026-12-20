import type { Board } from "../types/task";

/**
 * The user's own board order. Stored beside the boards rather than on them because Firestore
 * keeps boards in a map (which loses array order), and a field on a shared board would push one
 * member's order onto everyone else.
 */
export interface BoardOrder {
  ids: string[];
  updatedAt: string;
}

/** Most recent reorder wins, so a stale device can't undo one made elsewhere. */
export function newerBoardOrder(a?: BoardOrder | null, b?: BoardOrder | null): BoardOrder | null {
  if (!a || !b) return a || b || null;
  return new Date(b.updatedAt).getTime() > new Date(a.updatedAt).getTime() ? b : a;
}

/** Sorts boards by the saved order; boards it doesn't know about (newly created) go last. */
export function sortBoardsByOrder(boards: Board[], order?: BoardOrder | null): Board[] {
  if (!order) return boards;
  const rank = new Map(order.ids.map((id, index) => [id, index]));
  const rankOf = (b: Board) => rank.get(b.id) ?? order.ids.length;
  return [...boards].sort((a, b) => rankOf(a) - rankOf(b));
}
