// Đề xuất lịch đăng theo QUY TẮC (không dùng AI, không tự thay đổi dữ liệu).
import { query } from "./db";
import { todayVN } from "./calendar";

export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const MAX_PER_DAY = 3;

export type Suggestion = {
  kind: "risk" | "conflict" | "crowded" | "unscheduled"; priority: "High" | "Medium" | "Low"; title: string; reason: string; link: string;
  action?: { method: "POST" | "PUT"; url: string; body: Record<string, unknown>; label: string };
};

export async function suggestions(): Promise<Suggestion[]> {
  const today = todayVN();
  const out: Suggestion[] = [];
  const planned = await query(
    `SELECT pb.publicationid, pb.channelid, pb.scheduleddate, ch.channelname, c.title, c.deadline, e.startdate AS eventdate
       FROM publication pb JOIN content_version v USING (versionid) JOIN content c ON c.contentid=v.contentid
       JOIN channel ch USING (channelid) LEFT JOIN event e ON e.eventid=c.eventid
      WHERE pb.publicationstatus='Scheduled' AND pb.scheduleddate::date >= $1 ORDER BY pb.scheduleddate, pb.publicationid`, [today]);
  const perDay = new Map<string, number>(), perSlot = new Map<string, number>();
  const bump = (day: string, ch: number) => {
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    perSlot.set(`${day}|${ch}`, (perSlot.get(`${day}|${ch}`) ?? 0) + 1);
  };
  /** Ngày gần nhất từ ngày mai còn trống trên kênh, ưu tiên không muộn hơn mốc hạn. */
  const freeDay = (ch: number, limit?: string | null) => {
    for (let i = 1; i <= 60; i++) {
      const d = addDays(today, i);
      if (!perSlot.get(`${d}|${ch}`) && (perDay.get(d) ?? 0) < MAX_PER_DAY) return { d, late: !!limit && d > limit };
    }
  };
  const move = [] as typeof planned;
  for (const p of planned) {
    const day = p.scheduleddate.slice(0, 10);
    if (perSlot.get(`${day}|${p.channelid}`) || (perDay.get(day) ?? 0) >= MAX_PER_DAY) move.push(p);
    bump(day, p.channelid);
  }
  for (const p of move) {
    const day = p.scheduleddate.slice(0, 10);
    const alt = freeDay(p.channelid, p.eventdate);
    const crowded = (perDay.get(day) ?? 0) > MAX_PER_DAY;
    out.push({
      kind: crowded ? "crowded" : "conflict", priority: "Medium", link: `/m/dang-tai/${p.publicationid}`,
      title: `${crowded ? "Quá nhiều bài trong một ngày" : "Trùng lịch trên kênh"}: ${p.title}`,
      reason: `Ngày ${day.split("-").reverse().join("/")} trên ${p.channelname} đã có bài khác.${alt?.late ? " Ngày trống gần nhất sẽ muộn hơn ngày sự kiện." : ""}`,
      action: alt && { method: "PUT", url: `/api/r/dang-tai/${p.publicationid}`, body: { scheduleddate: `${alt.d}T${p.scheduleddate.slice(11, 16)}` }, label: `Dời sang ${alt.d.split("-").reverse().join("/")}` },
    });
    if (alt) bump(alt.d, p.channelid);
  }
  const channels = await query("SELECT channelid, channelname FROM channel ORDER BY channelid");
  const waiting = await query(
    `SELECT v.versionid, c.title, c.deadline, e.startdate AS eventdate,
            (SELECT COALESCE(max(CASE m.priority WHEN 'High' THEN 3 WHEN 'Low' THEN 1 ELSE 2 END), 2) FROM communication_plan p LEFT JOIN pr_campaign_meta m ON m.plan_id=p.planid WHERE p.eventid=c.eventid AND p.status<>'Cancelled') AS weight
       FROM content c JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent AND v.productionstatus<>'Cancelled'
       JOIN LATERAL (SELECT approvalstatus FROM approval WHERE versionid=v.versionid ORDER BY approvalid DESC LIMIT 1) a ON a.approvalstatus='Approved'
       LEFT JOIN event e ON e.eventid=c.eventid
      WHERE NOT EXISTS (SELECT 1 FROM publication pb WHERE pb.versionid=v.versionid AND pb.publicationstatus IN ('Scheduled','Published'))
      ORDER BY weight DESC, COALESCE(c.deadline, e.startdate) NULLS LAST`);
  for (const w of waiting) {
    if (!channels[0]) break;
    const ch = channels[0];
    const alt = freeDay(ch.channelid, w.deadline ?? w.eventdate);
    out.push({
      kind: "unscheduled", priority: w.weight === 3 ? "High" : "Medium", link: `/m/phien-ban/${w.versionid}`,
      title: `Đã duyệt, chưa lên lịch: ${w.title}`, reason: `Đề xuất ngày trống trên ${ch.channelname}. Bạn có thể đổi kênh sau.`,
      action: alt && { method: "POST", url: "/api/r/dang-tai", body: { versionid: w.versionid, channelid: ch.channelid, publicationstatus: "Scheduled", scheduleddate: `${alt.d}T09:00` }, label: `Lên lịch ${alt.d.split("-").reverse().join("/")} 09:00` },
    });
    if (alt) bump(alt.d, ch.channelid);
  }
  const risk = await query(
    `SELECT c.contentid, c.title, c.deadline, v.productionstatus,
            (SELECT count(*)::int FROM content x WHERE x.assignedto=c.assignedto AND x.deadline BETWEEN $1::date - 30 AND $1::date + 7) AS load
       FROM content c LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent
      WHERE c.deadline <= $1::date + 3 AND v.productionstatus IS DISTINCT FROM 'Cancelled' AND v.productionstatus IS DISTINCT FROM 'Completed'
      ORDER BY c.deadline`, [today]);
  for (const r of risk)
    out.push({ kind: "risk", priority: "High", link: `/m/noi-dung/${r.contentid}`, title: `${r.deadline < today ? "Đã quá hạn" : "Nguy cơ trễ hạn"}: ${r.title}`, reason: `Hạn ${r.deadline.split("-").reverse().join("/")}, chưa hoàn thành. Người phụ trách đang có ${r.load} đầu việc trong khoảng hạn này.` });
  return out.sort((a, b) => ({ High: 0, Medium: 1, Low: 2 })[a.priority] - ({ High: 0, Medium: 1, Low: 2 })[b.priority]);
}
