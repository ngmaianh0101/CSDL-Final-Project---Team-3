import { handle, HttpError } from "@/lib/api";
import { listRows, resource } from "@/lib/crud";
import { csvResponse } from "@/lib/csv";
import { can } from "@/lib/permissions";
import { save } from "@/lib/save";
import { ALL_STATUS_LABELS } from "@/modules/statuses";

export const GET = handle(async (user, req, { params }) => {
  const r = resource((await params).resource);
  if (!can(user.roles, r.module)) throw new HttpError(403, "Bạn không có quyền xem dữ liệu này.");
  const sp = new URL(req.url).searchParams;
  if (sp.get("format") !== "csv") return listRows(r, sp);
  const { rows } = await listRows(r, sp, true);
  return csvResponse(r.key, r.fields.map((f) => f.label), rows.map((row) =>
    r.fields.map((f) => (f.ref ? row[`${f.name}__label`] : f.type === "select" ? (ALL_STATUS_LABELS[row[f.name]] ?? row[f.name]) : row[f.name]))));
});
export const POST = handle(async (user, req, { params }) => ({ id: await save(user, (await params).resource, null, await req.json()) }));
