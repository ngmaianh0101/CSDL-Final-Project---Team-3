import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { transaction, query } from "@/lib/db";
import { can } from "@/lib/permissions";

const num = z.preprocess((v) => (v === "" || v === undefined || v === null ? null : Number(v)), z.number({ error: "Chỉ số phải là số" }).int("Chỉ số phải là số nguyên").min(0, "Chỉ số không được âm").nullable());
const Row = z.object({
  plan_id: z.coerce.number().int().positive("Chọn chiến dịch"), channel_id: z.coerce.number().int().positive("Chọn kênh"),
  metric_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày phải dạng YYYY-MM-DD"),
  reach: num, impressions: num, video_views: num, likes: num, comments: num, shares: num,
}).refine((r) => [r.reach, r.impressions, r.video_views, r.likes, r.comments, r.shares].some((v) => v !== null), "Nhập ít nhất một chỉ số");
const Body = z.object({ source: z.enum(["manual", "import"]).optional(), rows: z.array(Row).min(1).max(500, "Tối đa 500 dòng mỗi lần") })
  .or(z.object({ remove: z.number().int() }));

export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Bạn không có quyền nhập KPI.");
  const b = Body.parse(await req.json());
  if ("rows" in b) {
    await transaction(async (c) => {
      for (const r of b.rows)
        await c.query(
          `INSERT INTO pr_kpi_metric (plan_id, channel_id, metric_date, reach, impressions, video_views, likes, comments, shares, source, entered_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [r.plan_id, r.channel_id, r.metric_date, r.reach, r.impressions, r.video_views, r.likes, r.comments, r.shares, b.source ?? "manual", user.userid]);
    });
    return { inserted: b.rows.length };
  }
  await query("DELETE FROM pr_kpi_metric WHERE metric_id=$1", [b.remove]);
});
