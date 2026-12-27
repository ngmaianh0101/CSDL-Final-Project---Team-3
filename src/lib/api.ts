import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { currentUser, type User } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Đổi lỗi PostgreSQL thành thông báo tiếng Việt dễ hiểu. */
function dbMessage(e: any): [number, string] | null {
  switch (e?.code) {
    case "23503":
      return String(e.message).includes("update or delete")
        ? [409, "Không thể xóa: bản ghi đang được dữ liệu khác tham chiếu (giữ lại lịch sử)."]
        : [409, "Liên kết không hợp lệ: bản ghi được chọn không tồn tại hoặc không khớp (ví dụ đầu mối không thuộc cơ quan báo chí đã chọn)."];
    case "23505": return [409, "Dữ liệu bị trùng với bản ghi đã có."];
    case "23514": return [400, "Dữ liệu vi phạm ràng buộc (kiểm tra ngày kết thúc ≥ ngày bắt đầu, giá trị không âm, trạng thái hợp lệ)."];
    case "23502": return [400, `Thiếu trường bắt buộc: ${e.column}.`];
    case "22001": return [400, "Nội dung nhập quá dài."];
    case "22003": return [400, "Giá trị số quá lớn."];
    case "22007": case "22008": case "22P02": return [400, "Định dạng dữ liệu không hợp lệ."];
    case "P0001": return [409, e.message];
    default: return null;
  }
}

export function handle(fn: (user: User, req: Request, ctx: any) => Promise<unknown>) {
  return async (req: Request, ctx: any) => {
    try {
      const origin = req.headers.get("origin");
      if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host"))
        throw new HttpError(403, "Yêu cầu không hợp lệ.");
      const user = await currentUser();
      if (!user) throw new HttpError(401, "Phiên đăng nhập đã hết hạn.");
      const result = await fn(user, req, ctx);
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (e: any) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: e.issues.map((i) => i.message).join("; ") }, { status: 400 });
      if (e instanceof SyntaxError) return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
      const known = dbMessage(e);
      if (known) return NextResponse.json({ error: known[1] }, { status: known[0] });
      console.error(e);
      return NextResponse.json({ error: "Lỗi máy chủ. Kiểm tra kết nối PostgreSQL và xem cửa sổ chạy dự án." }, { status: 500 });
    }
  };
}
