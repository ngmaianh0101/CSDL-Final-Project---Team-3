import type { Option } from "./types";

const o = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

// Các trạng thái CÓ ràng buộc CHECK trong CSDL (giữ nguyên giá trị).
export const PLAN_STATUS = o([["Draft", "Nháp"], ["Pending", "Chờ duyệt"], ["Approved", "Đã duyệt"], ["In Progress", "Đang triển khai"], ["Completed", "Hoàn thành"], ["Cancelled", "Đã hủy"]]);
export const PRODUCTION_STATUS = o([["Draft", "Nháp"], ["Pending Editing", "Chờ biên tập"], ["Pending Completion", "Chờ hoàn thiện"], ["Completed", "Hoàn thành"], ["Cancelled", "Đã hủy"]]);
export const APPROVAL_STATUS = o([["Pending", "Chờ phê duyệt"], ["Approved", "Đã duyệt"], ["Rejected", "Từ chối"], ["Revoked", "Thu hồi"]]);
export const PUBLICATION_STATUS = o([["Not Scheduled", "Chưa lên lịch"], ["Scheduled", "Đã lên lịch"], ["Failed", "Đăng thất bại"], ["Published", "Đã đăng"]]);
export const SPONSOR_TYPE = o([["Cash", "Hiện kim"], ["In-kind", "Hiện vật"]]);

// Các cột KHÔNG có CHECK trong CSDL: danh mục dưới đây là ĐỀ XUẤT, cần Phòng xác nhận.
export const PROGRAM_STATUS = o([["Planned", "Dự kiến"], ["In Progress", "Đang triển khai"], ["Completed", "Hoàn thành"], ["Cancelled", "Đã hủy"]]);
export const POLICY_STATUS = o([["Draft", "Dự thảo"], ["Active", "Đang hiệu lực"], ["Expired", "Hết hiệu lực"]]);
export const PARTNER_STATUS = o([["Potential", "Tiềm năng"], ["Active", "Đang hợp tác"], ["Paused", "Tạm dừng"], ["Ended", "Đã kết thúc"]]);
export const PROPOSAL_STATUS = o([["New", "Mới tiếp nhận"], ["Reviewing", "Đang xem xét"], ["Accepted", "Chấp thuận"], ["Rejected", "Từ chối"]]);
export const AGREEMENT_STATUS = o([["Draft", "Dự thảo"], ["Signed", "Đã ký"], ["Expired", "Hết hạn"], ["Terminated", "Chấm dứt"]]);
export const SPONSOR_STATUS = o([["Proposed", "Đề xuất"], ["Committed", "Đã cam kết"], ["Received", "Đã tiếp nhận"], ["Handed Over", "Đã bàn giao"], ["Cancelled", "Đã hủy"]]);
export const REQUEST_STATUS = o([["Open", "Mới"], ["Processing", "Đang xử lý"], ["Closed", "Đã đóng"], ["Cancelled", "Đã hủy"]]);

export const ALL_STATUS_LABELS: Record<string, string> = Object.fromEntries(
  [PLAN_STATUS, PRODUCTION_STATUS, APPROVAL_STATUS, PUBLICATION_STATUS, SPONSOR_TYPE, PROGRAM_STATUS, POLICY_STATUS,
    PARTNER_STATUS, PROPOSAL_STATUS, AGREEMENT_STATUS, SPONSOR_STATUS, REQUEST_STATUS].flat().map((x) => [x.value, x.label]),
);
