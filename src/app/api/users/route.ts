import { z } from "zod";
import { handle, HttpError } from "@/lib/api";
import { query, transaction } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { can } from "@/lib/permissions";

const list = () => query(
  `SELECT u.userid, u.username, u.isactive, u.employeeid, e.fullname,
          COALESCE(array_agg(ur.roleid) FILTER (WHERE ur.roleid IS NOT NULL), '{}')::int[] AS roleids
     FROM user_account u JOIN employee e USING (employeeid) LEFT JOIN user_role ur ON ur.userid = u.userid
    GROUP BY u.userid, e.fullname ORDER BY u.username`);

export const GET = handle(async (user) => {
  if (!can(user.roles, "quantri")) throw new HttpError(403, "Chỉ Admin được quản trị người dùng.");
  return {
    users: await list(),
    roles: await query("SELECT roleid, rolename, description FROM role ORDER BY roleid"),
    employees: await query("SELECT employeeid, fullname FROM employee e WHERE NOT EXISTS (SELECT 1 FROM user_account u WHERE u.employeeid = e.employeeid) ORDER BY fullname"),
  };
});

const password = z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(200);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), employeeid: z.number().int(), username: z.string().trim().min(3, "Tên đăng nhập tối thiểu 3 ký tự").max(100), password, roleids: z.array(z.number().int()).min(1, "Chọn ít nhất một vai trò") }),
  z.object({ action: z.literal("update"), userid: z.number().int(), isactive: z.boolean(), roleids: z.array(z.number().int()), password: password.optional() }),
  z.object({ action: z.literal("password"), current: z.string(), next: password }),
]);

export const POST = handle(async (user, req) => {
  const b = body.parse(await req.json());
  if (b.action === "password") {
    const [u] = await query("SELECT passwordhash FROM user_account WHERE userid = $1", [user.userid]);
    if (!verifyPassword(b.current, u.passwordhash)) throw new HttpError(400, "Mật khẩu hiện tại không đúng.");
    await query("UPDATE user_account SET passwordhash = $1 WHERE userid = $2", [hashPassword(b.next), user.userid]);
    return;
  }
  if (!can(user.roles, "quantri", "write")) throw new HttpError(403, "Chỉ Admin được quản trị người dùng.");
  await transaction(async (c) => {
    let id: number;
    if (b.action === "create") {
      const r = await c.query("INSERT INTO user_account (employeeid, username, passwordhash) VALUES ($1,$2,$3) RETURNING userid", [b.employeeid, b.username, hashPassword(b.password)]);
      id = r.rows[0].userid;
    } else {
      id = b.userid;
      if (id === user.userid) {
        const admin = await c.query("SELECT 1 FROM role WHERE rolename='Admin' AND roleid = ANY($1)", [b.roleids]);
        if (!b.isactive || !admin.rowCount) throw new HttpError(409, "Không thể tự khóa hoặc tự bỏ quyền Admin của mình.");
      }
      await c.query("UPDATE user_account SET isactive = $1 WHERE userid = $2", [b.isactive, id]);
      if (b.password) await c.query("UPDATE user_account SET passwordhash = $1 WHERE userid = $2", [hashPassword(b.password), id]);
      await c.query("DELETE FROM user_role WHERE userid = $1", [id]);
    }
    for (const roleid of b.roleids) await c.query("INSERT INTO user_role (userid, roleid) VALUES ($1,$2)", [id, roleid]);
  });
});
