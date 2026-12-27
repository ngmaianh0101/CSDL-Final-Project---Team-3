import pg from "pg";
import { databaseUrl } from "../src/lib/db-url.mjs";
import { randomBytes, scryptSync } from "node:crypto";

export function client(url = databaseUrl()) {
  if (!url) {
    console.error("Thiếu DATABASE_URL. Hãy sao chép .env.example thành .env rồi sửa mật khẩu.");
    process.exit(1);
  }
  return new pg.Client({ connectionString: url });
}
export const schema = () => {
  const s = process.env.DB_SCHEMA || "pr";
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error("DB_SCHEMA không hợp lệ");
  return s;
};
export const hashPassword = (pw) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${scryptSync(pw, salt, 64).toString("hex")}`;
};
