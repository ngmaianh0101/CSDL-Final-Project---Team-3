import { query } from "./db";

export type Filters = { plan?: number; channel?: number; year?: number; quarter?: number; month?: number };
export function parseFilters(sp: URLSearchParams): Filters {
  const n = (k: string, min: number, max: number) => { const v = Number(sp.get(k)); return Number.isInteger(v) && v >= min && v <= max ? v : undefined; };
  return { plan: n("plan", 1, 1e12), channel: n("channel", 1, 1e12), year: n("year", 2000, 2100), quarter: n("quarter", 1, 4), month: n("month", 1, 12) };
}
const where = `($1::bigint IS NULL OR k.plan_id=$1) AND ($2::bigint IS NULL OR k.channel_id=$2)
  AND ($3::int IS NULL OR extract(year FROM k.metric_date)=$3) AND ($4::int IS NULL OR extract(quarter FROM k.metric_date)=$4)
  AND ($5::int IS NULL OR extract(month FROM k.metric_date)=$5)`;
// SUM trả NULL khi không có số liệu: giữ NULL để giao diện ghi "chưa có", không biến thành 0.
const sums = `sum(reach)::float8 AS reach, sum(impressions)::float8 AS impressions, sum(video_views)::float8 AS video_views,
  sum(likes)::float8 AS likes, sum(comments)::float8 AS comments, sum(shares)::float8 AS shares,
  CASE WHEN count(likes)+count(comments)+count(shares)>0 THEN sum(COALESCE(likes,0)+COALESCE(comments,0)+COALESCE(shares,0))::float8 END AS engagement,
  round(100.0 * sum(COALESCE(likes,0)+COALESCE(comments,0)+COALESCE(shares,0)) FILTER (WHERE reach>0 AND num_nonnulls(likes,comments,shares)>0)
        / NULLIF(sum(reach) FILTER (WHERE num_nonnulls(likes,comments,shares)>0),0), 2)::float8 AS engagement_rate,
  count(*)::int AS rows, count(*) FILTER (WHERE source='sample')::int AS sample_rows`;

/** Số liệu vận hành. Nội dung của chiến dịch = nội dung thuộc sự kiện của kế hoạch. */
export const campaigns = (plan?: number) => query(
  `SELECT p.planid, p.planname, p.status, p.startdate, p.enddate, m.objective, COALESCE(m.priority,'Medium') AS priority, p.description,
          count(c.contentid)::int AS total,
          count(c.contentid) FILTER (WHERE v.productionstatus='Completed')::int AS completed,
          count(c.contentid) FILTER (WHERE EXISTS (SELECT 1 FROM content_version x JOIN publication pb USING (versionid) WHERE x.contentid=c.contentid AND pb.publicationstatus='Published'))::int AS published,
          (SELECT count(*)::int FROM publication pb JOIN content_version x USING (versionid) JOIN content y ON y.contentid=x.contentid WHERE y.eventid=p.eventid AND pb.publicationstatus='Published' AND pb.scheduleddate IS NOT NULL) AS timed,
          (SELECT count(*)::int FROM publication pb JOIN content_version x USING (versionid) JOIN content y ON y.contentid=x.contentid WHERE y.eventid=p.eventid AND pb.publicationstatus='Published' AND pb.publisheddate::date <= pb.scheduleddate::date) AS ontime
     FROM communication_plan p LEFT JOIN pr_campaign_meta m ON m.plan_id=p.planid
     LEFT JOIN content c ON c.eventid=p.eventid
          AND NOT EXISTS (SELECT 1 FROM content_version z WHERE z.contentid=c.contentid AND z.iscurrent AND z.productionstatus='Cancelled')
     LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent
    WHERE p.status<>'Cancelled' AND ($1::bigint IS NULL OR p.planid=$1)
    GROUP BY p.planid, m.plan_id ORDER BY p.startdate DESC NULLS LAST`, [plan ?? null]);

export async function analytics(f: Filters) {
  const p = [f.plan ?? null, f.channel ?? null, f.year ?? null, f.quarter ?? null, f.month ?? null];
  const [total] = await query(`SELECT ${sums} FROM pr_kpi_metric k WHERE ${where}`, p);
  return {
    total,
    byDate: await query(`SELECT k.metric_date AS name, ${sums} FROM pr_kpi_metric k WHERE ${where} GROUP BY 1 ORDER BY 1`, p),
    byChannel: await query(`SELECT c.channelname AS name, ${sums} FROM pr_kpi_metric k JOIN channel c ON c.channelid=k.channel_id WHERE ${where} GROUP BY c.channelid ORDER BY 1`, p),
    byCampaign: await query(`SELECT k.plan_id, pl.planname AS name, ${sums} FROM pr_kpi_metric k JOIN communication_plan pl ON pl.planid=k.plan_id WHERE ${where} GROUP BY k.plan_id, pl.planname ORDER BY 2`, p),
    // Hai biểu đồ vận hành lấy từ 31 bảng gốc
    status: await query(
      `SELECT COALESCE(v.productionstatus,'Chưa xác định') AS name, count(*)::int AS value FROM content c LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent
        WHERE ($1::bigint IS NULL OR c.eventid=(SELECT eventid FROM communication_plan WHERE planid=$1)) GROUP BY 1`, [f.plan ?? null]),
    posts: await query(
      `SELECT ch.channelname AS name, count(*)::int AS value FROM publication pb JOIN channel ch USING (channelid) JOIN content_version v USING (versionid) JOIN content c ON c.contentid=v.contentid
        WHERE pb.publicationstatus='Published' AND ($1::bigint IS NULL OR c.eventid=(SELECT eventid FROM communication_plan WHERE planid=$1))
          AND ($2::bigint IS NULL OR pb.channelid=$2) AND ($3::int IS NULL OR extract(year FROM pb.publisheddate)=$3)
          AND ($4::int IS NULL OR extract(quarter FROM pb.publisheddate)=$4) AND ($5::int IS NULL OR extract(month FROM pb.publisheddate)=$5)
        GROUP BY 1 ORDER BY 1`, p),
    campaigns: await campaigns(f.plan),
    metrics: await query(
      `SELECT k.metric_id, k.metric_date, k.reach, k.impressions, k.video_views, k.likes, k.comments, k.shares, k.source, pl.planname, c.channelname
         FROM pr_kpi_metric k JOIN communication_plan pl ON pl.planid=k.plan_id JOIN channel c ON c.channelid=k.channel_id WHERE ${where} ORDER BY k.metric_date DESC, k.metric_id DESC LIMIT 100`, p),
  };
}
