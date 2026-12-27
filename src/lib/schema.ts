import { z } from "zod";
import type { Field, Resource } from "@/modules/types";

function fieldSchema(f: Field) {
  const need = `${f.label}: bắt buộc nhập`;
  let s: z.ZodType<any>;
  switch (f.type) {
    case "number": case "ref":
      s = z.coerce.number({ error: need }).int(`${f.label}: phải là số nguyên`).positive(need); break;
    case "money":
      s = z.coerce.number({ error: `${f.label}: phải là số` }).min(0, `${f.label}: không được âm`).max(9999999999999, `${f.label}: quá lớn`); break;
    case "date":
      s = z.string({ error: need }).regex(/^\d{4}-\d{2}-\d{2}$/, `${f.label}: ngày không hợp lệ`); break;
    case "datetime":
      s = z.string({ error: need }).regex(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/, `${f.label}: thời gian không hợp lệ`); break;
    case "email":
      s = z.email(`${f.label}: không đúng định dạng`).max(f.max ?? 255); break;
    case "url":
      s = z.string().regex(/^https?:\/\/\S+$/i, `${f.label}: phải bắt đầu bằng http:// hoặc https://`); break;
    case "select":
      s = z.enum(f.options!.map((o) => o.value) as [string, ...string[]], { error: `${f.label}: giá trị không hợp lệ` }); break;
    case "bool":
      s = z.boolean(); break;
    default: {
      let t = z.string({ error: need }).trim().min(1, need);
      if (f.max) t = t.max(f.max, `${f.label}: tối đa ${f.max} ký tự`);
      s = t;
    }
  }
  const empty = (v: unknown) => (v === "" || v === undefined || (typeof v === "string" && v.trim() === "") ? null : v);
  return z.preprocess(empty, f.required ? z.custom((v) => v !== null, need).pipe(s) : s.nullable());
}

/** Các trường người dùng được nhập. Trường lạ gửi lên sẽ bị loại bỏ. */
export const editableFields = (r: Resource, isNew: boolean) => r.fields.filter((f) => !f.auto && (isNew || !f.createOnly));

export function buildSchema(r: Resource, isNew: boolean) {
  return z.object(Object.fromEntries(editableFields(r, isNew).map((f) => [f.name, fieldSchema(f)])));
}
