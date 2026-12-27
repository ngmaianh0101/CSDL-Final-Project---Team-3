import { NextResponse } from "next/server";
import { COOKIE, createToken } from "@/lib/auth";
import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";

const fails = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();
    const key = String(username ?? "").toLowerCase().slice(0, 100);
    const f = fails.get(key);
    if (f && f.n >= 5 && f.until > Date.now())
      return NextResponse.json({ error: "Sai quá nhiều lần. Thử lại sau 5 phút." }, { status: 429 });
    const [u] = await query("SELECT userid, passwordhash, isactive FROM user_account WHERE lower(username) = $1", [key]);
    if (!u || !u.isactive || !verifyPassword(String(password ?? ""), u.passwordhash)) {
      fails.set(key, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 5 * 60000 });
      return NextResponse.json({ error: "Sai tên đăng nhập hoặc mật khẩu, hoặc tài khoản đã khóa." }, { status: 401 });
    }
    fails.delete(key);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, createToken(u.userid), {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 8 * 3600,
      secure: req.headers.get("x-forwarded-proto") === "https",
    });
    return res;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Không kết nối được cơ sở dữ liệu. Kiểm tra PostgreSQL và file .env." }, { status: 500 });
  }
}
