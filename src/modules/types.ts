import type { Module } from "@/lib/permissions";

export type Option = { value: string; label: string };
export type FieldType = "text" | "textarea" | "date" | "datetime" | "number" | "money" | "email" | "url" | "select" | "ref" | "bool";

export type Field = {
  name: string; // tên cột thật trong CSDL (chữ thường)
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  options?: Option[];
  ref?: string; // key của resource được tham chiếu
  dependsOn?: string; // lọc danh sách chọn theo trường khác (vd. đầu mối theo cơ quan)
  list?: boolean; // hiện trong bảng
  search?: boolean;
  filter?: boolean;
  createOnly?: boolean; // không cho sửa sau khi tạo
  auto?: boolean; // hệ thống tự điền, không nhập tay
  hint?: string;
};

export type Resource = {
  key: string;
  table: string;
  pk: string[];
  module: Module;
  title: string;
  singular: string;
  nghiepVu?: number[];
  label: string; // biểu thức SQL (bí danh r) để hiển thị tên bản ghi
  fields: Field[];
  sort: { col: string; dir: "asc" | "desc" };
  children?: { resource: string; fk: string }[];
  appendOnly?: boolean; // lịch sử: chỉ thêm, không sửa/xóa
  note?: string;
};
