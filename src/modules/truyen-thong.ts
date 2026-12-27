import type { Resource } from "./types";
import { f, ref, sel } from "./helpers";
import * as S from "./statuses";

const M = "truyenthong" as const;

export const truyenThong: Resource[] = [
  {
    key: "su-kien", table: "event", pk: ["eventid"], module: M, title: "Sự kiện", singular: "sự kiện", nghiepVu: [1],
    label: "r.eventname", sort: { col: "startdate", dir: "desc" },
    fields: [
      f("eventname", "Tên sự kiện", "text", { required: true, max: 255, list: true, search: true }),
      f("startdate", "Bắt đầu", "date", { list: true }),
      f("enddate", "Kết thúc", "date", { list: true }),
      f("location", "Địa điểm", "text", { max: 255, list: true, search: true }),
      ref("organizerunitid", "Đơn vị tổ chức", "don-vi", { list: true, filter: true }),
      f("description", "Mô tả", "textarea"),
    ],
    children: [{ resource: "ke-hoach", fk: "eventid" }, { resource: "noi-dung", fk: "eventid" }],
  },
  {
    key: "ke-hoach", table: "communication_plan", pk: ["planid"], module: M, title: "Kế hoạch truyền thông", singular: "kế hoạch", nghiepVu: [1],
    label: "r.planname", sort: { col: "startdate", dir: "desc" },
    fields: [
      f("planname", "Tên kế hoạch", "text", { required: true, max: 255, list: true, search: true }),
      ref("eventid", "Sự kiện", "su-kien", { required: true, list: true, filter: true }),
      f("createddate", "Ngày lập", "date", { auto: true }),
      f("startdate", "Triển khai từ", "date", { list: true }),
      f("enddate", "Đến", "date", { list: true }),
      sel("status", "Trạng thái", S.PLAN_STATUS, { required: true }),
      f("budget", "Kinh phí dự kiến (đ)", "money", { list: true }),
      f("description", "Mô tả", "textarea"),
    ],
    children: [{ resource: "phan-cong", fk: "planid" }],
  },
  {
    key: "phan-cong", table: "plan_assignment", pk: ["planid", "employeeid"], module: M, title: "Phân công kế hoạch", singular: "phân công", nghiepVu: [1],
    label: "r.assignmentrole", sort: { col: "assigneddate", dir: "desc" },
    fields: [
      ref("planid", "Kế hoạch", "ke-hoach", { required: true, createOnly: true, list: true, filter: true }),
      ref("employeeid", "Nhân sự", "nhan-su", { required: true, createOnly: true, list: true, filter: true }),
      f("assignmentrole", "Vai trò trong kế hoạch", "text", { max: 100, list: true, search: true }),
      f("assigneddate", "Ngày phân công", "date", { list: true }),
    ],
  },
  {
    key: "noi-dung", table: "content", pk: ["contentid"], module: M, title: "Nội dung truyền thông", singular: "nội dung", nghiepVu: [2],
    label: "r.title", sort: { col: "createddate", dir: "desc" },
    fields: [
      f("title", "Tiêu đề", "text", { required: true, max: 500, list: true, search: true }),
      ref("contenttypeid", "Loại", "loai-noi-dung", { list: true, filter: true }),
      ref("eventid", "Sự kiện", "su-kien", { list: true, filter: true }),
      f("deadline", "Hạn hoàn thành", "date", { list: true }),
      ref("createdby", "Người tạo", "nhan-su"),
      ref("assignedto", "Người phụ trách", "nhan-su", { list: true, filter: true }),
      f("createddate", "Ngày tạo", "datetime", { auto: true }),
    ],
    children: [{ resource: "phien-ban", fk: "contentid" }, { resource: "tai-lieu", fk: "contentid" }],
  },
  {
    key: "phien-ban", table: "content_version", pk: ["versionid"], module: M, title: "Phiên bản nội dung", singular: "phiên bản", nghiepVu: [2],
    label: "(SELECT c.title FROM content c WHERE c.contentid = r.contentid) || ' – v' || r.versionnumber",
    sort: { col: "createddate", dir: "desc" },
    note: "Số phiên bản được cấp tự động; phiên bản mới nhất trở thành phiên bản hiện hành. Nội dung đã từng được duyệt không sửa đè: hãy tạo phiên bản mới.",
    fields: [
      ref("contentid", "Nội dung", "noi-dung", { required: true, createOnly: true, list: true, filter: true }),
      f("versionnumber", "Số phiên bản", "number", { auto: true, list: true }),
      sel("productionstatus", "Trạng thái sản xuất", S.PRODUCTION_STATUS, { required: true }),
      f("contenttext", "Nội dung bài", "textarea"),
      f("fileurl", "Đường dẫn tệp", "url"),
      f("iscurrent", "Hiện hành", "bool", { auto: true, list: true, filter: true }),
      f("createddate", "Ngày tạo phiên bản", "datetime", { auto: true, list: true }),
    ],
    children: [{ resource: "phe-duyet", fk: "versionid" }, { resource: "dang-tai", fk: "versionid" }],
  },
  {
    key: "phe-duyet", table: "approval", pk: ["approvalid"], module: M, title: "Lịch sử phê duyệt", singular: "bản ghi phê duyệt", nghiepVu: [3],
    label: "r.approvalstatus", sort: { col: "approvalid", dir: "desc" }, appendOnly: true,
    note: "Lịch sử chỉ được thêm, không sửa/xóa. Bản ghi mới nhất quyết định phiên bản có được đăng hay không. Chỉ Admin/Manager được duyệt, từ chối, thu hồi.",
    fields: [
      ref("versionid", "Phiên bản", "phien-ban", { required: true, list: true, filter: true }),
      sel("approvalstatus", "Kết quả", S.APPROVAL_STATUS, { required: true }),
      ref("approverid", "Người phê duyệt", "nhan-su", { auto: true, list: true }),
      f("approvaldate", "Thời gian", "datetime", { auto: true, list: true }),
      f("comments", "Ý kiến", "textarea", { list: true, search: true }),
    ],
  },
  {
    key: "dang-tai", table: "publication", pk: ["publicationid"], module: M, title: "Lịch và kết quả đăng tải", singular: "lượt đăng", nghiepVu: [3],
    label: "r.publicationstatus", sort: { col: "publicationid", dir: "desc" },
    fields: [
      ref("versionid", "Phiên bản", "phien-ban", { required: true, createOnly: true, list: true, filter: true }),
      ref("channelid", "Kênh", "kenh", { required: true, list: true, filter: true }),
      sel("publicationstatus", "Trạng thái đăng", S.PUBLICATION_STATUS, { required: true }),
      f("scheduleddate", "Lịch đăng", "datetime", { list: true }),
      f("publisheddate", "Thời điểm đăng", "datetime", { list: true }),
      f("publishedurl", "Đường dẫn bài đã đăng", "url", { list: true }),
    ],
  },
  {
    key: "tai-lieu", table: "asset", pk: ["assetid"], module: M, title: "Tư liệu, hình ảnh, video", singular: "tư liệu", nghiepVu: [2],
    label: "r.assetname", sort: { col: "uploadeddate", dir: "desc" },
    fields: [
      f("assetname", "Tên tư liệu", "text", { required: true, max: 255, list: true, search: true }),
      ref("contentid", "Nội dung", "noi-dung", { required: true, list: true, filter: true }),
      f("assettype", "Loại", "text", { max: 50, list: true, search: true }),
      f("fileurl", "Đường dẫn", "url", { required: true, list: true }),
      ref("uploadedby", "Người tải lên", "nhan-su", { list: true }),
      f("uploadeddate", "Ngày tải", "datetime", { auto: true, list: true }),
    ],
  },
  {
    key: "kenh", table: "channel", pk: ["channelid"], module: M, title: "Kênh truyền thông", singular: "kênh", nghiepVu: [3],
    label: "r.channelname", sort: { col: "channelname", dir: "asc" },
    fields: [
      f("channelname", "Tên kênh", "text", { required: true, max: 100, list: true, search: true }),
      f("channeltype", "Loại kênh", "text", { max: 100, list: true, search: true }),
      f("url", "Đường dẫn", "url", { list: true }),
    ],
  },
  {
    key: "loai-noi-dung", table: "content_type", pk: ["contenttypeid"], module: M, title: "Loại nội dung", singular: "loại nội dung", nghiepVu: [2],
    label: "r.typename", sort: { col: "typename", dir: "asc" },
    fields: [
      f("typename", "Tên loại", "text", { required: true, max: 100, list: true, search: true }),
      f("description", "Mô tả", "textarea", { list: true }),
    ],
  },
  {
    key: "yeu-cau-noi-bo", table: "internal_request", pk: ["requestid"], module: M, title: "Yêu cầu, thông tin từ nội bộ", singular: "yêu cầu nội bộ", nghiepVu: [4],
    label: "r.requesttitle", sort: { col: "receiveddate", dir: "desc" },
    fields: [
      f("requesttitle", "Tiêu đề", "text", { required: true, max: 255, list: true, search: true }),
      ref("senderunitid", "Đơn vị gửi", "don-vi", { required: true, list: true, filter: true }),
      ref("receiverunitid", "Đơn vị nhận", "don-vi"),
      ref("responsibleemployeeid", "Người xử lý", "nhan-su", { list: true, filter: true }),
      f("receiveddate", "Ngày nhận", "datetime", { list: true }),
      sel("status", "Trạng thái", S.REQUEST_STATUS, { required: true }),
      f("requestcontent", "Nội dung yêu cầu", "textarea", { search: true }),
      f("responsecontent", "Nội dung phản hồi", "textarea"),
      f("completeddate", "Ngày hoàn tất", "datetime", { list: true, hint: "Tự điền khi chuyển sang Đã đóng" }),
    ],
  },
];
