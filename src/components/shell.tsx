"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Bell, CalendarDays, Handshake, LayoutDashboard, LogOut, Megaphone, Menu, Newspaper, Settings, Sparkles } from "lucide-react";
import { can } from "@/lib/permissions";
import { api, Toaster, useApi } from "./ui";

type Item = [label: string, href: string];
export function Shell({ user, children }: { user: { fullname: string; roles: string[] }; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const roles = user.roles;
  const { data: notes, reload } = useApi<{ unread: number }>("/api/notifications");
  useEffect(() => {
    setOpen(false); reload();
    window.addEventListener("notifications", reload);
    return () => window.removeEventListener("notifications", reload);
  }, [path, reload]);

  const groups: { title: string; icon: any; items: Item[] }[] = [];
  const add = (show: boolean, title: string, icon: any, items: Item[]) => show && groups.push({ title, icon, items });
  const tt = can(roles, "truyenthong");
  add(true, "Smart Tools", Sparkles, [
    ...(tt ? ([["AI Communication Assistant", "/tro-ly-ai"], ["Smart Content Calendar", "/lich"], ["Campaign Analytics", "/phan-tich"]] as Item[]) : []),
    ["Notification Center", "/thong-bao"],
  ]);
  add(tt, "Truyền thông", Megaphone, [["Kế hoạch truyền thông", "/m/ke-hoach"], ["Phân công", "/m/phan-cong"], ["Sự kiện", "/m/su-kien"], ["Quản lý nội dung", "/m/noi-dung"], ["Phiên bản nội dung", "/m/phien-ban"], ["Phê duyệt", "/m/phe-duyet"], ["Lịch & kết quả đăng", "/m/dang-tai"], ["Tư liệu", "/m/tai-lieu"], ["Kênh truyền thông", "/m/kenh"], ["Loại nội dung", "/m/loai-noi-dung"], ["Yêu cầu từ nội bộ", "/m/yeu-cau-noi-bo"]]);
  add(can(roles, "baochi"), "Báo chí và cộng đồng", Newspaper, [["Cơ quan báo chí", "/m/co-quan-bao-chi"], ["Đầu mối báo chí", "/m/dau-moi-bao-chi"], ["Lịch sử làm việc", "/m/tuong-tac-bao-chi"], ["Yêu cầu báo chí", "/m/yeu-cau-bao-chi"], ["Hoạt động cộng đồng", "/m/hoat-dong-cong-dong"], ["Đơn vị phối hợp", "/m/don-vi-phoi-hop"], ["Quy định và giá trị", "/m/quy-dinh"], ["Tài nguyên dùng chung", "/m/tai-nguyen"]]);
  add(can(roles, "doitac"), "Đối tác và hợp tác", Handshake, [["Danh sách đối tác", "/m/doi-tac"], ["Đầu mối đối tác", "/m/dau-moi-doi-tac"], ["Đề xuất hợp tác", "/m/de-xuat"], ["Chương trình hợp tác", "/m/chuong-trinh"], ["Đối tác tham gia", "/m/tham-gia-hop-tac"], ["Thỏa thuận hợp tác", "/m/thoa-thuan"], ["Quản lý tài trợ", "/m/tai-tro"]]);
  add(true, "Quản trị hệ thống", Settings, [
    ...(can(roles, "danhmuc") ? ([["Đơn vị", "/m/don-vi"], ["Nhân sự", "/m/nhan-su"]] as Item[]) : []),
    ...(can(roles, "quantri") ? ([["Người dùng", "/quan-tri/nguoi-dung"]] as Item[]) : []),
    ["Phân quyền", "/quan-tri/phan-quyen"], ["Cài đặt", "/quan-tri/cai-dat"],
  ]);

  const link = (label: string, href: string) => (
    <Link key={href} href={href} className={`block rounded-md px-3 py-1.5 ${path === href || path.startsWith(href + "/") ? "bg-white font-semibold text-brand-900" : "text-brand-100 hover:bg-white/10"}`}>{label}</Link>
  );
  return (
    <div className="flex min-h-screen">
      <aside className={`${open ? "fixed inset-y-0 left-0 z-40 block" : "hidden"} w-64 shrink-0 overflow-y-auto bg-brand-900 p-3 lg:sticky lg:top-0 lg:block lg:h-screen`}>
        <div className="px-3 pb-3 pt-1 text-white"><div className="text-base font-bold">FTU Smart Communication Hub</div><div className="text-xs text-brand-100">Truyền thông & Quan hệ đối ngoại</div></div>
        <Link href="/" className={`mb-2 flex items-center gap-2 rounded-md px-3 py-1.5 ${path === "/" ? "bg-white font-semibold text-brand-900" : "text-white hover:bg-white/10"}`}><LayoutDashboard className="size-4" /> Tổng quan</Link>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title} className="mb-3">
            <div className="flex items-center gap-2 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/60"><g.icon className="size-3.5" /> {g.title}</div>
            {g.items.map(([l, h]) => link(l, h))}
          </nav>
        ))}
      </aside>
      {open && <button className="fixed inset-0 z-30 bg-black/30 lg:hidden" aria-label="Đóng menu" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-stone-200 bg-white px-4 py-2.5">
          <button className="btn lg:!hidden" aria-label="Mở menu" onClick={() => setOpen(true)}><Menu className="size-4" /></button>
          <span className="mr-auto hidden text-stone-500 sm:block">Trường Đại học Ngoại thương</span>
          <Link href="/thong-bao" className="btn relative ml-auto sm:ml-0" aria-label={`Thông báo: ${notes?.unread ?? 0} chưa đọc`}>
            <Bell className="size-4" />
            {!!notes?.unread && <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-brand-600 px-1 text-center text-xs text-white">{notes.unread}</span>}
          </Link>
          <span className="text-right leading-tight"><b className="block">{user.fullname}</b><span className="text-xs text-stone-500">{roles.join(", ") || "Chưa có vai trò"}</span></span>
          <button className="btn" title="Đăng xuất" aria-label="Đăng xuất" onClick={async () => { await api("/api/auth/logout", "POST"); location.href = "/login"; }}><LogOut className="size-4" /></button>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
