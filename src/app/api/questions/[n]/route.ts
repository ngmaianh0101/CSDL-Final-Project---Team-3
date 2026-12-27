import { handle, HttpError } from "@/lib/api";
import { csvResponse } from "@/lib/csv";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";
import { QUESTIONS } from "@/lib/questions";
import { ALL_STATUS_LABELS } from "@/modules/statuses";

export const GET = handle(async (user, req, { params }) => {
  const n = Number((await params).n);
  const q = QUESTIONS.find((x) => x.n === n);
  if (!q) throw new HttpError(404, "Không có câu hỏi này.");
  if (!can(user.roles, q.module)) throw new HttpError(403, "Bạn không có quyền xem dữ liệu này.");
  const sp = new URL(req.url).searchParams;
  const args: unknown[] = [];
  if (q.month) {
    const m = sp.get("month") ?? "";
    if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(m)) throw new HttpError(400, "Hãy chọn tháng và năm.");
    args.push(`${m}-01`);
  }
  const rows = await query(q.sql, args);
  if (sp.get("format") === "csv")
    return csvResponse(`cau-hoi-${n}`, q.columns.map((c) => c.label),
      rows.map((r) => q.columns.map((c) => (c.type === "status" ? (ALL_STATUS_LABELS[r[c.key]] ?? r[c.key]) : r[c.key]))));
  return { rows };
});
