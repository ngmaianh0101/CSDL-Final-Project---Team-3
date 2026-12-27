import { z } from "zod";
import { handle } from "@/lib/api";
import { query } from "@/lib/db";
import { syncNotifications } from "@/lib/notifications";

export const GET = handle(async (user) => {
  await syncNotifications(user);
  const items = await query(
    `SELECT * FROM pr_notification WHERE user_id=$1 AND resolved_at IS NULL
      ORDER BY (read_at IS NOT NULL), CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END, created_at DESC LIMIT 200`, [user.userid]);
  return { items, unread: items.filter((i) => !i.read_at).length };
});
export const POST = handle(async (user, req) => {
  const { id } = z.object({ id: z.number().int().optional() }).parse(await req.json());
  await query("UPDATE pr_notification SET read_at=now() WHERE user_id=$1 AND read_at IS NULL AND ($2::bigint IS NULL OR notification_id=$2)", [user.userid, id ?? null]);
});
