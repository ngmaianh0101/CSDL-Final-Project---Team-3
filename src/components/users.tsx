"use client";
import { useState } from "react";
import { api, Badge, ErrorBox, Loading, Modal, PageTitle, toast, useApi } from "./ui";

export function Users() {
  const { data, error, reload } = useApi<any>("/api/users");
  const [edit, setEdit] = useState<any>(null);
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const roleids = f.getAll("role").map(Number);
    const password = String(f.get("password") || "");
    try {
      await api("/api/users", "POST", edit.userid
        ? { action: "update", userid: edit.userid, isactive: f.get("isactive") === "on", roleids, ...(password && { password }) }
        : { action: "create", employeeid: Number(f.get("employeeid")), username: f.get("username"), password, roleids });
      toast("Đã lưu tài khoản."); setEdit(null); reload();
    } catch (err: any) { toast(err.message, false); }
  };
  return (
    <>
      <PageTitle title="Người dùng" sub="Mỗi nhân sự có tối đa một tài khoản. Tài khoản không bị xóa, chỉ khóa để giữ lịch sử."><button className="btn btn-primary" onClick={() => setEdit({ roleids: [] })}>Thêm tài khoản</button></PageTitle>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr>{["Tên đăng nhập", "Nhân sự", "Vai trò", "Trạng thái", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{data.users.map((u: any) => (
            <tr key={u.userid}>
              <td className="td font-medium">{u.username}</td><td className="td">{u.fullname}</td>
              <td className="td">{data.roles.filter((r: any) => u.roleids.includes(r.roleid)).map((r: any) => r.rolename).join(", ")}</td>
              <td className="td"><Badge label={u.isactive ? "Hoạt động" : "Đã khóa"} tone={u.isactive ? "green" : "red"} /></td>
              <td className="td text-right"><button className="btn" onClick={() => setEdit(u)}>Sửa</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {edit && (
        <Modal title={edit.userid ? `Sửa tài khoản ${edit.username}` : "Thêm tài khoản"} onClose={() => setEdit(null)}>
          <form onSubmit={submit} className="space-y-3">
            {!edit.userid && <>
              <label className="block">Nhân sự<select name="employeeid" className="input" required><option value="">— Chọn —</option>{data.employees.map((e: any) => <option key={e.employeeid} value={e.employeeid}>{e.fullname}</option>)}</select></label>
              <label className="block">Tên đăng nhập<input name="username" className="input" required minLength={3} /></label>
            </>}
            <label className="block">{edit.userid ? "Đặt mật khẩu mới (bỏ trống nếu giữ nguyên)" : "Mật khẩu"}<input name="password" type="password" className="input" minLength={8} required={!edit.userid} autoComplete="new-password" /></label>
            <fieldset><legend className="font-medium">Vai trò</legend>{data.roles.map((r: any) => (
              <label key={r.roleid} className="flex gap-2 py-0.5"><input type="checkbox" name="role" value={r.roleid} defaultChecked={edit.roleids.includes(r.roleid)} /> {r.rolename} <span className="text-stone-500">– {r.description}</span></label>))}</fieldset>
            {edit.userid && <label className="flex gap-2"><input type="checkbox" name="isactive" defaultChecked={edit.isactive} /> Tài khoản đang hoạt động</label>}
            <div className="flex justify-end"><button className="btn btn-primary">Lưu</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
