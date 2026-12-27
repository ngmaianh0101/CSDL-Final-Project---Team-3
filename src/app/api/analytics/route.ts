import { handle, HttpError } from "@/lib/api";
import { analytics, parseFilters } from "@/lib/analytics";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";

export const GET = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong")) throw new HttpError(403, "Bạn không có quyền xem phân tích.");
  return {
    ...(await analytics(parseFilters(new URL(req.url).searchParams))),
    plans: await query("SELECT planid AS value, planname AS label FROM communication_plan WHERE status<>'Cancelled' ORDER BY startdate DESC"),
    channels: await query("SELECT channelid AS value, channelname AS label FROM channel ORDER BY channelid"),
  };
});
