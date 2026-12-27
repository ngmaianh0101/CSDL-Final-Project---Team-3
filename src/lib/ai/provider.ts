// Lớp tích hợp AI, chỉ chạy ở máy chủ. API key đọc từ biến môi trường, không bao giờ gửi về trình duyệt.
import { HttpError } from "../api";

export function aiConfig() {
  const provider = process.env.AI_PROVIDER === "openai" ? "openai" : "anthropic";
  const key = process.env.AI_API_KEY || "";
  const model = process.env.AI_MODEL || (provider === "anthropic" ? "claude-sonnet-5-6" : "");
  const base = (process.env.AI_BASE_URL || (provider === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1")).replace(/\/$/, "");
  return { provider, key, model, base, configured: !!(key && model) };
}

export async function generate(system: string, prompt: string): Promise<{ text: string; model: string }> {
  const c = aiConfig();
  if (!c.configured) throw new HttpError(503, "Chưa cấu hình dịch vụ AI. Hãy đặt AI_API_KEY trong file .env rồi khởi động lại website.");
  const anthropic = c.provider === "anthropic";
  let res: Response;
  try {
    res = await fetch(anthropic ? `${c.base}/v1/messages` : `${c.base}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(anthropic ? { "x-api-key": c.key, "anthropic-version": "2023-06-01" } : { authorization: `Bearer ${c.key}` }),
      },
      body: JSON.stringify(anthropic
        ? { model: c.model, max_tokens: 4000, system, messages: [{ role: "user", content: prompt }] }
        : { model: c.model, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw new HttpError(504, "Dịch vụ AI không phản hồi. Hãy thử lại.");
  }
  if (!res.ok) {
    console.error("AI error", res.status, (await res.text()).slice(0, 500));
    const why = res.status === 401 || res.status === 403 ? "API key không hợp lệ" : res.status === 429 ? "vượt hạn mức sử dụng" : res.status === 404 ? "sai tên mô hình hoặc địa chỉ" : `mã lỗi ${res.status}`;
    throw new HttpError(502, `Dịch vụ AI từ chối yêu cầu (${why}).`);
  }
  const data: any = await res.json();
  let text: string = anthropic
    ? (data.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n")
    : data.choices?.[0]?.message?.content ?? "";
  if (!text.trim()) throw new HttpError(502, "AI trả về kết quả rỗng. Hãy thử lại.");
  if (data.stop_reason === "max_tokens" || data.choices?.[0]?.finish_reason === "length") text += "\n\n[Kết quả bị cắt do quá dài]";
  return { text, model: c.model };
}
