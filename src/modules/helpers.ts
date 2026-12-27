import type { Field, FieldType, Option } from "./types";

type X = Partial<Field>;
export const f = (name: string, label: string, type: FieldType = "text", x: X = {}): Field => ({ name, label, type, ...x });
export const ref = (name: string, label: string, resource: string, x: X = {}) => f(name, label, "ref", { ref: resource, ...x });
export const sel = (name: string, label: string, options: Option[], x: X = {}) => f(name, label, "select", { options, list: true, filter: true, ...x });
export const email = (x: X = {}) => f("email", "Email", "email", { max: 255, list: true, search: true, ...x });
export const phone = () => f("phone", "Điện thoại", "text", { max: 20, list: true, search: true });
