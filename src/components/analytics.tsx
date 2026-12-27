"use client";
import Link from "next/link";
import { useState } from "react";
import { Printer, Sparkles, Upload } from "lucide-react";
import { Chart } from "./charts";
import { api, Badge, Empty, ErrorBox, fmtDate, fmtDateTime, fmtNum, Loading, Modal, PageTitle, toast, useApi } from "./ui";

const KPI = [["reach", "Reach"], ["impressions", "Impressions"], ["video_views", "Video views"], ["likes", "Likes"], ["comments", "Comments"], ["shares", "Shares"]] as const;
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");

export function Analytics({ canWrite }: { canWrite: boolean }) {
  const [f, setF] = useState({ plan: "", channel: "", year: "", quarter: "", month: "" });
  const sp = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const { data, error, reload } = useApi<any>(`/api/analytics?${sp}`);
  const history = useApi<any[]>("/api/ai/history?kind=evaluation");
  const reports = useApi<any[]>("/api/analytics/report");
  const [busy, setBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [meta, setMeta] = useState<any>(null);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;
  const t = data.total, camp = f.plan ? data.campaigns[0] : null;
  const evaluation = f.plan ? history.data?.find((g) => g.plan_id === Number(f.plan)) : null;
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); reload(); reports.reload(); } catch (e: any) { toast(e.message, false); } };
  const send = (rows: any[], source: string) => api("/api/analytics/kpi", "POST", { rows, source });

  const importCsv = async (file: File) => {
    const lines = (await file.text()).replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
    const sep = lines[0]?.includes(";") ? ";" : ",";
    const head = lines[0].split(sep).map((x) => x.trim().toLowerCase());
    const need = ["plan_id", "channel_id", "metric_date"];
    if (!need.every((n) => head.includes(n))) return toast(`Tệp CSV cần có cột: ${need.join(", ")} và các chỉ số.`, false);
    const rows = lines.slice(1).map((l) => Object.fromEntries(l.split(sep).map((v, i) => [head[i], v.trim()])));
    run(() => send(rows, "import"), `Đã import ${rows.length} dòng KPI.`);
  };
  const Sel = ({ k, label, options }: { k: keyof typeof f; label: string; options: any[] }) => (
    <select aria-label={label} className="input !w-auto max-w-72" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
      <option value="">{label}: tất cả</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
  const nums = (n: number, p: string, start = 1) => Array.from({ length: n }, (_, i) => ({ value: i + start, label: `${p} ${i + start}` }));

  return (
    <div className="space-y-4">
      <PageTitle title="Campaign Analytics" sub="Chiến dịch = kế hoạch truyền thông. Nội dung của chiến dịch là nội dung thuộc sự kiện của kế hoạch. KPI do nhân viên nhập hoặc import.">
        <button className="btn" onClick={() => window.print()}><Printer className="size-4" /> In / lưu PDF</button>
        <a className="btn" href="#bao-cao">Báo cáo đã lưu</a>
      </PageTitle>
      <div className="card no-print flex flex-wrap gap-2 p-3">
        <Sel k="plan" label="Chiến dịch" options={data.plans} /><Sel k="channel" label="Kênh" options={data.channels} />
        <Sel k="year" label="Năm" options={nums(5, "Năm", 2024)} /><Sel k="quarter" label="Quý" options={nums(4, "Quý")} /><Sel k="month" label="Tháng" options={nums(12, "Tháng")} />
      </div>
      {t.sample_rows > 0 && <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900"><b>Đang hiển thị KPI MẪU</b> ({t.sample_rows}/{t.rows} dòng) để minh họa, không phải kết quả thực tế.</div>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[...KPI, ["engagement", "Engagement"] as const, ["engagement_rate", "Engagement rate (%)"] as const].map(([k, l]) => (
          <div key={k} className="card p-3"><div className="text-xl font-bold text-brand-700">{fmtNum(t[k])}</div><div className="text-stone-600">{l}</div></div>))}
      </div>
      <p className="text-xs text-stone-500">Engagement = likes + comments + shares. Engagement rate = engagement ÷ reach (chỉ tính các dòng có đủ hai số). “—” nghĩa là chưa có số liệu.</p>

      <div className="card overflow-x-auto">
        <h2 className="p-3 font-semibold">Tổng quan chiến dịch (số liệu vận hành)</h2>
        {!data.campaigns.length ? <Empty /> : <table className="w-full">
          <thead><tr>{["Chiến dịch", "Mục tiêu / ưu tiên", "Thời gian", "Nội dung", "Hoàn thành", "Chưa xong", "Đã đăng", "Tiến độ", "Đúng hạn đăng"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{data.campaigns.map((c: any) => (
            <tr key={c.planid}>
              <td className="td min-w-48"><Link className="text-brand-700 hover:underline" href={`/m/ke-hoach/${c.planid}`}>{c.planname}</Link><div><Badge value={c.status} /></div></td>
              <td className="td min-w-48">{c.objective ?? <span className="text-stone-400">Chưa nhập</span>} <Badge value={c.priority} />{canWrite && <button className="no-print ml-1 text-xs text-brand-700 underline" onClick={() => setMeta(c)}>Sửa</button>}</td>
              <td className="td">{fmtDate(c.startdate)} – {fmtDate(c.enddate)}</td>
              <td className="td">{c.total}</td><td className="td">{c.completed}</td><td className="td">{c.total - c.completed}</td><td className="td">{c.published}</td>
              <td className="td">{pct(c.completed, c.total)}</td><td className="td">{pct(c.ontime, c.timed)}</td>
            </tr>))}</tbody>
        </table>}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Chart title="Nội dung theo trạng thái" data={data.status} />
        <Chart title="Bài đã đăng theo kênh" data={data.posts} />
        <Chart title="Lượt tiếp cận theo thời gian" data={data.byDate} line series={[["reach", "Reach"], ["impressions", "Impressions"]]} />
        <Chart title="Tương tác theo thời gian" data={data.byDate} line series={[["engagement", "Engagement"]]} />
        <Chart title="So sánh chiến dịch" data={data.byCampaign} series={[["reach", "Reach"], ["engagement", "Engagement"]]} />
        <Chart title="Tỷ lệ hoàn thành kế hoạch (%)" data={data.campaigns.filter((c: any) => c.total).map((c: any) => ({ name: c.planname, value: Math.round((100 * c.completed) / c.total) }))} />
        <Chart title="Hiệu quả từng kênh: reach" data={data.byChannel} series={[["reach", "Reach"]]} />
        <Chart title="Hiệu quả từng kênh: tỷ lệ tương tác (%)" data={data.byChannel} series={[["engagement_rate", "Engagement rate"]]} />
      </div>

      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-semibold">AI Campaign Evaluation</h2>
          {canWrite && <span className="no-print flex gap-2">
            <button className="btn btn-primary" disabled={!f.plan || busy} onClick={async () => { setBusy(true); setAiError(""); try { await api("/api/analytics/evaluate", "POST", { planId: Number(f.plan) }); history.reload(); } catch (e: any) { setAiError(e.message); } finally { setBusy(false); } }}><Sparkles className="size-4" /> {busy ? "Đang phân tích…" : "Đánh giá bằng AI"}</button>
            <button className="btn" disabled={!camp} onClick={() => run(() => api("/api/analytics/report", "POST", { planId: Number(f.plan) }), "Đã lưu báo cáo.")}>Lưu báo cáo</button>
          </span>}
        </div>
        {!f.plan && <p className="mt-1 text-stone-500">Chọn một chiến dịch ở bộ lọc để đánh giá hoặc lưu báo cáo (tính trên toàn bộ KPI của chiến dịch).</p>}
        {aiError && <div className="mt-2"><ErrorBox message={aiError} /></div>}
        {evaluation && <><p className="mt-2"><Badge label="AI đề xuất" tone="amber" /> <span className="text-xs text-stone-500">{evaluation.model} · {fmtDateTime(evaluation.created_at)}</span></p><div className="mt-1 whitespace-pre-wrap">{evaluation.edited_output ?? evaluation.output}</div></>}
      </section>

      <section className="card no-print p-4">
        <h2 className="mb-2 font-semibold">Dữ liệu KPI</h2>
        {canWrite && <form className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-5" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; run(async () => { await send([Object.fromEntries(new FormData(form))], "manual"); form.reset(); }, "Đã lưu KPI."); }}>
          <select name="plan_id" className="input" required aria-label="Chiến dịch"><option value="">Chiến dịch *</option>{data.plans.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          <select name="channel_id" className="input" required aria-label="Kênh"><option value="">Kênh *</option>{data.channels.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          <input type="date" name="metric_date" className="input" required aria-label="Ngày đo" />
          {KPI.map(([k, l]) => <input key={k} name={k} type="number" min={0} className="input" placeholder={l} aria-label={l} />)}
          <button className="btn btn-primary">Thêm KPI</button>
          <label className="btn"><Upload className="size-4" /> Import CSV<input type="file" accept=".csv" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) importCsv(file); e.target.value = ""; }} /></label>
        </form>}
        {canWrite && <p className="mb-2 text-xs text-stone-500">Cột CSV: plan_id, channel_id, metric_date (YYYY-MM-DD), {KPI.map((k) => k[0]).join(", ")}. Mã kênh: {data.channels.map((c: any) => `${c.value}=${c.label}`).join(", ")}. Mã chiến dịch: {data.plans.map((c: any) => `${c.value}=${c.label}`).join("; ")}.</p>}
        {!data.metrics.length ? <Empty text="Chưa có KPI. Hãy nhập hoặc import số liệu thực tế." /> : <div className="max-h-96 overflow-auto"><table className="w-full">
          <thead><tr>{["Ngày", "Chiến dịch", "Kênh", ...KPI.map((k) => k[1]), "Nguồn", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{data.metrics.map((m: any) => (
            <tr key={m.metric_id}><td className="td">{fmtDate(m.metric_date)}</td><td className="td">{m.planname}</td><td className="td">{m.channelname}</td>
              {KPI.map(([k]) => <td key={k} className="td">{fmtNum(m[k])}</td>)}
              <td className="td"><Badge label={{ manual: "Nhập tay", import: "Import", sample: "Mẫu" }[m.source as "manual"]} tone={m.source === "sample" ? "amber" : "gray"} /></td>
              <td className="td">{canWrite && <button className="btn btn-danger !py-0.5" onClick={() => confirm("Xóa dòng KPI này?") && run(() => api("/api/analytics/kpi", "POST", { remove: m.metric_id }), "Đã xóa.")}>Xóa</button>}</td></tr>))}</tbody>
        </table></div>}
      </section>
      <section id="bao-cao" className="card no-print p-4">
        <h2 className="mb-1 font-semibold">Báo cáo đã lưu</h2>
        {!reports.data?.length ? <p className="text-stone-500">Chưa có báo cáo.</p> : <ul>{reports.data.map((r) => <li key={r.report_id}><Link className="text-brand-700 hover:underline" href={`/phan-tich/bao-cao?id=${r.report_id}`}>{r.planname}</Link> <span className="text-stone-500">· {fmtDateTime(r.created_at)}</span></li>)}</ul>}
      </section>
      {meta && <Modal title={`Mục tiêu và ưu tiên: ${meta.planname}`} onClose={() => setMeta(null)}>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); run(() => api("/api/analytics/meta", "POST", { planId: meta.planid, objective: d.get("objective"), priority: d.get("priority") }), "Đã lưu.").then(() => setMeta(null)); }}>
          <label className="block">Mục tiêu chiến dịch<textarea name="objective" className="input" rows={3} defaultValue={meta.objective ?? ""} maxLength={2000} /></label>
          <label className="block">Mức ưu tiên<select name="priority" className="input" defaultValue={meta.priority}><option value="High">Cao</option><option value="Medium">Trung bình</option><option value="Low">Thấp</option></select></label>
          <button className="btn btn-primary">Lưu</button>
        </form>
      </Modal>}
    </div>
  );
}

export function Report({ id }: { id: number }) {
  const { data, error } = useApi<any>(`/api/analytics/report?id=${id}`);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;
  const { campaign: c, total: t, byChannel, evaluation } = data.snapshot;
  const rows: [string, React.ReactNode][] = [["Mục tiêu", c.objective ?? "Chưa nhập"], ["Thời gian", `${fmtDate(c.startdate)} – ${fmtDate(c.enddate)}`], ["Nội dung (hoàn thành / tổng)", `${c.completed}/${c.total}`], ["Đã đăng", c.published], ["Tiến độ", pct(c.completed, c.total)], ["Đăng đúng hạn", pct(c.ontime, c.timed)]];
  const cols: [string, string][] = [...KPI.map(([a, b]) => [a, b] as [string, string]), ["engagement", "Engagement"], ["engagement_rate", "Rate %"]];
  return (
    <article className="card mx-auto max-w-4xl space-y-4 p-6">
      <PageTitle title={`Báo cáo chiến dịch: ${c.planname}`} sub={`Số liệu chốt lúc ${fmtDateTime(data.created_at)}`}>
        <button className="btn" onClick={() => window.print()}><Printer className="size-4" /> In / lưu PDF</button>
        <button className="btn" onClick={() => {
          const csv = "\uFEFF" + [["Kênh", ...cols.map((x) => x[1])], ...byChannel.map((r: any) => [r.name, ...cols.map(([k]) => r[k] ?? "")]), ["Tổng", ...cols.map(([k]) => t[k] ?? "")]].map((r) => r.map((v: any) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(",")).join("\r\n");
          const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `bao-cao-${id}.csv`; a.click();
        }}>Xuất Excel (CSV)</button>
      </PageTitle>
      {t.sample_rows > 0 && <p className="font-semibold text-amber-800">Báo cáo này dùng KPI MẪU, không phải kết quả thực tế.</p>}
      <table className="w-full"><tbody>{rows.map(([k, v]) => <tr key={k}><th className="th">{k}</th><td className="td">{v}</td></tr>)}</tbody></table>
      <div className="overflow-x-auto"><table className="w-full">
        <thead><tr><th className="th">Kênh</th>{cols.map((x) => <th key={x[0]} className="th">{x[1]}</th>)}</tr></thead>
        <tbody>{[...byChannel, { ...t, name: "Tổng" }].map((r: any) => <tr key={r.name}><td className="td font-medium">{r.name}</td>{cols.map(([k]) => <td key={k} className="td">{fmtNum(r[k])}</td>)}</tr>)}</tbody>
      </table></div>
      {evaluation ? <div><h2 className="font-semibold">Đánh giá do AI đề xuất ({evaluation.model})</h2><div className="whitespace-pre-wrap">{evaluation.text}</div></div> : <p className="text-stone-500">Chưa có đánh giá AI tại thời điểm lưu.</p>}
    </article>
  );
}
