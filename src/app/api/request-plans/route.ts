import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";

export const GET = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong")) throw new HttpError(403, "Không có quyền.");
  const id = Number(new URL(req.url).searchParams.get("requestId"));
  return query("SELECT p.planid, p.planname, p.status FROM pr_request_plan rp JOIN communication_plan p ON p.planid=rp.plan_id WHERE rp.request_id=$1", [id || 0]);
});
export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Không có quyền.");
  const b = z.object({ requestId: z.number().int(), planId: z.number().int(), remove: z.boolean().optional() }).parse(await req.json());
  await query(b.remove ? "DELETE FROM pr_request_plan WHERE request_id=$1 AND plan_id=$2" : "INSERT INTO pr_request_plan (request_id, plan_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [b.requestId, b.planId]);
});
