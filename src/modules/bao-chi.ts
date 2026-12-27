import type { Resource } from "./types";
import { f, ref, sel, email, phone } from "./helpers";
import * as S from "./statuses";

const M = "baochi" as const;

export const baoChi: Resource[] = [
  {
    key: "co-quan-bao-chi", table: "press_organization", pk: ["pressid"], module: M, title: "Cơ quan báo chí", singular: "cơ quan báo chí", nghiepVu: [5],
    label: "r.pressname", sort: { col: "pressname", dir: "asc" },
    fields: [
      f("pressname", "Tên cơ quan", "text", { required: true, max: 255, list: true, search: true }),
      f("presstype", "Loại hình", "text", { max: 100, list: true, search: true }),
      f("address", "Địa chỉ", "textarea"), email(), phone(),
    ],
    children: [{ resource: "dau-moi-bao-chi", fk: "pressid" }, { resource: "tuong-tac-bao-chi", fk: "pressid" }, { resource: "yeu-cau-bao-chi", fk: "pressid" }],
  },
  {
    key: "dau-moi-bao-chi", table: "press_contact", pk: ["presscontactid"], module: M, title: "Phóng viên, đầu mối báo chí", singular: "đầu mối", nghiepVu: [5],
    label: "r.fullname", sort: { col: "fullname", dir: "asc" },
    fields: [
      f("fullname", "Họ tên", "text", { required: true, max: 255, list: true, search: true }),
      ref("pressid", "Cơ quan báo chí", "co-quan-bao-chi", { required: true, list: true, filter: true }),
      f("position", "Chức vụ", "text", { max: 100, list: true }), email(), phone(),
    ],
  },
  {
    key: "tuong-tac-bao-chi", table: "press_interaction", pk: ["interactionid"], module: M, title: "Lịch sử làm việc với báo chí", singular: "lần làm việc", nghiepVu: [5],
    label: "r.topic", sort: { col: "interactiondate", dir: "desc" },
    fields: [
      f("topic", "Chủ đề", "textarea", { list: true, search: true }),
      ref("pressid", "Cơ quan báo chí", "co-quan-bao-chi", { required: true, list: true, filter: true }),
      ref("presscontactid", "Đầu mối", "dau-moi-bao-chi", { list: true, dependsOn: "pressid" }),
      ref("employeeid", "Người phụ trách", "nhan-su", { list: true, filter: true }),
      f("interactiondate", "Thời gian", "datetime", { required: true, list: true }),
      f("interactiontype", "Hình thức", "text", { max: 100, list: true, search: true }),
      f("result", "Kết quả / mức độ lan tỏa", "textarea", { list: true }),
      f("documenturl", "Tài liệu liên quan", "url"),
    ],
  },
  {
    key: "yeu-cau-bao-chi", table: "press_request", pk: ["requestid"], module: M, title: "Yêu cầu từ báo chí", singular: "yêu cầu báo chí", nghiepVu: [6],
    label: "left(r.requestcontent, 80)", sort: { col: "receiveddate", dir: "desc" },
    note: "Bảng này không có cột trạng thái. Trạng thái được suy ra: chưa có quyết định = Mới; có quyết định = Đang xử lý; có ngày phản hồi = Đã phản hồi.",
    fields: [
      f("requestcontent", "Nội dung yêu cầu", "textarea", { required: true, list: true, search: true }),
      ref("pressid", "Cơ quan báo chí", "co-quan-bao-chi", { list: true, filter: true }),
      f("requesttype", "Loại yêu cầu", "text", { max: 100, list: true, search: true }),
      f("receiveddate", "Ngày nhận", "datetime", { required: true, list: true }),
      ref("responsibleemployeeid", "Người xử lý", "nhan-su", { list: true, filter: true }),
      f("responsedecision", "Phương án phản hồi", "text", { max: 100, list: true }),
      f("responsedate", "Ngày phản hồi", "datetime", { list: true }),
    ],
  },
  {
    key: "hoat-dong-cong-dong", table: "community_program", pk: ["programid"], module: M, title: "Hoạt động cộng đồng", singular: "chương trình cộng đồng", nghiepVu: [7],
    label: "r.programname", sort: { col: "startdate", dir: "desc" },
    fields: [
      f("programname", "Tên chương trình", "text", { required: true, max: 255, list: true, search: true }),
      f("startdate", "Bắt đầu", "date", { list: true }), f("enddate", "Kết thúc", "date", { list: true }),
      f("budget", "Ngân sách (đ)", "money", { list: true }),
      sel("status", "Trạng thái", S.PROGRAM_STATUS),
      f("description", "Mô tả / báo cáo tổng kết", "textarea"),
    ],
    children: [{ resource: "don-vi-phoi-hop", fk: "programid" }],
  },
  {
    key: "don-vi-phoi-hop", table: "program_unit", pk: ["programid", "unitid"], module: M, title: "Đơn vị phối hợp", singular: "đơn vị phối hợp", nghiepVu: [7],
    label: "r.cooperationrole", sort: { col: "programid", dir: "desc" },
    fields: [
      ref("programid", "Chương trình", "hoat-dong-cong-dong", { required: true, createOnly: true, list: true, filter: true }),
      ref("unitid", "Đơn vị", "don-vi", { required: true, createOnly: true, list: true, filter: true }),
      f("cooperationrole", "Vai trò phối hợp", "text", { max: 100, list: true }),
    ],
  },
  {
    key: "quy-dinh", table: "school_policy", pk: ["policyid"], module: M, title: "Quy định và giá trị của trường", singular: "quy định", nghiepVu: [8],
    label: "r.policyname", sort: { col: "effectivedate", dir: "desc" },
    fields: [
      f("policyname", "Tên quy định", "text", { required: true, max: 255, list: true, search: true }),
      f("effectivedate", "Ngày hiệu lực", "date", { list: true }),
      sel("status", "Trạng thái", S.POLICY_STATUS),
      ref("resourceid", "Tài nguyên đính kèm", "tai-nguyen", { list: true }),
      f("description", "Mô tả", "textarea", { search: true }),
    ],
  },
  {
    key: "tai-nguyen", table: "shared_resource", pk: ["resourceid"], module: M, title: "Tài nguyên dùng chung", singular: "tài nguyên", nghiepVu: [8],
    label: "r.resourcename", sort: { col: "createddate", dir: "desc" },
    fields: [
      f("resourcename", "Tên tài nguyên", "text", { required: true, max: 255, list: true, search: true }),
      f("resourcetype", "Loại", "text", { max: 100, list: true, search: true }),
      f("fileurl", "Đường dẫn", "url", { required: true, list: true }),
      ref("ownerunitid", "Đơn vị quản lý", "don-vi", { list: true, filter: true }),
      f("createddate", "Ngày tạo", "datetime", { auto: true, list: true }),
    ],
    children: [{ resource: "quy-dinh", fk: "resourceid" }],
  },
];
