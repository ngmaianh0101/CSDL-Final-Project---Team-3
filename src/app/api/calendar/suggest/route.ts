import { handle, HttpError } from "@/lib/api";
import { can } from "@/lib/permissions";
import { suggestions } from "@/lib/scheduling";

export const GET = handle(async (user) => {
  if (!can(user.roles, "truyenthong")) throw new HttpError(403, "Bạn không có quyền xem.");
  return suggestions();
});
