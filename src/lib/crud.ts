import type { PoolClient } from "pg";
import { getResource } from "@/modules";
import type { Resource } from "@/modules/types";
import { HttpError } from "./api";
import { query, type Row } from "./db";

// Mọi tên bảng/cột đều lấy từ định nghĩa trong src/modules (danh sách trắng);
// giá trị người dùng nhập luôn truyền qua tham số $1, $2...

export const resource = (key: string): Resource => {
  const r = getResource(key);
  if (!r) throw new HttpError(404, "Không tìm thấy chức năng.");
  return r;
};

/** Cột tính thêm (không lưu trong CSDL). */
const COMPUTED: Record<string, string> = {
  "noi-dung": `, (SELECT v.productionstatus FROM content_version v WHERE v.contentid = t.contentid AND v.iscurrent) AS current_status`,
  "yeu-cau-bao-chi": `, CASE WHEN t.responsedate IS NOT NULL THEN 'Đã phản hồi' WHEN t.responsedecision IS NOT NULL THEN 'Đang xử lý' ELSE 'Mới' END AS derived_status`,
};

function refColumns(r: Resource) {
  return r.fields
    .filter((f) => f.ref)
    .map((f) => {
      const target = resource(f.ref!);
      return `, (SELECT ${target.label} FROM ${target.table} r WHERE r.${target.pk[0]} = t.${f.name}) AS ${f.name}__label`;
    })
    .join("");
}

const selectSql = (r: Resource) => `SELECT t.*${refColumns(r)}${COMPUTED[r.key] ?? ""} FROM ${r.table} t`;

export function rowId(r: Resource, row: Row) {
  return r.pk.map((k) => row[k]).join("-");
}
function whereId(r: Resource, id: string) {
  const parts = id.split("-").map(Number);
  if (parts.length !== r.pk.length || parts.some((n) => !Number.isSafeInteger(n) || n <= 0))
    throw new HttpError(404, "Mã bản ghi không hợp lệ.");
  return { sql: r.pk.map((k, i) => `t.${k} = $${i + 1}`).join(" AND "), params: parts };
}

export async function getRow(r: Resource, id: string) {
  const w = whereId(r, id);
  const rows = await query(`${selectSql(r)} WHERE ${w.sql}`, w.params);
  if (!rows[0]) throw new HttpError(404, "Bản ghi không tồn tại hoặc đã bị xóa.");
  return { ...rows[0], _id: id } as Row;
}

export async function listRows(r: Resource, sp: URLSearchParams, all = false) {
  const params: unknown[] = [];
  const where: string[] = [];
  const p = (v: unknown) => `$${params.push(v)}`;

  const q = sp.get("q")?.trim();
  if (q) {
    const like = p(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    const cols = r.fields.filter((f) => f.search).map((f) => `t.${f.name}::text ILIKE ${like}`);
    for (const f of r.fields.filter((f) => f.ref && f.list)) {
      const target = resource(f.ref!);
      cols.push(`EXISTS (SELECT 1 FROM ${target.table} r WHERE r.${target.pk[0]} = t.${f.name} AND (${target.label}) ILIKE ${like})`);
    }
    if (cols.length) where.push(`(${cols.join(" OR ")})`);
  }
  for (const f of r.fields) {
    const v = sp.get(`f_${f.name}`);
    if (!v) continue;
    if (v === "__null") where.push(`t.${f.name} IS NULL`);
    else if (f.type === "ref" || f.type === "number") {
      if (!/^\d+$/.test(v)) throw new HttpError(400, "Bộ lọc không hợp lệ.");
      where.push(`t.${f.name} = ${p(Number(v))}`);
    } else if (f.type === "bool") where.push(`t.${f.name} = ${p(v === "true")}`);
    else where.push(`t.${f.name}::text = ${p(v)}`);
  }

  const sortable = new Set([...r.fields.map((f) => f.name), ...r.pk]);
  const sort = sortable.has(sp.get("sort") ?? "") ? sp.get("sort")! : r.sort.col;
  const dir = (sp.get("dir") ?? r.sort.dir) === "asc" ? "ASC" : "DESC";
  const pageSize = all ? 10000 : 10;
  const page = all ? 1 : Math.max(1, Number(sp.get("page")) || 1);
  const whereSql = where.length ? ` WHERE ${where.join(" AND ")}` : "";

  const [{ n }] = await query(`SELECT count(*)::int AS n FROM ${r.table} t${whereSql}`, params);
  const rows = await query(
    `${selectSql(r)}${whereSql} ORDER BY t.${sort} ${dir} NULLS LAST, ${r.pk.map((k) => `t.${k} DESC`).join(", ")}
     LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    params,
  );
  return { rows: rows.map((row): Row => ({ ...row, _id: rowId(r, row) })), total: n as number, page, pageSize, sort, dir: dir.toLowerCase() };
}

export async function options(r: Resource, parent?: { column: string; value: number }) {
  const where = parent ? `WHERE r.${parent.column} = $1` : "";
  return query(
    `SELECT r.${r.pk[0]} AS value, ${r.label} AS label FROM ${r.table} r ${where} ORDER BY 2 LIMIT 2000`,
    parent ? [parent.value] : [],
  );
}

export async function insert(c: PoolClient, r: Resource, data: Row) {
  // Bỏ trường rỗng để CSDL tự dùng giá trị mặc định (ngày tạo, v.v.)
  const cols = Object.keys(data).filter((k) => data[k] !== null && data[k] !== undefined);
  const res = await c.query(
    `INSERT INTO ${r.table} (${cols.join(", ")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING ${r.pk.join(", ")}`,
    cols.map((k) => data[k]),
  );
  return rowId(r, res.rows[0]);
}

export async function update(c: PoolClient, r: Resource, id: string, data: Row) {
  const w = whereId(r, id);
  const cols = Object.keys(data);
  if (!cols.length) return;
  const res = await c.query(
    `UPDATE ${r.table} t SET ${cols.map((k, i) => `${k} = $${w.params.length + i + 1}`).join(", ")} WHERE ${w.sql}`,
    [...w.params, ...cols.map((k) => data[k])],
  );
  if (!res.rowCount) throw new HttpError(404, "Bản ghi không tồn tại.");
}

export async function lockRow(c: PoolClient, r: Resource, id: string) {
  const w = whereId(r, id);
  const res = await c.query(`SELECT * FROM ${r.table} t WHERE ${w.sql} FOR UPDATE`, w.params);
  if (!res.rows[0]) throw new HttpError(404, "Bản ghi không tồn tại.");
  return res.rows[0] as Row;
}

export async function remove(c: PoolClient, r: Resource, id: string) {
  const w = whereId(r, id);
  await c.query(`DELETE FROM ${r.table} t WHERE ${w.sql}`, w.params);
}
