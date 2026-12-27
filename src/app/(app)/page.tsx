"use client";
import Link from "next/link";
import { BarChart3, CalendarDays, CalendarRange, CheckCheck, FilePen, Gift, Handshake, Megaphone, MessageCircleQuestion, Newspaper, Send, Sparkles } from "lucide-react";
import { Chart } from "@/components/charts";
import { Badge, ErrorBox, fmtDate, fmtNum, Loading, useApi } from "@/components/ui";

const Box = ({ title, tag, href, children }: { title: string; tag: string; href: string; children: React.ReactNode }) => (
  <section className="card min-w-0 p-4">
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="font-semibold"><Link href={href} className="hover:underline">{title}</Link></h2>
      <Badge label={tag} tone={tag === "AI đề xuất" ? "amber" : "gray"} />
    </div>
    {children}
  </section>
);
// Cùng thứ tự không cố định theo quyền, nên chọn biểu tượng theo nhãn.
const ICONS: Record<string, typeof Send> = {
  "Tổng số sự kiện": CalendarDays, "Kế hoạch đang triển khai": Megaphone, "Nội dung chờ biên tập": FilePen,
  "Nội dung chờ phê duyệt": CheckCheck, "Bài đã duyệt, chưa đăng": Send, "Yêu cầu báo chí đang chờ": MessageCircleQuestion,
  "Cơ quan báo chí đã tương tác": Newspaper, "Tổng số đối tác": Handshake, "Chương trình đang diễn ra": CalendarRange, "Hoạt động tài trợ": Gift,
};

const Hero = ({ today }: { today: string }) => (
  <section className="relative mb-4 overflow-hidden rounded-2xl bg-brand-900 text-white">
    <div className="absolute inset-0 lg:left-[40%]">
      <img src="/ftu-campus.jpg" alt="Khuôn viên Trường Đại học Ngoại thương" className="h-full w-full object-cover object-[50%_62%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-900 via-brand-900/70 to-brand-900/20 lg:via-brand-900/15 lg:to-transparent" />
    </div>
    <div className="relative flex min-h-72 flex-col justify-end p-5 lg:w-[48%] lg:p-8">
      <p className="text-sm text-white/80">{today}</p>
      <h1 className="mt-1 max-w-md text-balance text-2xl font-bold leading-tight lg:text-3xl">Phòng Truyền thông và Quan hệ đối ngoại</h1>
      <p className="mt-1 max-w-md text-white/85">Trường Đại học Ngoại thương</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {([["/lich", "Lịch nội dung", CalendarDays], ["/phan-tich", "Phân tích chiến dịch", BarChart3], ["/tro-ly-ai", "Trợ lý AI", Sparkles]] as const).map(([href, label, Icon]) => (
          <Link key={href} href={href} className="btn border-white/30 !bg-white/15 text-white backdrop-blur hover:!bg-white/25"><Icon size={16} />{label}</Link>))}
      </div>
    </div>
  </section>
);

const None = ({ t }: { t: string }) => <p className="text-stone-500">{t}</p>;

export default function Dashboard() {
  const { data, error } = useApi<any>("/api/dashboard");
  const { data: notes } = useApi<any>("/api/notifications");
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;
  const c = data.comm;
  const pending = notes?.items.filter((n: any) => n.type === "Chờ phê duyệt") ?? [];
  return (
    <>
      <Hero today={new Intl.DateTimeFormat("vi-VN", { dateStyle: "full", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date())} />
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-brand-900">Tổng quan</h2>
        <p className="text-xs text-stone-500">Số liệu truy vấn trực tiếp từ PostgreSQL</p>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {data.stats.map((s: any) => { const Icon = ICONS[s.label] ?? BarChart3; return (
          <Link key={s.label} href={s.link} className="card min-w-0 p-3 transition hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-brand-700">{s.value}</span>
              <span className="rounded-lg bg-brand-50 p-2 text-brand-600"><Icon size={18} /></span>
            </div>
            <div className="mt-1 text-stone-600">{s.label}</div>
          </Link>); })}
      </div>
      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <Box title="Công việc cần xử lý" tag="Từ CSDL" href="/thong-bao">
          {!notes ? <Loading /> : !notes.items.length ? <None t="Không có việc tồn đọng." /> : <ul className="space-y-1.5">{notes.items.slice(0, 6).map((n: any) => (
            <li key={n.notification_id} className="flex gap-2"><Badge value={n.priority} /><Link className="min-w-0 truncate hover:underline" href={n.link}>{n.type}: {n.title}</Link></li>))}</ul>}
        </Box>
        {c && <>
          <Box title="Tổng quan chiến dịch" tag="Từ CSDL" href="/phan-tich">
            {!c.campaigns.length ? <None t="Chưa có chiến dịch đang mở." /> : <ul className="space-y-2">{c.campaigns.map((p: any) => (
              <li key={p.planid}>
                <div className="flex justify-between gap-2"><Link className="min-w-0 truncate hover:underline" href={`/m/ke-hoach/${p.planid}`}>{p.planname}</Link><span className="shrink-0 text-stone-500">{p.completed}/{p.total} nội dung</span></div>
                <div className="h-1.5 rounded bg-stone-200"><div className="h-1.5 rounded bg-brand-600" style={{ width: `${p.total ? (100 * p.completed) / p.total : 0}%` }} /></div>
              </li>))}</ul>}
          </Box>
          <Box title="Lịch công việc 14 ngày tới" tag="Từ CSDL" href="/lich">
            {!c.upcoming.length ? <None t="Không có việc trong 14 ngày tới." /> : <ul className="space-y-1">{c.upcoming.map((i: any) => (
              <li key={i.id} className="flex gap-2"><span className="w-20 shrink-0 text-stone-500">{fmtDate(i.date)}</span><Link className="min-w-0 truncate hover:underline" href={i.link}>{i.title}</Link></li>))}</ul>}
          </Box>
          <Box title="Nội dung đang chờ phê duyệt" tag="Từ CSDL" href="/m/phe-duyet">
            {!pending.length ? <None t="Không có nội dung chờ bạn duyệt." /> : <ul>{pending.map((n: any) => <li key={n.notification_id}><Link className="hover:underline" href={n.link}>{n.title}</Link> <span className="text-stone-500">— {n.message}</span></li>)}</ul>}
          </Box>
          <Box title="Cảnh báo deadline và lịch đăng" tag="Tính theo quy tắc" href="/lich">
            {!c.warnings.length ? <None t="Chưa phát hiện rủi ro." /> : <ul className="space-y-1.5">{c.warnings.map((w: any, i: number) => <li key={i} className="flex gap-2"><Badge value={w.priority} /><Link className="min-w-0 truncate hover:underline" href={w.link}>{w.title}</Link></li>)}</ul>}
          </Box>
          <Box title="Hiệu quả truyền thông" tag={c.performance.sample_rows ? "KPI mẫu" : "Nhân viên nhập"} href="/phan-tich">
            {!c.performance.rows ? <None t="Chưa có KPI nào được nhập." /> : <dl className="grid grid-cols-3 gap-2">{[["Reach", c.performance.reach], ["Impressions", c.performance.impressions], ["Video views", c.performance.video_views], ["Tương tác", c.performance.engagement], ["Tỷ lệ tương tác (%)", c.performance.engagement_rate]].map(([l, v]) => (
              <div key={l as string}><dd className="text-lg font-semibold">{fmtNum(v)}</dd><dt className="text-xs text-stone-500">{l}</dt></div>))}</dl>}
          </Box>
          <Box title="Gợi ý từ AI" tag="AI đề xuất" href="/tro-ly-ai">
            {!c.idea ? <None t="Chưa có ý tưởng nào được tạo. Mở AI Communication Assistant để tạo." /> : <><b>{c.idea.title}</b><p className="mt-1 line-clamp-5 whitespace-pre-line text-stone-700">{c.idea.excerpt}</p></>}
          </Box>
        </>}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">{data.charts.map((ch: any) => <Chart key={ch.title} title={ch.title} data={ch.data} />)}</div>
    </>
  );
}
