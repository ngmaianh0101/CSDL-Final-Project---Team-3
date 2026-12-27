// Ánh xạ 6 vai trò (bảng ROLE / USER_ROLE) sang quyền theo phân hệ.
export type Module = "truyenthong" | "baochi" | "doitac" | "danhmuc" | "quantri";
export type Action = "read" | "write" | "approve";

const BUSINESS: Module[] = ["truyenthong", "baochi", "doitac", "danhmuc"];
type Grant = Partial<Record<Module, Action[]>>;
const grant = (mods: Module[], actions: Action[]): Grant => Object.fromEntries(mods.map((m) => [m, actions]));

export const ROLE_PERMISSIONS: Record<string, Grant> = {
  Admin: grant([...BUSINESS, "quantri"], ["read", "write", "approve"]),
  Manager: grant(BUSINESS, ["read", "write", "approve"]),
  "Communication Staff": { truyenthong: ["read", "write"], danhmuc: ["read"] },
  "Press Staff": { baochi: ["read", "write"], danhmuc: ["read"] },
  "Partnership Staff": { doitac: ["read", "write"], danhmuc: ["read"] },
  Viewer: grant(BUSINESS, ["read"]),
};

export function can(roles: string[], module: Module, action: Action = "read") {
  return roles.some((r) => ROLE_PERMISSIONS[r]?.[module]?.includes(action));
}
