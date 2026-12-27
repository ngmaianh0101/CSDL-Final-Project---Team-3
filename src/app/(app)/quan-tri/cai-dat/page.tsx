"use client";
import { api, PageTitle, toast, useApi } from "@/components/ui";

export default function Settings() {
  const { data } = useApi<{ configured: boolean; model: string | null }>("/api/ai/generate");
  return (
    <>
      <PageTitle title="Cài đặt" />
      <div className="grid max-w-3xl gap-3">
        <form className="card space-y-3 p-4" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget, f = new FormData(form);
          try { await api("/api/users", "POST", { action: "password", current: f.get("current"), next: f.get("next") }); toast("Đã đổi mật khẩu."); form.reset(); }
          catch (err: any) { toast(err.message, false); }
        }}>
          <h2 className="font-semibold">Đổi mật khẩu</h2>
          <label className="block">Mật khẩu hiện tại<input name="current" type="password" className="input" required autoComplete="current-password" /></label>
          <label className="block">Mật khẩu mới (tối thiểu 8 ký tự)<input name="next" type="password" className="input" required minLength={8} autoComplete="new-password" /></label>
          <button className="btn btn-primary">Đổi mật khẩu</button>
        </form>
        <div className="card p-4">
          <h2 className="font-semibold">Dịch vụ AI</h2>
          <p className="mt-1">{!data ? "Đang kiểm tra…" : data.configured ? `Đã cấu hình (mô hình: ${data.model}).` : "Chưa cấu hình. Đặt AI_API_KEY trong file .env trên máy chủ rồi khởi động lại."}</p>
        </div>
      </div>
    </>
  );
}
