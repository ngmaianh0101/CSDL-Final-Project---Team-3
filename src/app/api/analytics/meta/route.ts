import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { can } from "@/lib/permissions";

export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Bạn không có quyền sửa.");
  const b = z.object({ planId: z.number().int(), objective: z.string().max(2000), priority: z.enum(["High", "Medium", "Low"]) }).parse(await req.json());
  await query(
    `INSERT INTO pr_campaign_meta (plan_id, objective, priority) VALUES ($1,$2,$3)
     ON CONFLICT (plan_id) DO UPDATE SET objective=EXCLUDED.objective, priority=EXCLUDED.priority`, [b.planId, b.objective, b.priority]);
});
