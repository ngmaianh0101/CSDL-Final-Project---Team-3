// Tạo tài khoản Admin đầu tiên cho dữ liệu thật:
//   npm run create-admin -- "Họ tên" tendangnhap matkhau
import { client, schema, hashPassword } from "./common.mjs";

const [fullname, username, password] = process.argv.slice(2);
if (!fullname || !username || !password || password.length < 8) {
  console.log('Cách dùng: npm run create-admin -- "Họ tên" tendangnhap matkhau (tối thiểu 8 ký tự)');
  process.exit(1);
}
const c = client();
await c.connect();
await c.query(`SET search_path TO ${schema()}`);
await c.query("BEGIN");
const e = await c.query("INSERT INTO employee (fullname) VALUES ($1) RETURNING employeeid", [fullname]);
const u = await c.query(
  "INSERT INTO user_account (employeeid, username, passwordhash) VALUES ($1,$2,$3) RETURNING userid",
  [e.rows[0].employeeid, username, hashPassword(password)],
);
await c.query("INSERT INTO user_role (userid, roleid) SELECT $1, roleid FROM role WHERE rolename='Admin'", [u.rows[0].userid]);
await c.query("COMMIT");
await c.end();
console.log("Đã tạo tài khoản", username);
