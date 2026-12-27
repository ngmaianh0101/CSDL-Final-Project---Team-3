// Nhắc việc được tính từ trạng thái thật trong CSDL mỗi khi người dùng mở; không cần tác vụ nền.
import type { User } from "./auth";
import { todayVN } from "./calendar";
import { query } from "./db";
import { can } from "./permissions";

type N = { key: string; type: string; priority: string; title: string; message: string; link: string; due?: string | null; assignee?: string | null };
const d = (v: string) => v.slice(0, 10).split("-").reverse().join("/");
const latest = `JOIN LATERAL (SELECT * FROM approval WHERE versionid=v.versionid ORDER BY approvalid DESC LIMIT 1) a ON TRUE`;

async function reminders(user: User): Promise<N[]> {
  const today = todayVN();
  const out: N[] = [];
  const add = (rows: any[], map: (r: any) => N) => out.push(...rows.map(map));
  if (can(user.roles, "truyenthong")) {
    add(await query(
      `SELECT c.contentid, c.title, c.deadline, m.fullname FROM content c
         LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent LEFT JOIN employee m ON m.employeeid=c.assignedto
        WHERE c.deadline <= $1::date + 3 AND v.productionstatus IS DISTINCT FROM 'Completed' AND v.productionstatus IS DISTINCT FROM 'Cancelled'`, [today]),
      (r) => ({ key: `deadline:${r.contentid}:${r.deadline}:${r.deadline < today ? "late" : "soon"}`, type: r.deadline < today ? "Quá hạn" : "Sắp đến hạn", priority: r.deadline < today ? "High" : "Medium",
        title: r.title, message: `${r.deadline < today ? "Đã quá hạn" : "Sắp đến hạn"} ${d(r.deadline)}.`, link: `/m/noi-dung/${r.contentid}`, due: r.deadline, assignee: r.fullname }));
    if (can(user.roles, "truyenthong", "approve"))
      add(await query(
        `SELECT c.title, v.versionid, v.versionnumber, a.approvalid, m.fullname,
                COALESCE((SELECT max(h.changed_at) FROM pr_status_history h WHERE h.entity='phien-ban' AND h.entity_id=v.versionid::text AND h.new_value='Pending'), v.createddate) AS since
           FROM content c JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent ${latest}
           LEFT JOIN employee m ON m.employeeid=c.assignedto WHERE a.approvalstatus='Pending'`),
        (r) => {
          const days = Math.floor((Date.parse(today) - Date.parse(r.since.slice(0, 10))) / 864e5);
          return { key: `approve:${r.approvalid}:${days >= 2 ? "late" : "new"}`, type: "Chờ phê duyệt", priority: days >= 2 ? "High" : "Medium", title: `${r.title} (v${r.versionnumber})`,
            message: days >= 2 ? `Chờ phê duyệt đã ${days} ngày.` : "Có nội dung mới gửi phê duyệt.", link: `/m/phien-ban/${r.versionid}`, assignee: r.fullname };
        });
    add(await query(
      `SELECT c.title, v.versionid, a.approvalid, a.approvalstatus, a.comments, c.assignedto, m.fullname,
              EXISTS (SELECT 1 FROM publication p WHERE p.versionid=v.versionid AND p.publicationstatus='Published') AS published
         FROM content c JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent AND v.productionstatus<>'Cancelled' ${latest}
         LEFT JOIN employee m ON m.employeeid=c.assignedto WHERE a.approvalstatus IN ('Approved','Rejected')`)
      .then((rows) => rows.filter((r) => (r.approvalstatus === "Approved" ? !r.published : r.assignedto === user.employeeid || can(user.roles, "truyenthong", "approve")))),
      (r) => r.approvalstatus === "Approved"
        ? { key: `publish:${r.approvalid}`, type: "Đã duyệt, chưa đăng", priority: "Medium", title: r.title, message: "Đã được duyệt, cần lên lịch hoặc đăng.", link: `/m/phien-ban/${r.versionid}`, assignee: r.fullname }
        : { key: `rejected:${r.approvalid}`, type: "Yêu cầu chỉnh sửa", priority: "High", title: r.title, message: r.comments || "Người duyệt yêu cầu chỉnh sửa.", link: `/m/phien-ban/${r.versionid}`, assignee: r.fullname });
    add(await query("SELECT eventid, eventname, startdate FROM event WHERE startdate BETWEEN $1 AND $1::date + 7", [today]),
      (r) => ({ key: `event:${r.eventid}:${r.startdate}`, type: "Sự kiện sắp diễn ra", priority: "Medium", title: r.eventname, message: `Diễn ra ngày ${d(r.startdate)}.`, link: `/m/su-kien/${r.eventid}`, due: r.startdate }));
    add(await query(
      `SELECT r.requestid, r.requesttitle, r.status, r.receiveddate, m.fullname FROM internal_request r LEFT JOIN employee m ON m.employeeid=r.responsibleemployeeid WHERE r.status IN ('Open','Processing')`),
      (r) => ({ key: `internal:${r.requestid}:${r.status}`, type: "Yêu cầu nội bộ", priority: r.fullname ? "Medium" : "High", title: r.requesttitle, message: r.fullname ? "Đang chờ hoàn tất." : "Chưa phân công người xử lý.", link: `/m/yeu-cau-noi-bo/${r.requestid}`, assignee: r.fullname }));
  }
  if (can(user.roles, "baochi"))
    add(await query(`SELECT r.requestid, r.requestcontent, r.receiveddate, m.fullname FROM press_request r LEFT JOIN employee m ON m.employeeid=r.responsibleemployeeid WHERE r.responsedate IS NULL`),
      (r) => ({ key: `press:${r.requestid}`, type: "Yêu cầu báo chí", priority: "High", title: r.requestcontent.slice(0, 120), message: `Nhận ngày ${d(r.receiveddate)}, chưa phản hồi.`, link: `/m/yeu-cau-bao-chi/${r.requestid}`, assignee: r.fullname }));
  if (can(user.roles, "doitac")) {
    add(await query(`SELECT r.proposalid, r.receiveddate, p.partnername, m.fullname FROM cooperation_proposal r JOIN partner p USING (partnerid) LEFT JOIN employee m ON m.employeeid=r.responsibleemployeeid WHERE COALESCE(r.decision,'')='' AND COALESCE(r.status,'') NOT IN ('Accepted','Rejected')`),
      (r) => ({ key: `proposal:${r.proposalid}`, type: "Đề xuất hợp tác", priority: "Medium", title: r.partnername, message: "Đề xuất chưa được phản hồi.", link: `/m/de-xuat/${r.proposalid}`, assignee: r.fullname }));
    add(await query(`SELECT cooperationid, programname, enddate FROM cooperation_program WHERE enddate BETWEEN $1 AND $1::date + 30 AND COALESCE(status,'') NOT IN ('Completed','Cancelled')`, [today]),
      (r) => ({ key: `program:${r.cooperationid}:${r.enddate}`, type: "Chương trình sắp đến hạn", priority: "Medium", title: r.programname, message: `Kết thúc ngày ${d(r.enddate)}.`, link: `/m/chuong-trinh/${r.cooperationid}`, due: r.enddate }));
  }
  return out;
}

export async function syncNotifications(user: User) {
  const list = await reminders(user);
  await query(
    `INSERT INTO pr_notification (user_id, dedupe_key, type, priority, title, message, link, due_at, assignee)
     SELECT $1, x.key, x.type, x.priority, left(x.title,255), x.message, x.link, x.due, x.assignee
       FROM jsonb_to_recordset($2::jsonb) AS x(key text, type text, priority text, title text, message text, link text, due date, assignee text)
     ON CONFLICT (user_id, dedupe_key) DO UPDATE SET message=EXCLUDED.message, title=EXCLUDED.title, priority=EXCLUDED.priority, assignee=EXCLUDED.assignee, resolved_at=NULL`,
    [user.userid, JSON.stringify(list)]);
  await query("UPDATE pr_notification SET resolved_at=now() WHERE user_id=$1 AND resolved_at IS NULL AND NOT (dedupe_key = ANY($2))", [user.userid, list.map((n) => n.key)]);
}
