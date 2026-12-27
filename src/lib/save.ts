import type { PoolClient } from "pg";
import type { User } from "./auth";
import { HttpError } from "./api";
import { insert, lockRow, remove, resource, update } from "./crud";
import { transaction, type Row } from "./db";
import { can } from "./permissions";
import { afterDelete, beforeDelete, beforeSave } from "./rules";
import { buildSchema, editableFields } from "./schema";

const STATUS_FIELDS = ["status", "productionstatus", "approvalstatus", "publicationstatus", "relationshipstatus"];

export async function logStatus(c: PoolClient, user: User, entity: string, id: string | number, field: string, oldV: unknown, newV: unknown) {
  if ((oldV ?? null) === (newV ?? null)) return;
  await c.query(
    "INSERT INTO pr_status_history (entity, entity_id, field, old_value, new_value, changed_by) VALUES ($1,$2,$3,$4,$5,$6)",
    [entity, String(id), field, oldV ?? null, newV ?? null, user.userid],
  );
}

/** Đường lưu dữ liệu DUY NHẤT: kiểm tra quyền → Zod → quy tắc nghiệp vụ → ghi → lịch sử. */
export async function saveIn(c: PoolClient, user: User, key: string, id: string | null, body: Row) {
  const r = resource(key);
  if (!can(user.roles, r.module, "write")) throw new HttpError(403, "Bạn không có quyền thêm/sửa dữ liệu này.");
  if (id && r.appendOnly) throw new HttpError(403, "Bản ghi lịch sử không được sửa.");
  const old = id ? await lockRow(c, r, id) : undefined;
  // Khi sửa, trường không gửi lên được giữ nguyên giá trị cũ.
  const merged = old ? { ...Object.fromEntries(editableFields(r, false).map((f) => [f.name, old[f.name]])), ...body } : body;
  const data = buildSchema(r, !id).parse(merged) as Row;
  await beforeSave[key]?.({ c, user, data, old });
  const newId = id ?? (await insert(c, r, data));
  if (id) await update(c, r, id, data);

  if (key === "phe-duyet") {
    const prev = await c.query("SELECT approvalstatus FROM approval WHERE versionid=$1 AND approvalid<$2 ORDER BY approvalid DESC LIMIT 1", [data.versionid, Number(newId)]);
    await logStatus(c, user, "phien-ban", data.versionid, "approvalstatus", prev.rows[0]?.approvalstatus, data.approvalstatus);
    // Bị từ chối = yêu cầu chỉnh sửa: chuyển phiên bản về "Chờ biên tập".
    if (data.approvalstatus === "Rejected") {
      const v = await lockRow(c, resource("phien-ban"), String(data.versionid));
      await c.query("UPDATE content_version SET productionstatus='Pending Editing' WHERE versionid=$1", [data.versionid]);
      await logStatus(c, user, "phien-ban", data.versionid, "productionstatus", v.productionstatus, "Pending Editing");
    }
  } else
    for (const field of STATUS_FIELDS)
      if (field in data) await logStatus(c, user, key, newId, field, old?.[field], data[field]);
  return newId;
}
export const save = (user: User, key: string, id: string | null, body: Row) => transaction((c) => saveIn(c, user, key, id, body));

export async function destroy(user: User, key: string, id: string) {
  const r = resource(key);
  if (!can(user.roles, r.module, "write")) throw new HttpError(403, "Bạn không có quyền xóa.");
  if (r.appendOnly) throw new HttpError(403, "Bản ghi lịch sử không được xóa.");
  await transaction(async (c) => {
    const old = await lockRow(c, r, id);
    await beforeDelete[key]?.({ c, old });
    await remove(c, r, id);
    await afterDelete[key]?.({ c, old });
  });
}
