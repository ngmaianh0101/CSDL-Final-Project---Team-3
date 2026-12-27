import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { generate } from "@/lib/ai/provider";
import { SYSTEM } from "@/lib/ai/prompts";
import { rateLimit, saveGeneration } from "@/lib/ai/store";
import { analytics } from "@/lib/analytics";
import { can } from "@/lib/permissions";

export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Bạn không có quyền dùng đánh giá AI.");
  const { planId } = z.object({ planId: z.number().int().positive() }).parse(await req.json());
  const a = await analytics({ plan: planId });
  const camp = a.campaigns[0];
  if (!camp) throw new HttpError(404, "Không tìm thấy chiến dịch.");
  if (!a.total.rows) throw new HttpError(409, "Chiến dịch chưa có dữ liệu KPI nên không thể đánh giá. Hãy nhập hoặc import KPI trước.");
  rateLimit(user.userid);
  const data = { chien_dich: camp, tong: a.total, theo_kenh: a.byChannel, theo_ngay: a.byDate };
  const sample = a.total.sample_rows > 0 ? "LƯU Ý: số liệu có chứa DỮ LIỆU MẪU, phải nói rõ điều này ngay đầu báo cáo." : "";
  const out = await generate(SYSTEM, `Phân tích hiệu quả chiến dịch CHỈ dựa trên số liệu dưới đây. ${sample}
Giá trị null nghĩa là chưa đo: nói rõ thiếu dữ liệu, không suy đoán. Không có chỉ tiêu (target) thì không kết luận đạt/không đạt chỉ tiêu, chỉ so sánh tương đối.
Trình bày: 1. Đánh giá tổng quan  2. Chỉ số hoạt động tốt  3. Chỉ số còn yếu  4. So sánh kênh  5. Vấn đề cần cải thiện  6. Đề xuất cho chiến dịch tiếp theo.
<du_lieu_he_thong>
${JSON.stringify(data)}
</du_lieu_he_thong>`);
  return saveGeneration(user, { kind: "evaluation", title: `Đánh giá: ${camp.planname}`, input: { planId, data }, output: out.text, model: out.model, planId });
});
