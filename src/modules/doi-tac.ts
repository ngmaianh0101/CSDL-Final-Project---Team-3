import type { Resource } from "./types";
import { f, ref, sel, email, phone } from "./helpers";
import * as S from "./statuses";

const M = "doitac" as const;

export const doiTac: Resource[] = [
  {
    key: "doi-tac", table: "partner", pk: ["partnerid"], module: M, title: "Đối tác", singular: "đối tác", nghiepVu: [9],
    label: "r.partnername", sort: { col: "partnername", dir: "asc" },
    fields: [
      f("partnername", "Tên đối tác", "text", { required: true, max: 255, list: true, search: true }),
      f("partnertype", "Loại hình", "text", { max: 100, list: true, search: true }),
      f("industry", "Lĩnh vực", "text", { max: 100, list: true, search: true }),
      sel("relationshipstatus", "Trạng thái quan hệ", S.PARTNER_STATUS),
      f("address", "Địa chỉ", "textarea"), email(), phone(),
    ],
    children: [
      { resource: "dau-moi-doi-tac", fk: "partnerid" }, { resource: "tham-gia-hop-tac", fk: "partnerid" },
      { resource: "thoa-thuan", fk: "partnerid" }, { resource: "de-xuat", fk: "partnerid" }, { resource: "tai-tro", fk: "partnerid" },
    ],
  },
  {
    key: "dau-moi-doi-tac", table: "partner_contact", pk: ["contactid"], module: M, title: "Đầu mối đối tác", singular: "đầu mối", nghiepVu: [9],
    label: "r.fullname", sort: { col: "fullname", dir: "asc" },
    fields: [
      f("fullname", "Họ tên", "text", { required: true, max: 255, list: true, search: true }),
      ref("partnerid", "Đối tác", "doi-tac", { required: true, list: true, filter: true }),
      f("position", "Chức vụ", "text", { max: 100, list: true }), email(), phone(),
    ],
  },
  {
    key: "de-xuat", table: "cooperation_proposal", pk: ["proposalid"], module: M, title: "Đề xuất hợp tác", singular: "đề xuất", nghiepVu: [10],
    label: "left(r.proposalcontent, 80)", sort: { col: "receiveddate", dir: "desc" },
    fields: [
      f("proposalcontent", "Nội dung đề xuất", "textarea", { list: true, search: true }),
      ref("partnerid", "Đối tác", "doi-tac", { required: true, list: true, filter: true }),
      f("receiveddate", "Ngày nhận", "date", { list: true }),
      f("cooperationscope", "Phạm vi hợp tác", "textarea", { list: true, search: true }),
      sel("status", "Trạng thái", S.PROPOSAL_STATUS),
      ref("responsibleemployeeid", "Người xử lý", "nhan-su", { list: true, filter: true }),
      f("decision", "Ý kiến chỉ đạo / phản hồi", "textarea"),
    ],
  },
  {
    key: "chuong-trinh", table: "cooperation_program", pk: ["cooperationid"], module: M, title: "Chương trình hợp tác", singular: "chương trình hợp tác", nghiepVu: [11],
    label: "r.programname", sort: { col: "startdate", dir: "desc" },
    fields: [
      f("programname", "Tên chương trình", "text", { required: true, max: 255, list: true, search: true }),
      f("startdate", "Bắt đầu", "date", { list: true }), f("enddate", "Kết thúc", "date", { list: true }),
      ref("responsibleunitid", "Đơn vị chủ trì", "don-vi", { list: true, filter: true }),
      sel("status", "Trạng thái", S.PROGRAM_STATUS),
      f("result", "Kết quả, đánh giá", "textarea"),
    ],
    children: [{ resource: "tham-gia-hop-tac", fk: "cooperationid" }, { resource: "thoa-thuan", fk: "cooperationid" }, { resource: "tai-tro", fk: "cooperationid" }],
  },
  {
    key: "tham-gia-hop-tac", table: "partner_program", pk: ["partnerid", "cooperationid"], module: M, title: "Đối tác tham gia chương trình", singular: "liên kết đối tác – chương trình", nghiepVu: [11],
    label: "r.participationrole", sort: { col: "cooperationid", dir: "desc" },
    fields: [
      ref("partnerid", "Đối tác", "doi-tac", { required: true, createOnly: true, list: true, filter: true }),
      ref("cooperationid", "Chương trình", "chuong-trinh", { required: true, createOnly: true, list: true, filter: true }),
      f("participationrole", "Vai trò tham gia", "text", { max: 100, list: true }),
    ],
  },
  {
    key: "thoa-thuan", table: "agreement", pk: ["agreementid"], module: M, title: "Thỏa thuận hợp tác", singular: "thỏa thuận", nghiepVu: [11],
    label: "r.agreementname", sort: { col: "signingdate", dir: "desc" },
    fields: [
      f("agreementname", "Tên thỏa thuận", "text", { required: true, max: 255, list: true, search: true }),
      ref("partnerid", "Đối tác", "doi-tac", { required: true, list: true, filter: true }),
      ref("cooperationid", "Chương trình", "chuong-trinh", { list: true, filter: true }),
      f("agreementtype", "Loại", "text", { max: 100, list: true, search: true }),
      f("signingdate", "Ngày ký", "date", { list: true }), f("expirydate", "Ngày hết hạn", "date", { list: true }),
      sel("status", "Trạng thái", S.AGREEMENT_STATUS),
      f("documenturl", "Văn bản", "url"),
    ],
  },
  {
    key: "tai-tro", table: "sponsorship", pk: ["sponsorshipid"], module: M, title: "Tài trợ", singular: "khoản tài trợ", nghiepVu: [12],
    label: "coalesce(left(r.description, 60), r.sponsorshiptype)", sort: { col: "receiveddate", dir: "desc" },
    fields: [
      f("description", "Mô tả khoản tài trợ", "textarea", { list: true, search: true }),
      ref("partnerid", "Nhà tài trợ", "doi-tac", { required: true, list: true, filter: true }),
      ref("cooperationid", "Chương trình", "chuong-trinh", { list: true, filter: true }),
      sel("sponsorshiptype", "Hình thức", S.SPONSOR_TYPE, { required: true }),
      f("value", "Giá trị quy đổi (đ)", "money", { list: true }),
      f("receiveddate", "Ngày tiếp nhận", "date", { list: true }), f("handoverdate", "Ngày bàn giao", "date", { list: true }),
      sel("status", "Tình trạng", S.SPONSOR_STATUS),
    ],
  },
];
