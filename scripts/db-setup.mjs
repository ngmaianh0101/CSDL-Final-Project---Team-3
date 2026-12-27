// Tạo database (nếu chưa có), schema, 31 bảng gốc và 6 vai trò.
import { readFileSync } from "node:fs";
import { client, schema } from "./common.mjs";
import { databaseUrl } from "../src/lib/db-url.mjs";

const url = new URL(databaseUrl() ?? "");
const dbName = decodeURIComponent(url.pathname.slice(1));
const admin = new URL(url);
admin.pathname = "/postgres";

try {
  const a = client(admin.toString());
  await a.connect();
  const r = await a.query("SELECT 1 FROM pg_database WHERE datname=$1", [dbName]);
  if (!r.rowCount) {
    await a.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
    console.log("Đã tạo database", dbName);
  }
  await a.end();
} catch (e) {
  console.log("Bỏ qua bước tạo database:", e.message);
}

const c = client();
await c.connect();
const s = schema();
const has = await c.query("SELECT to_regclass($1) AS t", [`${s}.content_version`]);
await c.query("BEGIN");
await c.query(`CREATE SCHEMA IF NOT EXISTS ${s}`);
await c.query(`SET LOCAL search_path TO ${s}`);
if (has.rows[0].t) console.log(`Schema ${s} đã có bảng, không tạo lại.`);
else {
  await c.query(readFileSync(new URL("../db/001_baseline.sql", import.meta.url), "utf8"));
  console.log(`Đã tạo 31 bảng trong schema ${s}.`);
}
await c.query(readFileSync(new URL("../db/010_roles.sql", import.meta.url), "utf8"));
await c.query(readFileSync(new URL("../db/101_smart_hub.sql", import.meta.url), "utf8"));
await c.query("COMMIT");
await c.end();
console.log("Xong.");
