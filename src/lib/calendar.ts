import { query } from "./db";

export type CalItem = {
  id: string; type: "event" | "plan" | "deadline" | "publication"; date: string; end?: string | null; title: string;
  stage: "planning" | "producing" | "pending" | "approved" | "scheduled" | "published" | "overdue";
  time?: string | null; channel?: string | null; channelid?: number | null; owner?: string | null; ownerid?: number | null;
  eventid?: number | null; planids: number[]; contentid?: number | null; status?: string | null; link: string; movable?: boolean; recordId: number;
};
export const todayVN = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

const PLANS = `ARRAY(SELECT p.planid::int FROM communication_plan p WHERE p.eventid = c.eventid AND p.status <> 'Cancelled') AS planids`;
const LATEST = `LEFT JOIN LATERAL (SELECT approvalstatus FROM approval WHERE versionid = v.versionid ORDER BY approvalid DESC LIMIT 1) a ON TRUE`;

export async function calendarItems(from: string, to: string): Promise<CalItem[]> {
  const today = todayVN();
  const events = await query(
    `SELECT eventid, eventname, startdate, enddate,
            ARRAY(SELECT planid::int FROM communication_plan p WHERE p.eventid=e.eventid AND p.status<>'Cancelled') AS planids
       FROM event e WHERE startdate <= $2 AND COALESCE(enddate, startdate) >= $1`, [from, to]);
  const plans = await query(
    `SELECT p.*, (SELECT string_agg(m.fullname, ', ') FROM plan_assignment a JOIN employee m USING (employeeid) WHERE a.planid=p.planid) AS owner,
            (SELECT min(employeeid)::int FROM plan_assignment WHERE planid=p.planid) AS ownerid
       FROM communication_plan p WHERE status<>'Cancelled' AND COALESCE(startdate,enddate) <= $2 AND COALESCE(enddate,startdate) >= $1`, [from, to]);
  const deadlines = await query(
    `SELECT c.contentid, c.title, c.deadline, c.eventid, c.assignedto, m.fullname, v.productionstatus, a.approvalstatus, ${PLANS},
            EXISTS (SELECT 1 FROM publication pb WHERE pb.versionid=v.versionid AND pb.publicationstatus='Published') AS published,
            EXISTS (SELECT 1 FROM publication pb WHERE pb.versionid=v.versionid AND pb.publicationstatus='Scheduled') AS scheduled
       FROM content c LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent ${LATEST}
       LEFT JOIN employee m ON m.employeeid=c.assignedto
      WHERE c.deadline BETWEEN $1 AND $2 AND v.productionstatus IS DISTINCT FROM 'Cancelled'`, [from, to]);
  const pubs = await query(
    `SELECT pb.*, ch.channelname, c.contentid, c.title, c.eventid, c.assignedto, m.fullname, ${PLANS}
       FROM publication pb JOIN content_version v USING (versionid) JOIN content c ON c.contentid=v.contentid
       JOIN channel ch USING (channelid) LEFT JOIN employee m ON m.employeeid=c.assignedto
      WHERE COALESCE(pb.publisheddate, pb.scheduleddate)::date BETWEEN $1 AND $2`, [from, to]);

  return [
    ...events.map((e): CalItem => ({ id: `e${e.eventid}`, recordId: e.eventid, type: "event", date: e.startdate, end: e.enddate, title: e.eventname, stage: "planning", eventid: e.eventid, planids: e.planids, link: `/m/su-kien/${e.eventid}` })),
    ...plans.map((p): CalItem => ({
      id: `p${p.planid}`, recordId: p.planid, type: "plan", date: p.startdate ?? p.enddate, end: p.enddate, title: p.planname, status: p.status, owner: p.owner, ownerid: p.ownerid,
      stage: p.status === "Completed" ? "published" : p.enddate && p.enddate < today ? "overdue" : p.status === "Pending" ? "pending" : p.status === "Approved" ? "approved" : p.status === "In Progress" ? "producing" : "planning",
      eventid: p.eventid, planids: [p.planid], link: `/m/ke-hoach/${p.planid}`,
    })),
    ...deadlines.map((c): CalItem => ({
      id: `d${c.contentid}`, recordId: c.contentid, type: "deadline", date: c.deadline, title: c.title, status: c.productionstatus, owner: c.fullname, ownerid: c.assignedto,
      stage: c.published ? "published" : c.deadline < today ? "overdue" : c.scheduled ? "scheduled" : c.approvalstatus === "Approved" ? "approved" : c.approvalstatus === "Pending" ? "pending" : "producing",
      eventid: c.eventid, planids: c.planids, contentid: c.contentid, link: `/m/noi-dung/${c.contentid}`, movable: !c.published,
    })),
    ...pubs.map((p): CalItem => {
      const at: string = p.publisheddate ?? p.scheduleddate;
      return {
        id: `u${p.publicationid}`, recordId: p.publicationid, type: "publication", date: at.slice(0, 10), time: at.slice(11, 16), title: p.title, channel: p.channelname, channelid: p.channelid,
        owner: p.fullname, ownerid: p.assignedto, status: p.publicationstatus,
        stage: p.publicationstatus === "Published" ? "published" : p.publicationstatus === "Failed" || at.slice(0, 10) < today ? "overdue" : p.publicationstatus === "Scheduled" ? "scheduled" : "approved",
        eventid: p.eventid, planids: p.planids, contentid: p.contentid, link: `/m/dang-tai/${p.publicationid}`, movable: p.publicationstatus !== "Published",
      };
    }),
  ].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
}
