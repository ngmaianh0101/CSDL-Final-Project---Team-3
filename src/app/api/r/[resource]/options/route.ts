import { handle } from "@/lib/api";
import { options, resource } from "@/lib/crud";

// Chỉ trả mã + tên để chọn trong biểu mẫu/bộ lọc.
export const GET = handle(async (_user, req, { params }) => {
  const r = resource((await params).resource);
  const sp = new URL(req.url).searchParams;
  const column = sp.get("parent");
  const value = Number(sp.get("value"));
  const ok = column && r.fields.some((f) => f.name === column && f.ref) && Number.isInteger(value) && value > 0;
  return options(r, ok ? { column: column!, value } : undefined);
});
