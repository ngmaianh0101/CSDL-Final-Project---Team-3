// Nạp DỮ LIỆU MẪU và các tài khoản demo. Chỉ chạy khi database đang trống.
import { readFileSync } from "node:fs";
import { client, schema, hashPassword } from "./common.mjs";

const c = client();
await c.connect();
await c.query(`SET search_path TO ${schema()}`);
const n = await c.query("SELECT (SELECT count(*) FROM unit)+(SELECT count(*) FROM employee) AS n");
if (Number(n.rows[0].n) > 0) {
  console.log("Database đã có dữ liệu, không nạp dữ liệu mẫu.");
  await c.end();
  process.exit(0);
}
const password = process.env.DEMO_PASSWORD || "Ftu@2026";
// Tài khoản chỉ xem có thể có mật khẩu riêng để công khai cho người chấm bài.
const viewerPassword = process.env.VIEWER_PASSWORD || password;
// Trang công khai không được dùng mật khẩu mặc định (đã ghi trong mã nguồn công khai).
if (process.env.VERCEL && (password === "Ftu@2026" || viewerPassword === password)) {
  console.error("Trên Vercel hãy đặt DEMO_PASSWORD (khác mặc định) và VIEWER_PASSWORD (khác DEMO_PASSWORD).");
  process.exit(1);
}
await c.query("BEGIN");
await c.query(readFileSync(new URL("../db/sample_data.sql", import.meta.url), "utf8"));
const users = [
  [1, "admin", "Admin"], [6, "viewer", "Viewer"], [2, "truyenthong", "Communication Staff"],
  [3, "baochi", "Press Staff"], [4, "doitac", "Partnership Staff"], [5, "quanly", "Manager"],
];
for (const [employee, username, role] of users) {
  const u = await c.query(
    "INSERT INTO user_account (employeeid, username, passwordhash) VALUES ($1,$2,$3) RETURNING userid",
    [employee, username, hashPassword(username === "viewer" ? viewerPassword : password)],
  );
  await c.query("INSERT INTO user_role (userid, roleid) SELECT $1, roleid FROM role WHERE rolename=$2", [u.rows[0].userid, role]);
}
await c.query(readFileSync(new URL("../db/sample_hub.sql", import.meta.url), "utf8"));
await c.query("COMMIT");
await c.end();
console.log(`Đã nạp dữ liệu mẫu. Tài khoản: ${users.map((u) => u[1]).join(", ")}. Mật khẩu: ${process.env.VERCEL ? "theo biến môi trường" : password}`);
