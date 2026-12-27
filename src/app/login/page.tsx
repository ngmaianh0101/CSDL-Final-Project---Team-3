"use client";
import { useState } from "react";
import { api, ErrorBox } from "@/components/ui";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-brand-900 p-4">
      <img src="/ftu-campus.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-brand-900/70" />
      <form className="card relative w-full max-w-sm shadow-xl space-y-3 p-6" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true); setError("");
        try { await api("/api/auth/login", "POST", Object.fromEntries(f)); location.href = "/"; }
        catch (err: any) { setError(err.message); setBusy(false); }
      }}>
        <h1 className="text-lg font-semibold text-brand-700">FTU Smart Communication Hub</h1>
        <p className="text-stone-600">Phòng Truyền thông và Quan hệ đối ngoại</p>
        <label className="block font-medium">Tên đăng nhập<input name="username" className="input mt-1" autoComplete="username" required autoFocus /></label>
        <label className="block font-medium">Mật khẩu<input name="password" type="password" className="input mt-1" autoComplete="current-password" required /></label>
        {error && <ErrorBox message={error} />}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
      </form>
    </main>
  );
}
