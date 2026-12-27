"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getResource } from "@/modules";
import type { CalItem } from "@/lib/calendar";
import type { Suggestion } from "@/lib/scheduling";
import { api, Badge, Empty, ErrorBox, fmtDate, Loading, Modal, PageTitle, toast, useApi } from "./ui";
import { ResourceForm } from "./resource";

const STAGES: Record<CalItem["stage"], [string, string]> = {
  planning: ["Đang lên kế hoạch", "bg-stone-100 border-stone-400"], producing: ["Đang sản xuất", "bg-sky-50 border-sky-500"],
  pending: ["Chờ phê duyệt", "bg-amber-50 border-amber-500"], approved: ["Đã phê duyệt", "bg-teal-50 border-teal-600"],
  scheduled: ["Đã lên lịch", "bg-violet-50 border-violet-500"], published: ["Đã đăng / hoàn thành", "bg-emerald-100 border-emerald-700"],
  overdue: ["Quá hạn", "bg-red-50 border-red-600"],
};
const TYPE: Record<CalItem["type"], string> = { event: "Sự kiện", plan: "Chiến dịch", deadline: "Deadline", publication: "Đăng bài" };
const iso = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => new Date(s + "T00:00:00Z");
const add = (s: string, n: number) => iso(new Date(parse(s).getTime() + n * 864e5));
const monday = (s: string) => add(s, -((parse(s).getUTCDay() + 6) % 7));

export function CalendarView({ today, canWrite }: { today: string; canWrite: boolean }) {
  const [view, setView] = useState<"month" | "week" | "day" | "list">("month");
  const [anchor, setAnchor] = useState(today);
  const [filter, setFilter] = useState({ plan: "", event: "", channel: "", owner: "", stage: "", type: "" });
  const [range, setRange] = useState({ from: add(today, 0), to: add(today, 30) });
  const [adding, setAdding] = useState<string | null>(null);

  const first = anchor.slice(0, 8) + "01";
  const [from, to] = view === "month" ? [monday(first), add(monday(first), 41)] : view === "week" ? [monday(anchor), add(monday(anchor), 6)] : view === "day" ? [anchor, anchor] : [range.from, range.to];
  const { data, error, loading, reload } = useApi<CalItem[]>(from && to ? `/api/calendar?from=${from}&to=${to}` : null);
  const tips = useApi<Suggestion[]>("/api/calendar/suggest");
  const plans = useApi<any[]>("/api/r/ke-hoach/options"), events = useApi<any[]>("/api/r/su-kien/options");
  const channels = useApi<any[]>("/api/r/kenh/options"), people = useApi<any[]>("/api/r/nhan-su/options");

  const items = (data ?? []).filter((i) =>
    (!filter.plan || i.planids.includes(Number(filter.plan))) && (!filter.event || i.eventid === Number(filter.event)) &&
    (!filter.channel || i.channelid === Number(filter.channel)) && (!filter.owner || i.ownerid === Number(filter.owner)) &&
    (!filter.stage || i.stage === filter.stage) && (!filter.type || i.type === filter.type));
  // Sự kiện/chiến dịch kéo dài hiện ở ngày bắt đầu và ngày đầu tiên của khung nhìn.
  const on = (day: string) => items.filter((i) => i.date === day || (day === from && i.date < from && (i.end ?? i.date) >= from) || (view === "day" && i.date <= day && (i.end ?? i.date) >= day));
  const reloadAll = () => { reload(); tips.reload(); window.dispatchEvent(new Event("notifications")); };

  const drop = async (e: React.DragEvent, day: string) => {
    e.preventDefault();
    const item = data?.find((i) => i.id === e.dataTransfer.getData("text"));
    if (!item?.movable || item.date === day) return;
    if (!confirm(`Đổi ${item.type === "publication" ? "lịch đăng" : "deadline"} "${item.title}" sang ${fmtDate(day)}?`)) return;
    try {
      if (item.type === "publication") await api(`/api/r/dang-tai/${item.recordId}`, "PUT", { scheduleddate: `${day}T${item.time ?? "09:00"}` });
      else await api(`/api/r/noi-dung/${item.recordId}`, "PUT", { deadline: day });
      toast("Đã cập nhật lịch."); reloadAll();
    } catch (err: any) { toast(err.message, false); }
  };
  const apply = async (s: Suggestion) => {
    if (!confirm(`${s.action!.label} cho "${s.title}"?`)) return;
    try { await api(s.action!.url, s.action!.method, s.action!.body); toast("Đã áp dụng đề xuất."); reloadAll(); }
    catch (err: any) { toast(err.message, false); }
  };
  const step = (n: number) => {
    if (view === "month") { const d = parse(first); d.setUTCMonth(d.getUTCMonth() + n); setAnchor(iso(d)); }
    else setAnchor(add(anchor, view === "week" ? 7 * n : n));
  };

  const Chip = ({ i }: { i: CalItem }) => (
    <Link href={i.link} draggable={canWrite && !!i.movable} onDragStart={(e) => e.dataTransfer.setData("text", i.id)}
      title={`${TYPE[i.type]}: ${i.title}\n${STAGES[i.stage][0]}${i.channel ? `\nKênh: ${i.channel}` : ""}${i.owner ? `\nPhụ trách: ${i.owner}` : ""}`}
      className={`block truncate rounded border-l-4 px-1.5 py-0.5 text-xs ${STAGES[i.stage][1]} ${canWrite && i.movable ? "cursor-grab" : ""}`}>
      <b>{i.time ? `${i.time} ` : ""}{TYPE[i.type]}</b> {i.title}
    </Link>
  );
  const Sel = ({ k, label, options }: { k: keyof typeof filter; label: string; options?: any[] }) => (
    <select aria-label={label} className="input !w-auto max-w-48" value={filter[k]} onChange={(e) => setFilter({ ...filter, [k]: e.target.value })}>
      <option value="">{label}: tất cả</option>{options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
  const days = Array.from({ length: view === "month" ? 42 : view === "week" ? 7 : 0 }, (_, i) => add(from, i));
  const heading = view === "month" ? `Tháng ${anchor.slice(5, 7)}/${anchor.slice(0, 4)}` : view === "week" ? `Tuần ${fmtDate(from)} – ${fmtDate(to)}` : view === "day" ? fmtDate(anchor) : "Danh sách công việc";

  return (
    <>
      <PageTitle title="Smart Content Calendar" sub={canWrite ? "Kéo thả lượt đăng hoặc deadline để đổi ngày (có bước xác nhận)." : "Bạn đang xem ở chế độ chỉ đọc."}>
        {canWrite && <button className="btn btn-primary" onClick={() => setAdding(view === "day" ? anchor : today)}><Plus className="size-4" /> Tạo lịch đăng</button>}
      </PageTitle>
      <div className="card mb-3 space-y-2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["month", "week", "day", "list"] as const).map((v) => <button key={v} className={`btn ${view === v ? "btn-primary" : ""}`} onClick={() => setView(v)}>{{ month: "Tháng", week: "Tuần", day: "Ngày", list: "Danh sách" }[v]}</button>)}
          {view !== "list" ? <span className="ml-auto flex items-center gap-2">
            <button className="btn" aria-label="Trước" onClick={() => step(-1)}><ChevronLeft className="size-4" /></button>
            <b className="min-w-32 text-center">{heading}</b>
            <button className="btn" aria-label="Sau" onClick={() => step(1)}><ChevronRight className="size-4" /></button>
            <button className="btn" onClick={() => setAnchor(today)}>Hôm nay</button>
          </span> : <span className="ml-auto flex items-center gap-2">Từ <input type="date" className="input !w-auto" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /> đến <input type="date" className="input !w-auto" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Sel k="plan" label="Chiến dịch" options={plans.data} /><Sel k="event" label="Sự kiện" options={events.data} />
          <Sel k="channel" label="Kênh" options={channels.data} /><Sel k="owner" label="Phụ trách" options={people.data} />
          <Sel k="stage" label="Trạng thái" options={Object.entries(STAGES).map(([value, [label]]) => ({ value, label }))} />
          <Sel k="type" label="Loại" options={Object.entries(TYPE).map(([value, label]) => ({ value, label }))} />
        </div>
        <div className="flex flex-wrap gap-2 text-xs">{Object.values(STAGES).map(([l, c]) => <span key={l} className={`rounded border-l-4 px-1.5 ${c}`}>{l}</span>)}</div>
      </div>
      {error && <ErrorBox message={error} />}
      {loading && !data ? <Loading /> : view === "month" || view === "week" ? (
        <div className="card overflow-x-auto">
          <div className="grid min-w-[800px] grid-cols-7">
            {["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"].map((d) => <div key={d} className="th">{d}</div>)}
            {days.map((day) => (
              <div key={day} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, day)}
                className={`space-y-1 border-r border-t border-stone-100 p-1 ${view === "week" ? "min-h-96" : "min-h-28"} ${view === "month" && day.slice(0, 7) !== anchor.slice(0, 7) ? "bg-stone-50 text-stone-400" : ""}`}>
                <button className={`rounded px-1.5 text-xs ${day === today ? "bg-brand-600 text-white" : ""}`} onClick={() => { setAnchor(day); setView("day"); }}>{Number(day.slice(8))}</button>
                {on(day).slice(0, view === "month" ? 4 : 50).map((i) => <Chip key={i.id} i={i} />)}
                {view === "month" && on(day).length > 4 && <button className="text-xs text-brand-700" onClick={() => { setAnchor(day); setView("day"); }}>+{on(day).length - 4} mục khác</button>}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          {!(view === "day" ? on(anchor) : items).length ? <Empty text="Không có công việc trong khoảng này." /> : (
            <table className="w-full">
              <thead><tr>{["Ngày", "Loại", "Nội dung", "Kênh", "Phụ trách", "Trạng thái"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody>{(view === "day" ? on(anchor) : items).map((i) => (
                <tr key={i.id}>
                  <td className="td whitespace-nowrap">{fmtDate(i.date)} {i.time}</td><td className="td">{TYPE[i.type]}</td>
                  <td className="td"><Link className="text-brand-700 hover:underline" href={i.link}>{i.title}</Link></td>
                  <td className="td">{i.channel ?? "—"}</td><td className="td">{i.owner ?? "—"}</td>
                  <td className="td"><span className={`rounded border-l-4 px-1.5 text-xs ${STAGES[i.stage][1]}`}>{STAGES[i.stage][0]}</span></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      )}
      <section className="card mt-4 p-4">
        <h2 className="font-semibold">Đề xuất lịch thông minh</h2>
        <p className="mb-2 text-stone-500">Tính theo quy tắc (deadline, ngày sự kiện, phê duyệt, lịch hiện có, mức ưu tiên). Không tự thay đổi lịch khi bạn chưa xác nhận.</p>
        {tips.error ? <ErrorBox message={tips.error} /> : !tips.data ? <Loading /> : !tips.data.length ? <Empty text="Chưa phát hiện rủi ro hay xung đột." /> : (
          <ul className="divide-y divide-stone-100">{tips.data.map((s, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 py-2">
              <Badge value={s.priority} />
              <div className="min-w-64 flex-1"><Link href={s.link} className="font-medium hover:underline">{s.title}</Link><div className="text-stone-600">{s.reason}</div></div>
              {canWrite && s.action && <button className="btn" onClick={() => apply(s)}>{s.action.label}</button>}
              <button className="btn" onClick={(e) => e.currentTarget.closest("li")!.remove()}>Bỏ qua</button>
            </li>))}</ul>
        )}
      </section>
      {adding && <Modal title="Tạo lịch đăng" onClose={() => setAdding(null)}>
        <ResourceForm r={getResource("dang-tai")!} preset={{ publicationstatus: "Scheduled", scheduleddate: `${adding} 09:00` }} onCancel={() => setAdding(null)} onDone={() => { setAdding(null); reloadAll(); }} />
      </Modal>}
    </>
  );
}
