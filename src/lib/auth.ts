import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { query } from "./db";

export const COOKIE = "ftu_session";
export type User = { userid: number; username: string; employeeid: number; fullname: string; roles: string[] };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET chưa được cấu hình (tối thiểu 16 ký tự)");
  return s;
}
const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function createToken(userid: number) {
  const data = `${userid}.${Date.now() + 8 * 3600 * 1000}`;
  return `${data}.${sign(data)}`;
}

/** Đọc lại tài khoản và vai trò từ CSDL ở mỗi yêu cầu, nên khóa tài khoản có hiệu lực ngay. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [id, exp, sig] = token.split(".");
  if (!sig) return null;
  const good = Buffer.from(sign(`${id}.${exp}`));
  const given = Buffer.from(sig);
  if (good.length !== given.length || !timingSafeEqual(good, given) || Number(exp) < Date.now()) return null;
  const rows = await query<User>(
    `SELECT u.userid, u.username, u.employeeid, e.fullname,
            COALESCE(array_agg(r.rolename) FILTER (WHERE r.rolename IS NOT NULL), '{}')::text[] AS roles
       FROM user_account u
       JOIN employee e ON e.employeeid = u.employeeid
       LEFT JOIN user_role ur ON ur.userid = u.userid
       LEFT JOIN role r ON r.roleid = ur.roleid
      WHERE u.userid = $1 AND u.isactive
      GROUP BY u.userid, e.fullname`,
    [Number(id)],
  );
  return rows[0] ?? null;
}
