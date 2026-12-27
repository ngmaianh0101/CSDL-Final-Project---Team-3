import { handle } from "@/lib/api";
import { analytics, campaigns } from "@/lib/analytics";
import { calendarItems, todayVN } from "@/lib/calendar";
import { query } from "@/lib/db";
import { can, type Module } from "@/lib/permissions";
import { QUESTIONS } from "@/lib/questions";
import { addDays, suggestions } from "@/lib/scheduling";

export const GET = handle(async (user) => {
  const count = async (sql: string) => (await query(`SELECT count(*)::int AS n ${sql}`))[0].n;
  const stats: { label: string; value: number; link: string }[] = [];
  const add = async (m: Module, label: string, link: string, sql: string) => can(user.roles, m) && stats.push({ label, link, value: await count(sql) });
  await add("truyenthong", "Tổng số sự kiện", "/m/su-kien", "FROM event");
  await add("truyenthong", "Kế hoạch đang triển khai", "/m/ke-hoach", "FROM communication_plan WHERE status='In Progress'");
  await add("truyenthong", "Nội dung chờ biên tập", "/m/phien-ban", "FROM content_version WHERE iscurrent AND productionstatus='Pending Editing'");
  await add("truyenthong", "Nội dung chờ phê duyệt", "/thong-bao", `FROM content_version v JOIN LATERAL (SELECT approvalstatus FROM approval WHERE versionid=v.versionid ORDER BY approvalid DESC LIMIT 1) a ON a.approvalstatus='Pending' WHERE v.iscurrent`);
  if (can(user.roles, "truyenthong")) stats.push({ label: "Bài đã duyệt, chưa đăng", link: "/lich", value: new Set((await query(QUESTIONS[2].sql)).map((r) => r.contentid)).size });
  await add("baochi", "Yêu cầu báo chí đang chờ", "/m/yeu-cau-bao-chi", "FROM press_request WHERE responsedate IS NULL");
  await add("baochi", "Cơ quan báo chí đã tương tác", "/m/tuong-tac-bao-chi", "FROM (SELECT DISTINCT pressid FROM press_interaction) x");
  await add("doitac", "Tổng số đối tác", "/m/doi-tac", "FROM partner");
  await add("doitac", "Chương trình đang diễn ra", "/m/chuong-trinh", "FROM cooperation_program WHERE status='In Progress'");
  await add("doitac", "Hoạt động tài trợ", "/m/tai-tro", "FROM sponsorship");

  const charts: { title: string; data: { name: string; value: number }[] }[] = [];
  const chart = async (m: Module, title: string, sql: string) => can(user.roles, m) && charts.push({ title, data: await query(sql) as any });
  await chart("truyenthong", "Nội dung theo trạng thái", "SELECT COALESCE(v.productionstatus,'Chưa xác định') AS name, count(*)::int AS value FROM content c LEFT JOIN content_version v ON v.contentid=c.contentid AND v.iscurrent GROUP BY 1 ORDER BY 2 DESC");
  await chart("truyenthong", "Kế hoạch truyền thông theo tháng bắt đầu", "SELECT to_char(startdate,'MM/YYYY') AS name, count(*)::int AS value FROM communication_plan WHERE startdate IS NOT NULL AND status<>'Cancelled' GROUP BY date_trunc('month',startdate), 1 ORDER BY date_trunc('month',startdate)");
  const requests = [
    can(user.roles, "truyenthong") && "SELECT COALESCE(status,'Chưa rõ') AS s FROM internal_request",
    can(user.roles, "baochi") && "SELECT CASE WHEN responsedate IS NOT NULL THEN 'Đã phản hồi' WHEN responsedecision IS NOT NULL THEN 'Đang xử lý' ELSE 'Mới' END FROM press_request",
    can(user.roles, "doitac") && "SELECT COALESCE(status,'Chưa rõ') FROM cooperation_proposal",
  ].filter(Boolean);
  if (requests.length) charts.push({ title: "Yêu cầu và đề xuất theo trạng thái", data: await query(`SELECT CASE WHEN s IN ('Open','New') THEN 'Mới' WHEN s IN ('Processing','Reviewing') THEN 'Đang xử lý' ELSE s END AS name, count(*)::int AS value
      FROM (${requests.join(" UNION ALL ")}) x GROUP BY 1 ORDER BY 2 DESC`) as any });
  await chart("doitac", "Chương trình hợp tác theo trạng thái", "SELECT COALESCE(status,'Chưa rõ') AS name, count(*)::int AS value FROM cooperation_program GROUP BY 1 ORDER BY 2 DESC");
  const groups = [
    can(user.roles, "truyenthong") && "SELECT 'Truyền thông' AS name, (SELECT count(*) FROM communication_plan)+(SELECT count(*) FROM content)+(SELECT count(*) FROM internal_request) AS value",
    can(user.roles, "baochi") && "SELECT 'Báo chí – cộng đồng', (SELECT count(*) FROM press_interaction)+(SELECT count(*) FROM press_request)+(SELECT count(*) FROM community_program)",
    can(user.roles, "doitac") && "SELECT 'Đối tác – hợp tác', (SELECT count(*) FROM cooperation_proposal)+(SELECT count(*) FROM cooperation_program)+(SELECT count(*) FROM sponsorship)",
  ].filter(Boolean);
  if (groups.length) charts.push({ title: "Số hoạt động theo nhóm nghiệp vụ", data: await query(`SELECT name, value::int FROM (${groups.join(" UNION ALL ")}) x(name,value)`) as any });

  let comm = null;
  if (can(user.roles, "truyenthong")) {
    const today = todayVN();
    const upcoming = (await calendarItems(today, addDays(today, 14))).filter((i) => i.date >= today && i.stage !== "published").slice(0, 8);
    const [idea] = await query("SELECT generation_id, title, left(COALESCE(edited_output, output), 500) AS excerpt, created_at, model FROM pr_ai_generation WHERE kind='ideas' ORDER BY is_favorite DESC, generation_id DESC LIMIT 1");
    comm = { campaigns: (await campaigns()).filter((c) => c.status !== "Completed").slice(0, 5), upcoming, warnings: (await suggestions()).slice(0, 6), performance: (await analytics({})).total, idea: idea ?? null };
  }
  return { stats, charts, comm };
});
