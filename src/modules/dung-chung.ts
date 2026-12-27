import type { Resource } from "./types";
import { f, ref, email, phone } from "./helpers";

export const dungChung: Resource[] = [
  {
    key: "don-vi", table: "unit", pk: ["unitid"], module: "danhmuc", title: "Đơn vị", singular: "đơn vị",
    label: "r.unitname", sort: { col: "unitname", dir: "asc" },
    fields: [
      f("unitname", "Tên đơn vị", "text", { required: true, max: 255, list: true, search: true }),
      f("unittype", "Loại đơn vị", "text", { max: 100, list: true, search: true }), email(), phone(),
    ],
  },
  {
    key: "nhan-su", table: "employee", pk: ["employeeid"], module: "danhmuc", title: "Nhân sự", singular: "nhân sự",
    label: "r.fullname", sort: { col: "fullname", dir: "asc" },
    fields: [
      f("fullname", "Họ tên", "text", { required: true, max: 255, list: true, search: true }),
      f("position", "Chức vụ", "text", { max: 100, list: true, search: true }),
      ref("unitid", "Đơn vị", "don-vi", { list: true, filter: true }), email(), phone(),
    ],
  },
];
