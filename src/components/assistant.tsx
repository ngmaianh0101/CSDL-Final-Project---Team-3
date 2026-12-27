"use client";
import Link from "next/link";
import { useState } from "react";
import { Copy, Save, Send, Sparkles, Star, Trash2 } from "lucide-react";
import { api, Badge, Empty, ErrorBox, fmtDateTime, Loading, Modal, PageTitle, toast, useApi } from "./ui";

const TABS = [["ideas", "Ý tưởng truyền thông"], ["caption", "Tạo nội dung"], ["repurpose", "Chuyển đổi định dạng"], ["review", "Rà soát nội dung"]] as const;
const KIND: Record<string, string> = { ideas: "Ý tưởng", caption: "Nội dung", repurpose: "Chuyển đổi", review: "Rà soát", evaluation: "Đánh giá chiến dịch" };
const FORMATS = ["Facebook post", "TikTok caption", "Instagram caption", "Email invitation", "Thông báo ngắn", "Bài website"];

const F = ({ label, name, area, value, required, options, rows = 3, max = 1000 }: any) => (
  <label className="block font-medium">{label}{required && <span className="text-red-600"> *</span>}
    {options ? <select name={name} className="input mt-1 font-normal" defaultValue={value}>{options.map((o: string) => <option key={o}>{o}</option>)}</select>
      : area ? <textarea name={name} className="input mt-1 font-normal" rows={rows} defaultValue={value} required={required} maxLength={area === "long" ? 15000 : 3000} />
      : <input name={name} className="input mt-1 font-normal" defaultValue={value} required={required} maxLength={max} />}
  </label>
);

export function Assistant({ canWrite, initialTab, versionId }: { canWrite: boolean; initialTab: string; versionId?: number }) {
  const [tab, setTab] = useState(TABS.some((t) => t[0] === initialTab) ? initialTab : "ideas");
  const [eventId, setEventId] = useState("");
  const [planId, setPlanId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState<any>(null);
  const [draft, setDraft] = useState("");
  const [fav, setFav] = useState(false);
  const [convert, setConvert] = useState(false);
  const status = useApi<any>("/api/ai/generate");
  const events = useApi<any[]>("/api/r/su-kien/options");
  const plans = useApi<any[]>(`/api/r/ke-hoach/options${eventId ? `?parent=eventid&value=${eventId}` : ""}`);
  const event = useApi<any>(eventId ? `/api/r/su-kien/${eventId}` : null);
  const source = useApi<any>(versionId ? `/api/r/phien-ban/${versionId}` : null);
  const history = useApi<any[]>(`/api/ai/history${fav ? "?favorite=1" : ""}`);
  const ev = eventId && event.data?.eventid === Number(eventId) ? event.data : null;

  const open = (g: any) => { setCurrent(g); setDraft(g.edited_output ?? g.output); setError(""); };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: any = { ...Object.fromEntries(f), kind: tab, eventId, planId };
    if (tab === "repurpose") body.formats = f.getAll("formats");
    setBusy(true); setError("");
    try { open(await api("/api/ai/generate", "POST", body)); history.reload(); }
    catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  };
  const change = async (body: any, message: string) => {
    try { await api("/api/ai/history", "POST", body); toast(message); history.reload(); return true; }
    catch (e: any) { toast(e.message, false); return false; }
  };
  const name = ev?.eventname ?? source.data?.contentid__label ?? "";
  const text = source.data?.contenttext ?? "";

  return (
    <>
      <PageTitle title="AI Communication Assistant" sub="AI chỉ đề xuất. Kết quả không tự được phê duyệt hay đăng tải; hãy kiểm tra thông tin trước khi dùng." />
      {status.data && !status.data.configured && <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900"><b>Chưa cấu hình dịch vụ AI.</b> Bạn vẫn xem được giao diện và lịch sử. Để tạo nội dung, người quản trị đặt <code>AI_API_KEY</code> trong file <code>.env</code> rồi khởi động lại website.</div>}
      <div className="mb-3 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`btn ${tab === k ? "btn-primary" : ""}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[360px_1fr_280px]">
        <div className="card space-y-3 p-4">
          <label className="block font-medium">Sự kiện trong hệ thống (ngữ cảnh)
            <select className="input mt-1 font-normal" value={eventId} onChange={(e) => { setEventId(e.target.value); setPlanId(""); }}><option value="">— Không chọn —</option>{events.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
          <label className="block font-medium">Chiến dịch (kế hoạch)
            <select className="input mt-1 font-normal" value={planId} onChange={(e) => setPlanId(e.target.value)}><option value="">— Không chọn —</option>{plans.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
          {/* key: nạp lại giá trị mặc định khi đổi tab, sự kiện hoặc phiên bản nguồn */}
          <form key={`${tab}-${ev?.eventid ?? ""}-${source.data?.versionid ?? ""}`} onSubmit={submit} className="space-y-3">
            {tab === "ideas" && <>
              <F label="Tên sự kiện/chiến dịch" name="name" value={name} required max={255} />
              <F label="Mục tiêu truyền thông" name="goal" required area />
              <F label="Đối tượng mục tiêu" name="audience" required />
              <F label="Thời gian triển khai" name="time" value={ev?.startdate ? `${ev.startdate} đến ${ev.enddate ?? ev.startdate}` : ""} max={200} />
              <F label="Kênh truyền thông" name="channels" value="Facebook, Website" max={300} />
              <F label="Thông điệp mong muốn" name="message" /><F label="Yêu cầu bổ sung" name="extra" area />
            </>}
            {tab === "caption" && <>
              <F label="Chủ đề" name="name" value={name} required max={255} />
              <F label="Loại nội dung" name="contentType" options={["Bài đăng Facebook", "Caption TikTok", "Bài viết website", "Thông báo sự kiện", "Thư mời", "Thông cáo báo chí", "Email truyền thông"]} />
              <F label="Nền tảng" name="platform" options={["Facebook", "TikTok", "Website", "Instagram", "YouTube", "Email", "Báo chí"]} />
              <F label="Đối tượng" name="audience" />
              <F label="Giọng văn" name="tone" options={["Chuyên nghiệp", "Trang trọng", "Trẻ trung", "Truyền cảm hứng"]} />
              <F label="Độ dài" name="length" options={["Ngắn", "Vừa", "Dài"]} />
              <F label="Ngôn ngữ" name="language" options={["Tiếng Việt", "Tiếng Anh"]} />
              <F label="Thông tin, yêu cầu bổ sung" name="extra" area />
            </>}
            {tab === "repurpose" && <>
              <F label="Tiêu đề" name="name" value={name} required max={255} />
              <F label="Nội dung gốc" name="source" area="long" rows={10} value={text} required />
              <fieldset><legend className="font-medium">Chuyển thành</legend>{FORMATS.map((x, i) => <label key={x} className="mr-3 inline-flex gap-1"><input type="checkbox" name="formats" value={x} defaultChecked={i < 2} />{x}</label>)}</fieldset>
              <F label="Yêu cầu bổ sung" name="extra" />
            </>}
            {tab === "review" && <>
              <F label="Tiêu đề" name="name" value={name} required max={255} />
              <F label="Nội dung cần rà soát" name="source" area="long" rows={12} value={text} required />
              <F label="Nền tảng" name="platform" max={100} /><F label="Đối tượng" name="audience" />
            </>}
            <button className="btn btn-primary w-full" disabled={busy || !canWrite || !status.data?.configured}><Sparkles className="size-4" /> {busy ? "AI đang xử lý…" : "Tạo bằng AI"}</button>
            {!canWrite && <p className="text-stone-500">Vai trò của bạn chỉ được xem.</p>}
          </form>
        </div>

        <section className="card min-h-96 p-4" aria-live="polite">
          {error && <ErrorBox message={error} />}
          {busy ? <Loading /> : !current ? <Empty text="Kết quả AI sẽ hiển thị ở đây. Bạn cũng có thể mở một mục trong lịch sử." /> : <>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge label="AI đề xuất" tone="amber" /><b className="mr-auto">{current.title}</b>
              <span className="text-xs text-stone-500">{current.model} · {fmtDateTime(current.created_at)}</span>
            </div>
            <textarea aria-label="Kết quả AI (sửa được)" className="input" rows={22} value={draft} onChange={(e) => setDraft(e.target.value)} readOnly={!canWrite} />
            <div className="mt-2 flex flex-wrap gap-2">
              <button className="btn" onClick={() => navigator.clipboard.writeText(draft).then(() => toast("Đã sao chép."))}><Copy className="size-4" /> Sao chép</button>
              {canWrite && <>
                <button className="btn" onClick={() => change({ id: current.generation_id, editedOutput: draft }, "Đã lưu bản chỉnh sửa.")}><Save className="size-4" /> Lưu chỉnh sửa</button>
                <button className="btn btn-primary" onClick={() => setConvert(true)}><Send className="size-4" /> Chuyển sang sản xuất nội dung</button>
              </>}
              {current.version_id && <Link className="btn" href={`/m/phien-ban/${current.version_id}`}>Mở phiên bản đã tạo</Link>}
            </div>
          </>}
        </section>

        <aside className="card self-start">
          <div className="flex items-center justify-between border-b border-stone-200 p-3">
            <h2 className="font-semibold">Lịch sử</h2>
            <label className="flex gap-1 text-xs"><input type="checkbox" checked={fav} onChange={(e) => setFav(e.target.checked)} /> Chỉ yêu thích</label>
          </div>
          {history.error ? <ErrorBox message={history.error} /> : !history.data ? <Loading /> : !history.data.length ? <Empty text="Chưa có mục nào." /> : (
            <ul className="max-h-[36rem] overflow-y-auto">{history.data.map((g) => (
              <li key={g.generation_id} className="flex gap-1 border-b border-stone-100 p-2">
                <button className="min-w-0 flex-1 text-left" onClick={() => open(g)}><span className="block truncate font-medium">{g.title}</span><span className="text-xs text-stone-500">{KIND[g.kind]} · {g.username} · {fmtDateTime(g.created_at)}</span></button>
                {canWrite && <>
                  <button aria-label="Yêu thích" title="Yêu thích" onClick={() => change({ id: g.generation_id, favorite: !g.is_favorite }, g.is_favorite ? "Đã bỏ yêu thích." : "Đã đánh dấu yêu thích.")}><Star className={`size-4 ${g.is_favorite ? "fill-amber-400 text-amber-500" : "text-stone-400"}`} /></button>
                  <button aria-label="Xóa" title="Xóa" onClick={async () => { if (confirm("Xóa mục lịch sử này?") && (await change({ id: g.generation_id, remove: true }, "Đã xóa.")) && current?.generation_id === g.generation_id) setCurrent(null); }}><Trash2 className="size-4 text-stone-400" /></button>
                </>}
              </li>))}</ul>)}
        </aside>
      </div>
      {convert && <ConvertModal g={current} text={draft} onClose={() => setConvert(false)} onDone={(versionid) => { setConvert(false); setCurrent({ ...current, version_id: versionid }); history.reload(); }} />}
    </>
  );
}

function ConvertModal({ g, text, onClose, onDone }: { g: any; text: string; onClose: () => void; onDone: (v: number) => void }) {
  const contents = useApi<any[]>("/api/r/noi-dung/options");
  const types = useApi<any[]>("/api/r/loai-noi-dung/options");
  const [contentid, setContent] = useState("");
  return (
    <Modal title="Chuyển sang sản xuất nội dung" onClose={onClose}>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          const r = await api("/api/ai/convert", "POST", { id: g.generation_id, text, contentid: contentid ? Number(contentid) : null, title: f.get("title") || undefined, contenttypeid: Number(f.get("type")) || null });
          toast("Đã tạo phiên bản Nháp. Phiên bản vẫn phải qua phê duyệt."); onDone(r.versionid);
        } catch (err: any) { toast(err.message, false); }
      }}>
        <label className="block">Thêm vào nội dung<select className="input" value={contentid} onChange={(e) => setContent(e.target.value)}><option value="">— Tạo nội dung mới —</option>{contents.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        {!contentid && <>
          <label className="block">Tiêu đề<input name="title" className="input" defaultValue={g.title} required maxLength={500} /></label>
          <label className="block">Loại nội dung<select name="type" className="input"><option value="">— Chọn —</option>{types.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        </>}
        <p className="text-stone-600">Văn bản đang có trong khung kết quả sẽ thành phiên bản mới ở trạng thái <b>Nháp</b>.</p>
        <div className="flex justify-end"><button className="btn btn-primary">Tạo phiên bản</button></div>
      </form>
    </Modal>
  );
}
