import { handle, HttpError } from "@/lib/api";
import { getRow, resource } from "@/lib/crud";
import { can } from "@/lib/permissions";
import { destroy, save } from "@/lib/save";

export const GET = handle(async (user, _req, { params }) => {
  const { resource: key, id } = await params;
  const r = resource(key);
  if (!can(user.roles, r.module)) throw new HttpError(403, "Bạn không có quyền xem dữ liệu này.");
  return getRow(r, id);
});
export const PUT = handle(async (user, req, { params }) => {
  const { resource: key, id } = await params;
  await save(user, key, id, await req.json());
});
export const DELETE = handle(async (user, _req, { params }) => {
  const { resource: key, id } = await params;
  await destroy(user, key, id);
});
