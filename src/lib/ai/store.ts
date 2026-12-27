import type { User } from "../auth";
import { HttpError } from "../api";
import { query } from "../db";

const recent = new Map<number, number[]>();
/** Tối đa 10 lần gọi AI mỗi phút cho một tài khoản. */
export function rateLimit(userid: number) {
  const now = Date.now();
  const list = (recent.get(userid) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= 10) throw new HttpError(429, "Bạn gọi AI quá nhanh. Đợi một phút rồi thử lại.");
  recent.set(userid, [...list, now]);
}

export async function saveGeneration(user: User, g: { kind: string; title: string; input: unknown; output: string; model: string; eventId?: number; planId?: number }) {
  const [row] = await query(
    `INSERT INTO pr_ai_generation (user_id, kind, title, input, output, model, event_id, plan_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [user.userid, g.kind, g.title.slice(0, 255), JSON.stringify(g.input), g.output, g.model, g.eventId ?? null, g.planId ?? null]);
  return row;
}
