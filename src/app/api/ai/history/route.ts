import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";

export const GET = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong")) throw new HttpError(403, "Bạn không có quyền xem.");
  const sp = new URL(req.url).searchParams;
  return query(
    `SELECT g.*, u.username FROM pr_ai_generation g JOIN user_account u ON u.userid=g.user_id
      WHERE ($1::boolean IS FALSE OR g.is_favorite) AND ($2::text IS NULL OR g.kind=$2)
      ORDER BY g.created_at DESC LIMIT 50`,
    [sp.get("favorite") === "1", sp.get("kind")]);
});

// Sửa / yêu thích / xóa: chỉ người tạo hoặc Admin/Manager.
const Body = z.object({ id: z.number().int(), editedOutput: z.string().max(40000).optional(), favorite: z.boolean().optional(), remove: z.boolean().optional() });
export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Bạn không có quyền sửa.");
  const b = Body.parse(await req.json());
  const owner = [b.id, user.userid, can(user.roles, "truyenthong", "approve")];
  const where = "generation_id=$1 AND (user_id=$2 OR $3::boolean)";
  const rows = b.remove
    ? await query(`DELETE FROM pr_ai_generation WHERE ${where} RETURNING 1`, owner)
    : await query(
        `UPDATE pr_ai_generation SET edited_output=COALESCE($4, edited_output), is_favorite=COALESCE($5, is_favorite), updated_at=now()
          WHERE ${where} RETURNING 1`, [...owner, b.editedOutput ?? null, b.favorite ?? null]);
  if (!rows.length) throw new HttpError(403, "Chỉ người tạo hoặc quản lý được thay đổi mục này.");
});
