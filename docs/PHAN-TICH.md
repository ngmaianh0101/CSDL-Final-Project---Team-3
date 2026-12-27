# Phân tích hệ thống

## 1. Cách hiểu hệ thống
Một website quản lý công việc của Phòng Truyền thông và Quan hệ đối ngoại, gồm ba mảng:
truyền thông nội bộ (sự kiện → kế hoạch → nội dung → phiên bản → phê duyệt → đăng tải),
báo chí và cộng đồng, đối tác và hợp tác. Dữ liệu lưu trong PostgreSQL theo thiết kế 31 bảng của nhóm.

## 2. Cấu trúc database (31 bảng gốc, schema `pr`)

| Nhóm | Bảng |
|---|---|
| Tổ chức, tài khoản | UNIT, EMPLOYEE, USER_ACCOUNT, ROLE, USER_ROLE |
| Truyền thông | EVENT, COMMUNICATION_PLAN, PLAN_ASSIGNMENT, CONTENT_TYPE, CONTENT, CONTENT_VERSION, APPROVAL, CHANNEL, PUBLICATION, ASSET, INTERNAL_REQUEST |
| Báo chí, cộng đồng | PRESS_ORGANIZATION, PRESS_CONTACT, PRESS_INTERACTION, PRESS_REQUEST, COMMUNITY_PROGRAM, PROGRAM_UNIT, SHARED_RESOURCE, SCHOOL_POLICY |
| Đối tác, hợp tác | PARTNER, PARTNER_CONTACT, COOPERATION_PROPOSAL, COOPERATION_PROGRAM, PARTNER_PROGRAM, AGREEMENT, SPONSORSHIP |

## 3. 12 nghiệp vụ và nơi thực hiện

| # | Màn hình | Bảng |
|---|---|---|
| 1 | Sự kiện, Kế hoạch, Phân công | event, communication_plan, plan_assignment |
| 2 | Nội dung, Phiên bản, Tư liệu, Loại nội dung | content, content_version, asset, content_type |
| 3 | Phê duyệt, Đăng tải, Kênh | approval, publication, channel |
| 4 | Yêu cầu từ nội bộ | internal_request |
| 5 | Cơ quan báo chí, Đầu mối, Lịch sử làm việc | press_organization, press_contact, press_interaction |
| 6 | Yêu cầu báo chí | press_request |
| 7 | Hoạt động cộng đồng, Đơn vị phối hợp | community_program, program_unit |
| 8 | Quy định, Tài nguyên dùng chung | school_policy, shared_resource |
| 9 | Đối tác, Đầu mối đối tác | partner, partner_contact |
| 10 | Đề xuất hợp tác | cooperation_proposal |
| 11 | Chương trình, Bên tham gia, Thỏa thuận | cooperation_program, partner_program, agreement |
| 12 | Tài trợ | sponsorship |

## 4. Điểm cần nhóm xác nhận (đang tạm xử lý như sau)

| Vấn đề | Cách đang làm |
|---|---|
| Chưa có file migration 002–004 (core_*, fact_request, pr_media_request) | **Chưa làm** tích hợp này và chức năng "Đăng ký hỗ trợ truyền thông" (Open/Processing/Closed/Cancelled) |
| Tài liệu Connect nhắc cột `ClosedDate` của cooperation_proposal nhưng DDL không có | Không thêm cột |
| Một số cột trạng thái không có ràng buộc CHECK | Dùng danh sách đề xuất trong `src/modules/statuses.ts` |
| PRESS_REQUEST không có cột trạng thái | Suy ra từ ngày và quyết định phản hồi |
| Phiên bản nội dung không có ngày sửa | Câu 2 dùng ngày tạo phiên bản |
| Câu 1: tính kế hoạch nào | Mọi kế hoạch chưa hủy giao với tháng chọn |
| Câu 5: đề xuất có là hợp tác không | Không tính |
| Số cấp phê duyệt | Một cấp (Admin hoặc Manager) |
| "Chiến dịch" trong phần nâng cấp | = kế hoạch truyền thông; nội dung lấy theo sự kiện của kế hoạch (nhiều kế hoạch cùng sự kiện sẽ dùng chung nội dung) |

## 5. Điểm yếu của thiết kế database (nên nêu trong báo cáo)
- Quy tắc khóa phiên bản đã duyệt (BR14) và phân quyền được kiểm ở ứng dụng, không ở database.
- Thiếu CHECK trên nhiều cột trạng thái nên có thể lẫn giá trị.
- CONTENT không liên kết trực tiếp với kế hoạch, và không có mức ưu tiên.

## 6. Lộ trình
Đã làm: CRUD 12 nghiệp vụ, 5 câu hỏi, dashboard, đăng nhập và phân quyền, AI, lịch, nhắc việc, phân tích.
Tiếp theo: tích hợp migration 002–004 khi có file; thử AI với khóa thật; nhắc việc chạy nền/email; xuất .xlsx.
