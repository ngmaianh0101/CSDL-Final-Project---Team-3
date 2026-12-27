# API và SQL

Mọi API (trừ đăng nhập) yêu cầu phiên đăng nhập và kiểm tra quyền; mọi giá trị truyền vào SQL bằng tham số.

| API | Phương thức | Chức năng |
|---|---|---|
| /api/auth/login, /api/auth/logout | POST | Đăng nhập, đăng xuất |
| /api/r/{nghiệp vụ} | GET, POST | Danh sách (tìm, lọc, sắp xếp, phân trang), thêm |
| /api/r/{nghiệp vụ}/{id} | GET, PUT, DELETE | Chi tiết, sửa, xóa |
| /api/r/{nghiệp vụ}/options | GET | Danh sách chọn trong biểu mẫu |
| /api/questions/{1-5} | GET | 5 câu hỏi hệ thống |
| /api/dashboard | GET | Số liệu tổng quan |
| /api/users | GET, POST | Quản trị người dùng |
| /api/history | GET | Lịch sử trạng thái |
| /api/request-plans | GET, POST | Gắn yêu cầu nội bộ với kế hoạch |
| /api/ai/generate, history, convert | GET/POST | Trợ lý AI |
| /api/calendar, /api/calendar/suggest | GET | Lịch và gợi ý lịch |
| /api/notifications | GET, POST | Nhắc việc |
| /api/analytics, kpi, meta, evaluate, report | GET/POST | Phân tích chiến dịch |

SQL của 5 câu hỏi: `src/lib/questions.ts` (xem được ngay trên trang câu hỏi).
Các `{nghiệp vụ}` khai báo trong `src/modules/`.
