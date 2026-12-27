import { handle, HttpError } from "@/lib/api";
import { resource } from "@/lib/crud";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";

export const GET = handle(async (user, req) => {
  const sp = new URL(req.url).searchParams;
  const r = resource(sp.get("entity") ?? "");
  if (!can(user.roles, r.module)) throw new HttpError(403, "Không có quyền.");
  return query(
    `SELECT h.*, e.fullname FROM pr_status_history h LEFT JOIN user_account u ON u.userid=h.changed_by LEFT JOIN employee e ON e.employeeid=u.employeeid
      WHERE h.entity=$1 AND h.entity_id=$2 ORDER BY h.history_id DESC LIMIT 50`, [r.key, sp.get("id") ?? ""]);
});
