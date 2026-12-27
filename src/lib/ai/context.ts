// Lấy ngữ cảnh từ PostgreSQL. Chỉ gửi thông tin nghiệp vụ, KHÔNG gửi tên người, email, số điện thoại.
import { query } from "../db";

export async function buildContext(eventId?: number, planId?: number) {
  if (planId && !eventId) eventId = (await query("SELECT eventid FROM communication_plan WHERE planid=$1", [planId]))[0]?.eventid;
  if (!eventId) return "";
  const [e] = await query(
    "SELECT e.*, u.unitname FROM event e LEFT JOIN unit u ON u.unitid=e.organizerunitid WHERE e.eventid=$1", [eventId]);
  if (!e) return "";
  const plans = await query(
    `SELECT p.planname, p.startdate, p.enddate, p.status, p.description, m.objective, m.priority
       FROM communication_plan p LEFT JOIN pr_campaign_meta m ON m.plan_id=p.planid
      WHERE p.eventid=$1 AND p.status<>'Cancelled' AND ($2::bigint IS NULL OR p.planid=$2)`, [eventId, planId ?? null]);
  const contents = await query(
    `SELECT c.title, t.typename, v.productionstatus, left(v.contenttext, 600) AS excerpt
       FROM content c LEFT JOIN content_type t USING (contenttypeid)
       LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent
      WHERE c.eventid=$1 AND v.productionstatus IS DISTINCT FROM 'Cancelled' ORDER BY c.contentid LIMIT 10`, [eventId]);
  const past = await query(
    `SELECT p.planname, e.eventname FROM communication_plan p JOIN event e USING (eventid)
      WHERE p.status='Completed' AND p.eventid<>$1 ORDER BY p.enddate DESC NULLS LAST LIMIT 5`, [eventId]);
  const channels = await query("SELECT channelname, channeltype FROM channel ORDER BY channelid");
  const line = (o: Record<string, unknown>) => Object.entries(o).filter(([, v]) => v != null && v !== "").map(([k, v]) => `${k}: ${v}`).join("; ");
  return [
    "SỰ KIỆN: " + line({ ten: e.eventname, batdau: e.startdate, ketthuc: e.enddate, diadiem: e.location, donvi: e.unitname, mota: e.description }),
    ...plans.map((p) => "KẾ HOẠCH: " + line(p)),
    ...contents.map((c) => "NỘI DUNG ĐÃ CÓ: " + line(c)),
    "KÊNH CỦA TRƯỜNG: " + channels.map((c) => c.channelname).join(", "),
    ...past.map((p) => "CHIẾN DỊCH TRƯỚC ĐÂY: " + line(p)),
  ].join("\n");
}
