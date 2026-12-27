"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Badge, Empty, ErrorBox, fmtDateTime, Loading, PageTitle, toast, useApi } from "@/components/ui";

export default function Notifications() {
  const router = useRouter();
  const { data, error, reload } = useApi<any>("/api/notifications");
  const [type, setType] = useState("");
  const [unread, setUnread] = useState(false);
  const read = async (id?: number) => {
    try { await api("/api/notifications", "POST", { id }); window.dispatchEvent(new Event("notifications")); reload(); }
    catch (e: any) { toast(e.message, false); }
  };
  const items = (data?.items ?? []).filter((n: any) => (!type || n.type === type) && (!unread || !n.read_at));
  return (
    <>
      <PageTitle title="Notification Center" sub="Nhắc việc được tính từ trạng thái hiện tại trong CSDL; việc đã xử lý sẽ tự rời danh sách.">
        <button className="btn" onClick={() => read()}>Đánh dấu tất cả đã đọc</button>
      </PageTitle>
      <div className="card">
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-200 p-3">
          <select className="input !w-auto" aria-label="Loại thông báo" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Mọi loại</option>{[...new Set<string>(data?.items.map((n: any) => n.type))].map((t) => <option key={t}>{t}</option>)}
          </select>
          <label className="flex gap-1"><input type="checkbox" checked={unread} onChange={(e) => setUnread(e.target.checked)} /> Chỉ chưa đọc</label>
          <span className="text-stone-500">{items.length} thông báo · {data?.unread ?? 0} chưa đọc</span>
        </div>
        {error ? <ErrorBox message={error} /> : !data ? <Loading /> : !items.length ? <Empty text="Không có thông báo." /> : (
          <ul>{items.map((n: any) => (
            <li key={n.notification_id} className={`flex flex-wrap items-center gap-3 border-b border-stone-100 p-3 ${n.read_at ? "" : "bg-brand-50"}`}>
              <Badge value={n.priority} />
              <button className="min-w-64 flex-1 text-left" onClick={async () => { await read(n.notification_id); router.push(n.link); }}>
                <span className="block font-medium">{n.title}</span>
                <span className="block text-stone-600">{n.message}</span>
                <span className="text-xs text-stone-500">{n.type} · Phụ trách: {n.assignee ?? "chưa phân công"} · {fmtDateTime(n.created_at)}</span>
              </button>
              {!n.read_at && <button className="btn" onClick={() => read(n.notification_id)}>Đã đọc</button>}
            </li>))}</ul>
        )}
      </div>
    </>
  );
}
