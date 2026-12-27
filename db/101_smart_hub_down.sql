-- Gỡ phần bổ sung. CẢNH BÁO: mất dữ liệu AI, KPI, thông báo, lịch sử. 31 bảng gốc không bị ảnh hưởng.
DROP TABLE IF EXISTS pr_report, pr_kpi_metric, pr_request_plan, pr_status_history,
  pr_notification, pr_ai_generation, pr_campaign_meta;
