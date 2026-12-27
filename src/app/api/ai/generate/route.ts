import { handle, HttpError } from "@/lib/api";
import { buildContext } from "@/lib/ai/context";
import { AiRequest, buildPrompt, SYSTEM } from "@/lib/ai/prompts";
import { aiConfig, generate } from "@/lib/ai/provider";
import { rateLimit, saveGeneration } from "@/lib/ai/store";
import { can } from "@/lib/permissions";

export const GET = handle(async () => {
  const c = aiConfig();
  return { configured: c.configured, model: c.configured ? c.model : null };
});

export const POST = handle(async (user, req) => {
  if (!can(user.roles, "truyenthong", "write")) throw new HttpError(403, "Bạn không có quyền dùng trợ lý AI.");
  const input = AiRequest.parse(await req.json());
  rateLimit(user.userid);
  const context = await buildContext(input.eventId, input.planId);
  const out = await generate(SYSTEM, buildPrompt(input, context));
  return saveGeneration(user, { kind: input.kind, title: input.name, input, output: out.text, model: out.model, eventId: input.eventId, planId: input.planId });
});
