import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { analytics } from "@/lib/analytics";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";

export const GET = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong")) throw new HttpError(403, "Không có quyền.");
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (id) {
    const [r] = await query("SELECT * FROM pr_report WHERE report_id=$1", [id]);
    if (!r) throw new HttpError(404, "Không tìm thấy báo cáo.");
    return r;
  }
  return query(`SELECT r.report_id, r.created_at, p.planname FROM pr_report r JOIN communication_plan p ON p.planid=r.plan_id ORDER BY r.report_id DESC LIMIT 30`);
});
export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Không có quyền lưu báo cáo.");
  const { planId } = z.object({ planId: z.number().int().positive() }).parse(await req.json());
  const a = await analytics({ plan: planId });
  if (!a.campaigns[0]) throw new HttpError(404, "Không tìm thấy chiến dịch.");
  const [ai] = await query("SELECT COALESCE(edited_output, output) AS text, model, created_at FROM pr_ai_generation WHERE kind='evaluation' AND plan_id=$1 ORDER BY generation_id DESC LIMIT 1", [planId]);
  const [row] = await query("INSERT INTO pr_report (plan_id, snapshot, created_by) VALUES ($1,$2,$3) RETURNING report_id",
    [planId, JSON.stringify({ campaign: a.campaigns[0], total: a.total, byChannel: a.byChannel, evaluation: ai ?? null }), user.userid]);
  return row;
});
