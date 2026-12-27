import { notFound, redirect } from "next/navigation";
import { currentUser } from "./auth";
import { can, type Module } from "./permissions";

/** Chặn truy cập trang theo quyền (API cũng tự kiểm tra lại). */
export async function guard(module: Module) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!can(user.roles, module)) notFound();
  return { user, canWrite: can(user.roles, module, "write"), canApprove: can(user.roles, module, "approve") };
}
