// Kiểm thử tự động qua API. CHỈ chạy trên database vừa nạp dữ liệu mẫu (script có thêm/sửa dữ liệu).
//   npm run build && npm start      (cửa sổ 1)
//   npm test                        (cửa sổ 2)
const BASE = process.env.TEST_URL || "http://localhost:3000";
const PW = process.env.DEMO_PASSWORD || "Ftu@2026";
let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { ok ? pass++ : fail++; console.log(`${ok ? "ĐẠT " : "LỖI "} ${name}${ok ? "" : "  → " + JSON.stringify(extra).slice(0, 300)}`); };

async function login(user) {
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: user, password: PW }) });
  const cookie = res.headers.get("set-cookie")?.split(";")[0] ?? "";
  return async (url, method = "GET", body) => {
    const r = await fetch(BASE + url, { method, redirect: "manual", headers: { cookie, "content-type": "application/json" }, body: body && JSON.stringify(body) });
    const t = await r.text();
    let d = t; try { d = JSON.parse(t); } catch {}
    return { s: r.status, d };
  };
}
const admin = await login("admin"), viewer = await login("viewer"), comm = await login("truyenthong"), press = await login("baochi"), partner = await login("doitac"), manager = await login("quanly");
const q = async (n, extra = "") => (await admin(`/api/questions/${n}${extra}`)).d.rows;

console.log("--- 5 câu hỏi hệ thống");
let r = await q(1, "?month=2026-12");
check("Q1 tháng 12/2026: 3 kế hoạch, bỏ kế hoạch hủy, không trùng", r.length === 3 && new Set(r.map((x) => x.planid)).size === 3, r.map((x) => x.planname));
check("Q1 tháng không có dữ liệu trả rỗng", (await q(1, "?month=2025-01")).length === 0);
check("Q1 tháng sai định dạng bị từ chối", (await admin("/api/questions/1?month=13")).s === 400);
r = await q(2);
check("Q2: đúng nội dung chờ biên tập/hoàn thiện/chưa xác định", r.map((x) => x.contentid).sort((a, b) => a - b).join() === "2,3,6,9", r.map((x) => x.contentid));
r = await q(3);
check("Q3: đã duyệt, chưa đăng theo từng kênh (gồm bài đăng thất bại; loại bản cũ, bản bị thu hồi)", r.map((x) => `${x.contentid}-${x.channelname}-${x.status}`).sort().join("|") === "1-Fanpage-Scheduled|7-Website trường-Failed", r);
r = await q(4);
check("Q4: 3 cơ quan có tương tác, không tính danh bạ", r.length === 3 && r.find((x) => x.pressid === 1).times === 2, r.map((x) => x.pressname));
r = await q(5);
check("Q5: đủ 4 đối tác, không nhân dòng", r.length === 4 && r.filter((x) => x.history === "Chưa ghi nhận hoạt động hợp tác").length === 2, r.map((x) => [x.partnername, x.history]));

console.log("--- Danh sách của mọi bảng nghiệp vụ");
const keys = ["su-kien","ke-hoach","phan-cong","noi-dung","phien-ban","phe-duyet","dang-tai","tai-lieu","kenh","loai-noi-dung","yeu-cau-noi-bo","co-quan-bao-chi","dau-moi-bao-chi","tuong-tac-bao-chi","yeu-cau-bao-chi","hoat-dong-cong-dong","don-vi-phoi-hop","quy-dinh","tai-nguyen","doi-tac","dau-moi-doi-tac","de-xuat","chuong-trinh","tham-gia-hop-tac","thoa-thuan","tai-tro","don-vi","nhan-su"];
const bad = [];
for (const k of keys) {
  const a = await admin(`/api/r/${k}?q=a`), b = await admin(`/api/r/${k}`), o = await admin(`/api/r/${k}/options`), c = await admin(`/api/r/${k}?format=csv`);
  const id = b.d.rows?.[0]?._id, one = id ? await admin(`/api/r/${k}/${id}`) : { s: 200 };
  // lưu lại nguyên trạng một bản ghi để thử đường sửa
  const up = id && k !== "phe-duyet" ? await admin(`/api/r/${k}/${id}`, "PUT", {}) : { s: 200 };
  if ([a, b, o, c, one, up].some((x) => x.s !== 200)) bad.push([k, a.s, b.s, o.s, c.s, one.s, up.s, up.d]);
}
check(`${keys.length} chức năng: xem, tìm, chọn, xuất CSV, chi tiết, lưu`, !bad.length, bad);

console.log("--- CRUD và ràng buộc");
r = await partner("/api/r/doi-tac", "POST", { partnername: "Đối tác kiểm thử" });
const pid = r.d.id;
check("Thêm đối tác", r.s === 200, r.d);
check("Sửa đối tác", (await partner(`/api/r/doi-tac/${pid}`, "PUT", { industry: "Giáo dục" })).s === 200);
check("Giá trị tài trợ âm bị chặn", (await partner("/api/r/tai-tro", "POST", { partnerid: Number(pid), sponsorshiptype: "Cash", value: -1 })).s === 400);
check("Xóa đối tác", (await partner(`/api/r/doi-tac/${pid}`, "DELETE")).s === 200);
check("Không xóa được đối tác đang có lịch sử", (await partner("/api/r/doi-tac/1", "DELETE")).s === 409);
check("Đầu mối sai cơ quan bị chặn", (await press("/api/r/tuong-tac-bao-chi", "POST", { pressid: 2, presscontactid: 1, interactiondate: "2026-12-26T10:00" })).s === 409);
check("Ngày kết thúc trước ngày bắt đầu bị chặn", (await comm("/api/r/su-kien", "POST", { eventname: "x", startdate: "2027-01-02", enddate: "2027-01-01" })).s === 400);
check("Thiếu trường bắt buộc bị chặn", (await comm("/api/r/su-kien", "POST", {})).s === 400);

console.log("--- Phân quyền");
check("Chưa đăng nhập không xem được", (await fetch(`${BASE}/api/r/doi-tac`)).status === 401);
check("Viewer chỉ xem", (await viewer("/api/r/doi-tac", "POST", { partnername: "x" })).s === 403);
check("NV truyền thông không xem đối tác", (await comm("/api/r/doi-tac")).s === 403);
check("NV báo chí không xem câu 5", (await press("/api/questions/5")).s === 403);
check("Chỉ Admin quản trị người dùng", (await manager("/api/users")).s === 403 && (await admin("/api/users")).s === 200);
check("Không tự bỏ quyền Admin", (await admin("/api/users", "POST", { action: "update", userid: 1, isactive: false, roleids: [] })).s === 409);

console.log("--- Quy trình nội dung: phiên bản → duyệt → đăng");
const cid = Number((await comm("/api/r/noi-dung", "POST", { title: "Bài kiểm thử quy trình", eventid: 2, assignedto: 2, deadline: "2026-12-30" })).d.id);
const v1 = Number((await comm("/api/r/phien-ban", "POST", { contentid: cid, productionstatus: "Completed", contenttext: "Bản 1" })).d.id);
check("Chưa duyệt thì không lên lịch được", (await comm("/api/r/dang-tai", "POST", { versionid: v1, channelid: 1, publicationstatus: "Scheduled", scheduleddate: "2027-01-02T09:00" })).s === 409);
check("Gửi duyệt", (await comm("/api/r/phe-duyet", "POST", { versionid: v1, approvalstatus: "Pending" })).s === 200);
check("Người duyệt nhận thông báo", (await manager("/api/notifications")).d.items.some((n) => n.type === "Chờ phê duyệt" && n.link === `/m/phien-ban/${v1}`));
check("Nhân viên không tự duyệt được", (await comm("/api/r/phe-duyet", "POST", { versionid: v1, approvalstatus: "Approved" })).s === 403);
check("Đang chờ duyệt thì không sửa đè nội dung", (await comm(`/api/r/phien-ban/${v1}`, "PUT", { contenttext: "sửa lén" })).s === 409);
check("Manager duyệt", (await manager("/api/r/phe-duyet", "POST", { versionid: v1, approvalstatus: "Approved" })).s === 200);
check("Bài duyệt xuất hiện ở Q3", (await q(3)).some((x) => x.contentid === cid));
check("Lịch sử phê duyệt không sửa/xóa được", (await admin("/api/r/phe-duyet/1", "DELETE")).s === 403);
let sug = (await comm("/api/calendar/suggest")).d;
check("Đề xuất lịch cho bài đã duyệt", sug.some((s) => s.kind === "unscheduled" && s.title.includes("kiểm thử") && s.action));
const pub = (await comm("/api/r/dang-tai", "POST", { versionid: v1, channelid: 1, publicationstatus: "Scheduled", scheduleddate: "2027-01-02T09:00" })).d.id;
check("Lên lịch sau khi duyệt", !!pub);
check("Đổi lịch (kéo thả)", (await comm(`/api/r/dang-tai/${pub}`, "PUT", { scheduleddate: "2027-01-03T09:00" })).s === 200);
r = (await comm("/api/calendar?from=2027-01-01&to=2027-01-07")).d;
check("Lịch phản ánh ngày mới", r.some((i) => i.id === `u${pub}` && i.date === "2027-01-03" && i.stage === "scheduled"), r.length);
const pub2 = (await comm("/api/r/dang-tai", "POST", { versionid: v1, channelid: 1, publicationstatus: "Scheduled", scheduleddate: "2027-01-03T15:00" })).d.id;
sug = (await comm("/api/calendar/suggest")).d;
check("Phát hiện trùng lịch trên kênh", sug.some((s) => s.kind === "conflict" && s.link === `/m/dang-tai/${pub2}` && s.action));
await comm(`/api/r/dang-tai/${pub2}`, "DELETE");
check("Đánh dấu đã đăng", (await comm(`/api/r/dang-tai/${pub}`, "PUT", { publicationstatus: "Published" })).s === 200);
check("Đăng xong thì rời Q3", !(await q(3)).some((x) => x.contentid === cid));
check("Không xóa lượt đã đăng", (await comm(`/api/r/dang-tai/${pub}`, "DELETE")).s === 409);
const v2 = Number((await comm("/api/r/phien-ban", "POST", { contentid: cid, productionstatus: "Draft", contenttext: "Bản 2" })).d.id);
r = (await comm(`/api/r/phien-ban?f_contentid=${cid}`)).d.rows;
check("Chỉ một phiên bản hiện hành, số tự tăng", r.filter((x) => x.iscurrent).length === 1 && r.find((x) => x.iscurrent).versionnumber === 2);
check("Duyệt bản cũ bị chặn", (await manager("/api/r/phe-duyet", "POST", { versionid: v1, approvalstatus: "Approved" })).s === 409);
await comm("/api/r/phe-duyet", "POST", { versionid: v2, approvalstatus: "Pending" });
await manager("/api/r/phe-duyet", "POST", { versionid: v2, approvalstatus: "Rejected", comments: "Bổ sung ảnh" });
check("Yêu cầu sửa → Chờ biên tập (vào Q2)", (await q(2)).some((x) => x.contentid === cid && x.status === "Pending Editing"));
check("Có lịch sử trạng thái", (await comm(`/api/history?entity=phien-ban&id=${v2}`)).d.length >= 3);
r = (await comm("/api/notifications")).d;
check("Người phụ trách nhận yêu cầu sửa", r.items.some((n) => n.type === "Yêu cầu chỉnh sửa" && n.message === "Bổ sung ảnh"));
await comm("/api/notifications", "POST", {});
check("Đánh dấu đã đọc", (await comm("/api/notifications")).d.unread === 0);
check("Gắn yêu cầu nội bộ với kế hoạch", (await comm("/api/request-plans", "POST", { requestId: 1, planId: 2 })).s === 200 && (await comm("/api/request-plans?requestId=1")).d.length === 1);

console.log("--- Phân tích chiến dịch");
r = (await comm("/api/analytics?plan=1")).d;
check("Tổng KPI đúng", r.total.reach === 4200 + 15800 + 11200 + 2600, r.total);
r = (await comm("/api/analytics?plan=2")).d;
check("Thiếu KPI giữ rỗng, không tự điền 0", r.total.rows === 0 && r.total.reach === null);
check("Nhập KPI", (await comm("/api/analytics/kpi", "POST", { rows: [{ plan_id: 2, channel_id: 1, metric_date: "2026-12-26", reach: "1000", likes: "50" }] })).s === 200);
r = (await comm("/api/analytics?plan=2&year=2026&quarter=4&month=12")).d;
check("Tỷ lệ tương tác tính đúng và lọc được", r.total.engagement_rate === 5, r.total);
check("KPI trùng bị chặn", (await comm("/api/analytics/kpi", "POST", { rows: [{ plan_id: 2, channel_id: 1, metric_date: "2026-12-26", reach: 1 }] })).s === 409);
check("KPI âm bị chặn", (await comm("/api/analytics/kpi", "POST", { rows: [{ plan_id: 2, channel_id: 2, metric_date: "2026-12-26", reach: -5 }] })).s === 400);
const rep = (await comm("/api/analytics/report", "POST", { planId: 1 })).d;
check("Lưu và mở báo cáo", (await comm(`/api/analytics/report?id=${rep.report_id}`)).d.snapshot?.total?.reach === 33800);
check("Dashboard", (await admin("/api/dashboard")).d.stats?.length === 10);

console.log("--- AI");
const ai = (await comm("/api/ai/generate")).d;
const req = { kind: "ideas", name: "FTU Open Day 2027", goal: "Nhận diện", audience: "Học sinh lớp 12", eventId: "5", planId: "" };
r = await comm("/api/ai/generate", "POST", req);
if (!ai.configured) check("Chưa có API key: báo rõ, không giả kết quả", r.s === 503, r.d);
else {
  check("Tạo ý tưởng", r.s === 200 && !!r.d.output, r.d);
  const g = r.d.generation_id;
  check("Sửa và đánh dấu yêu thích", (await comm("/api/ai/history", "POST", { id: g, editedOutput: "Bản đã sửa", favorite: true })).s === 200);
  const made = (await comm("/api/ai/convert", "POST", { id: g, text: "Bản đã sửa" })).d;
  const ver = (await comm(`/api/r/phien-ban/${made.versionid}`)).d;
  check("Chuyển sang sản xuất: phiên bản Nháp, chưa duyệt", ver.productionstatus === "Draft" && (await comm(`/api/r/phe-duyet?f_versionid=${made.versionid}`)).d.total === 0, ver);
  check("Đánh giá AI khi thiếu KPI bị từ chối", (await comm("/api/analytics/evaluate", "POST", { planId: 3 })).s === 409);
  check("Đánh giá AI khi có KPI", (await comm("/api/analytics/evaluate", "POST", { planId: 1 })).s === 200);
}
check("Viewer không gọi được AI", (await viewer("/api/ai/generate", "POST", req)).s === 403);

console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
