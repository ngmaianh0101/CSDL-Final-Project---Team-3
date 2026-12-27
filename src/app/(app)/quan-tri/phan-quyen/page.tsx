import { ROLE_PERMISSIONS } from "@/lib/permissions";
const MODULES = [["truyenthong", "Truyền thông"], ["baochi", "Báo chí – cộng đồng"], ["doitac", "Đối tác – hợp tác"], ["danhmuc", "Đơn vị, nhân sự"], ["quantri", "Quản trị người dùng"]] as const;
const LABEL = { read: "Xem", write: "Thêm/sửa/xóa", approve: "Phê duyệt" };

export default function Page() {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold text-brand-900">Phân quyền</h1>
      <p className="mb-4 text-stone-600">Vai trò lấy từ bảng ROLE, gán qua USER_ROLE. Ma trận quyền được kiểm tra ở máy chủ; đổi vai trò của người dùng tại trang Người dùng.</p>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Vai trò</th>{MODULES.map(([k, l]) => <th key={k} className="th">{l}</th>)}</tr></thead>
          <tbody>{Object.entries(ROLE_PERMISSIONS).map(([role, g]) => (
            <tr key={role}><td className="td font-medium">{role}</td>{MODULES.map(([k]) => <td key={k} className="td">{g[k]?.map((a) => LABEL[a]).join(", ") ?? "—"}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}
