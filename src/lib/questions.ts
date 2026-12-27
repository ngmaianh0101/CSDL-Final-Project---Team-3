import { AGREEMENT_STATUS, PROGRAM_STATUS, SPONSOR_STATUS } from "../modules/statuses";
import type { Option } from "../modules/types";
import type { Module } from "./permissions";

// Đổi mã trạng thái sang tiếng Việt ngay trong SQL (danh mục cố định trong mã nguồn).
const vi = (col: string, options: Option[]) =>
  `CASE ${col} ${options.map((o) => `WHEN '${o.value}' THEN '${o.label}'`).join(" ")} ELSE COALESCE(${col}, 'chưa rõ') END`;

export type Column = { key: string; label: string; type?: "date" | "datetime" | "status" | "money" };
export type Question = {
  n: number; title: string; module: Module; rules: string[]; sql: string; columns: Column[];
  link: (row: any) => string; month?: boolean;
};

export const QUESTIONS: Question[] = [
  {
    n: 1, module: "truyenthong", month: true,
    title: "Những sự kiện nào đang có kế hoạch truyền thông trong tháng?",
    rules: [
      "Thời gian triển khai của kế hoạch giao với tháng được chọn (không lọc theo ngày lập).",
      "Bỏ kế hoạch đã hủy. Mỗi dòng là một kế hoạch.",
      "Nếu chỉ có một trong hai ngày triển khai thì coi là kế hoạch một ngày; thiếu cả hai thì không xác định được nên không tính.",
    ],
    sql: `SELECT p.planid, e.eventid, e.eventname, e.startdate AS event_start, e.enddate AS event_end,
       p.planname, p.startdate, p.enddate, p.status,
       COALESCE((SELECT string_agg(m.fullname || COALESCE(' (' || a.assignmentrole || ')', ''), ', ' ORDER BY m.fullname)
                   FROM plan_assignment a JOIN employee m ON m.employeeid = a.employeeid
                  WHERE a.planid = p.planid), 'Chưa phân công') AS owners
  FROM communication_plan p
  JOIN event e ON e.eventid = p.eventid
 WHERE p.status <> 'Cancelled'
   AND COALESCE(p.startdate, p.enddate) <  ($1::date + INTERVAL '1 month')
   AND COALESCE(p.enddate, p.startdate) >= $1::date
 ORDER BY p.startdate, e.eventname`,
    columns: [
      { key: "eventname", label: "Sự kiện" }, { key: "event_start", label: "Ngày sự kiện", type: "date" },
      { key: "planname", label: "Kế hoạch truyền thông" }, { key: "startdate", label: "Triển khai từ", type: "date" },
      { key: "enddate", label: "Đến", type: "date" }, { key: "owners", label: "Người phụ trách" },
      { key: "status", label: "Trạng thái", type: "status" },
    ],
    link: (r) => `/m/ke-hoach/${r.planid}`,
  },
  {
    n: 2, module: "truyenthong",
    title: "Những nội dung nào đang chờ biên tập hoặc hoàn thiện?",
    rules: [
      "Chỉ xét phiên bản hiện hành: Chờ biên tập hoặc Chờ hoàn thiện.",
      "Nội dung chưa có phiên bản được liệt kê là 'Chưa xác định', không tự suy đoán.",
      "CSDL không có cột ngày sửa, nên 'cập nhật gần nhất' là ngày tạo phiên bản hiện hành.",
    ],
    sql: `SELECT c.contentid, c.title, t.typename, m.fullname AS owner, v.versionid, v.versionnumber,
       v.createddate AS updated, c.deadline, COALESCE(v.productionstatus, 'Chưa xác định') AS status
  FROM content c
  LEFT JOIN content_version v ON v.contentid = c.contentid AND v.iscurrent
  LEFT JOIN content_type t ON t.contenttypeid = c.contenttypeid
  LEFT JOIN employee m ON m.employeeid = c.assignedto
 WHERE v.versionid IS NULL OR v.productionstatus IN ('Pending Editing', 'Pending Completion')
 ORDER BY c.deadline NULLS LAST, c.contentid`,
    columns: [
      { key: "title", label: "Nội dung" }, { key: "typename", label: "Loại" }, { key: "owner", label: "Người phụ trách" },
      { key: "versionnumber", label: "Phiên bản" }, { key: "updated", label: "Cập nhật gần nhất", type: "datetime" },
      { key: "deadline", label: "Hạn", type: "date" }, { key: "status", label: "Trạng thái", type: "status" },
    ],
    link: (r) => `/m/noi-dung/${r.contentid}`,
  },
  {
    n: 3, module: "truyenthong",
    title: "Những bài viết nào đã được duyệt nhưng chưa đăng?",
    rules: [
      "Bản ghi phê duyệt MỚI NHẤT của phiên bản hiện hành là Đã duyệt (duyệt rồi thu hồi thì loại).",
      "Xét theo từng cặp phiên bản – kênh; kênh nào đã có lượt đăng thành công thì loại.",
      "Bài đã duyệt nhưng chưa chọn kênh nào cũng được liệt kê.",
    ],
    sql: `WITH approved AS (
  SELECT c.contentid, c.title, v.versionid, v.versionnumber, a.approvalstatus, a.approvaldate, m.fullname AS approver
    FROM content c
    JOIN content_version v ON v.contentid = c.contentid AND v.iscurrent AND v.productionstatus <> 'Cancelled'
    JOIN LATERAL (SELECT * FROM approval x WHERE x.versionid = v.versionid ORDER BY x.approvalid DESC LIMIT 1) a ON TRUE
    LEFT JOIN employee m ON m.employeeid = a.approverid
   WHERE a.approvalstatus = 'Approved'
), per_channel AS (   -- gộp mọi lượt đăng của một phiên bản trên một kênh
  SELECT versionid, channelid,
         bool_or(publicationstatus = 'Published') AS published,
         (array_agg(publicationstatus ORDER BY publicationid DESC))[1] AS status,
         (array_agg(scheduleddate ORDER BY publicationid DESC))[1] AS scheduleddate
    FROM publication GROUP BY versionid, channelid
)
SELECT ap.contentid, ap.title, ap.versionid, ap.versionnumber, ap.approver, ap.approvaldate,
       COALESCE(ch.channelname, 'Chưa chọn kênh') AS channelname, pc.scheduleddate,
       COALESCE(pc.status, 'Not Scheduled') AS status
  FROM approved ap
  LEFT JOIN per_channel pc ON pc.versionid = ap.versionid
  LEFT JOIN channel ch ON ch.channelid = pc.channelid
 WHERE pc.published IS NOT TRUE
 ORDER BY pc.scheduleddate NULLS FIRST, ap.title, channelname`,
    columns: [
      { key: "title", label: "Bài viết" }, { key: "versionnumber", label: "Phiên bản" }, { key: "approver", label: "Người duyệt" },
      { key: "approvaldate", label: "Duyệt lúc", type: "datetime" }, { key: "channelname", label: "Kênh dự kiến" },
      { key: "scheduleddate", label: "Lịch đăng", type: "datetime" }, { key: "status", label: "Trạng thái đăng", type: "status" },
    ],
    link: (r) => `/m/phien-ban/${r.versionid}`,
  },
  {
    n: 4, module: "baochi",
    title: "Phòng đã làm việc với những cơ quan báo chí nào?",
    rules: [
      "Chỉ cơ quan có ít nhất một lần tương tác được ghi nhận. Chỉ có trong danh bạ hoặc chỉ gửi yêu cầu thì không tính.",
      "Mỗi cơ quan một dòng; bấm vào để xem từng lần làm việc.",
    ],
    sql: `SELECT o.pressid, o.pressname, o.presstype, concat_ws(' · ', o.email, o.phone) AS contact,
       count(i.interactionid)::int AS times, max(i.interactiondate) AS last_date,
       string_agg(DISTINCT m.fullname, ', ') AS owners,
       string_agg(DISTINCT pc.fullname, ', ') AS reporters,
       (array_agg(i.topic ORDER BY i.interactiondate DESC))[1] AS last_topic
  FROM press_organization o
  JOIN press_interaction i ON i.pressid = o.pressid
  LEFT JOIN employee m ON m.employeeid = i.employeeid
  LEFT JOIN press_contact pc ON pc.presscontactid = i.presscontactid
 GROUP BY o.pressid
 ORDER BY last_date DESC`,
    columns: [
      { key: "pressname", label: "Cơ quan báo chí" }, { key: "contact", label: "Liên hệ" }, { key: "reporters", label: "Đầu mối đã làm việc" },
      { key: "owners", label: "Người phụ trách" }, { key: "times", label: "Số lần" },
      { key: "last_date", label: "Gần nhất", type: "datetime" }, { key: "last_topic", label: "Chủ đề gần nhất" },
    ],
    link: (r) => `/m/co-quan-bao-chi/${r.pressid}`,
  },
  {
    n: 5, module: "doitac",
    title: "Danh sách đối tác và lịch sử hợp tác hiện tại là gì?",
    rules: [
      "Mọi đối tác đều được liệt kê. Lịch sử gồm chương trình, thỏa thuận và tài trợ (đề xuất chưa được tính là hợp tác).",
      "Mỗi nhóm được gộp riêng trước khi ghép, nên không bị nhân dòng khi JOIN nhiều bảng.",
    ],
    sql: `SELECT p.partnerid, p.partnername, p.industry, p.relationshipstatus, concat_ws(' · ', p.email, p.phone) AS contact,
       pg.items AS programs, ag.items AS agreements, sp.items AS sponsorships,
       CASE WHEN pg.items IS NULL AND ag.items IS NULL AND sp.items IS NULL
            THEN 'Chưa ghi nhận hoạt động hợp tác' ELSE 'Có hoạt động hợp tác' END AS history
  FROM partner p
  LEFT JOIN LATERAL (
    SELECT string_agg(c.programname || ' [' || ${vi("c.status", PROGRAM_STATUS)} || ']', E'\\n' ORDER BY c.startdate DESC) AS items
      FROM partner_program pp JOIN cooperation_program c ON c.cooperationid = pp.cooperationid
     WHERE pp.partnerid = p.partnerid) pg ON TRUE
  LEFT JOIN LATERAL (
    SELECT string_agg(a.agreementname || ' [' || ${vi("a.status", AGREEMENT_STATUS)} || ']', E'\\n' ORDER BY a.signingdate DESC) AS items
      FROM agreement a WHERE a.partnerid = p.partnerid) ag ON TRUE
  LEFT JOIN LATERAL (
    SELECT string_agg(COALESCE(s.description, s.sponsorshiptype) || ' [' || ${vi("s.status", SPONSOR_STATUS)} || ']', E'\\n') AS items
      FROM sponsorship s WHERE s.partnerid = p.partnerid) sp ON TRUE
 ORDER BY p.partnername`,
    columns: [
      { key: "partnername", label: "Đối tác" }, { key: "industry", label: "Lĩnh vực" }, { key: "contact", label: "Liên hệ" },
      { key: "relationshipstatus", label: "Quan hệ", type: "status" }, { key: "programs", label: "Chương trình" },
      { key: "agreements", label: "Thỏa thuận" }, { key: "sponsorships", label: "Tài trợ" }, { key: "history", label: "Lịch sử" },
    ],
    link: (r) => `/m/doi-tac/${r.partnerid}`,
  },
];
