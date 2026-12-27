# Database

31 bảng gốc trong `db/001_baseline.sql` được giữ nguyên theo file thiết kế của nhóm (kèm trigger và view `V_CONTENT_STATUS`).

## Bảng bổ sung (`db/101_smart_hub.sql`)
Cần thêm vì 31 bảng không có chỗ lưu các dữ liệu này.

| Bảng | Mục đích | Khóa chính | Khóa ngoại |
|---|---|---|---|
| pr_campaign_meta | Mục tiêu, mức ưu tiên chiến dịch (1-1) | plan_id | communication_plan |
| pr_ai_generation | Lịch sử AI, bản đã sửa, yêu thích | generation_id | user_account, event, communication_plan, content_version |
| pr_notification | Thông báo, trạng thái đã đọc | notification_id | user_account |
| pr_status_history | Ai đổi trạng thái, lúc nào | history_id | user_account |
| pr_request_plan | Gắn yêu cầu nội bộ với kế hoạch (n-n) | (request_id, plan_id) | internal_request, communication_plan |
| pr_kpi_metric | KPI theo chiến dịch, kênh, ngày | metric_id | communication_plan, channel, publication, user_account |
| pr_report | Ảnh chụp báo cáo đã lưu | report_id | communication_plan, user_account |

## Gỡ phần bổ sung (rollback)
`psql "<DATABASE_URL>" -c "SET search_path TO pr" -f db/101_smart_hub_down.sql`

Lệnh này **xóa toàn bộ** dữ liệu AI, KPI, thông báo, lịch sử; 31 bảng gốc không bị ảnh hưởng.
Sau khi gỡ, các chức năng Smart Tools không chạy được cho đến khi chạy lại `npm run db:setup`.

## Dữ liệu mẫu
`db/sample_data.sql` và `db/sample_hub.sql` là dữ liệu hư cấu, tên có đuôi "(mẫu)", KPI đánh dấu `source='sample'`.
