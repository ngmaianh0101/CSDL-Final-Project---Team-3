import { handle, HttpError } from "@/lib/api";
import { calendarItems } from "@/lib/calendar";
import { can } from "@/lib/permissions";

export const GET = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong")) throw new HttpError(403, "Bạn không có quyền xem lịch.");
  const sp = new URL(req.url).searchParams;
  const from = sp.get("from") ?? "", to = sp.get("to") ?? "";
  if (![from, to].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))) throw new HttpError(400, "Khoảng ngày không hợp lệ.");
  return calendarItems(from, to);
});
