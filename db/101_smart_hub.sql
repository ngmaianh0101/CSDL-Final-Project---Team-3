-- 101_smart_hub: bảng BỔ SUNG cho FTU Smart Communication Hub.
-- Không sửa, không xóa bất kỳ bảng/cột nào trong 31 bảng gốc. Gỡ bằng 101_smart_hub_down.sql.

-- Mục tiêu và mức ưu tiên chiến dịch (COMMUNICATION_PLAN chưa có hai thuộc tính này). Quan hệ 1-1.
CREATE TABLE IF NOT EXISTS pr_campaign_meta (
  plan_id BIGINT PRIMARY KEY REFERENCES communication_plan(planid) ON DELETE CASCADE,
  objective TEXT,
  priority VARCHAR(10) NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High','Medium','Low'))
);
-- Lịch sử sinh nội dung AI: yêu cầu, kết quả, bản đã sửa, yêu thích, liên kết sang CONTENT_VERSION.
CREATE TABLE IF NOT EXISTS pr_ai_generation (
  generation_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES user_account(userid),
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('ideas','caption','repurpose','review','evaluation','suggestion')),
  title VARCHAR(255) NOT NULL,
  input JSONB NOT NULL,
  output TEXT NOT NULL,
  edited_output TEXT,
  model VARCHAR(100) NOT NULL,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  event_id BIGINT REFERENCES event(eventid) ON DELETE SET NULL,
  plan_id BIGINT REFERENCES communication_plan(planid) ON DELETE SET NULL,
  version_id BIGINT REFERENCES content_version(versionid) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Thông báo theo người dùng. dedupe_key tránh tạo trùng cùng một nhắc việc.
CREATE TABLE IF NOT EXISTS pr_notification (
  notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES user_account(userid) ON DELETE CASCADE,
  dedupe_key VARCHAR(120) NOT NULL,
  type VARCHAR(30) NOT NULL,
  priority VARCHAR(10) NOT NULL CHECK (priority IN ('High','Medium','Low')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  link VARCHAR(255) NOT NULL,
  due_at DATE,
  assignee VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP,
  resolved_at TIMESTAMP,
  UNIQUE (user_id, dedupe_key)
);
-- Lịch sử thay đổi trạng thái (ai, lúc nào, từ đâu sang đâu).
CREATE TABLE IF NOT EXISTS pr_status_history (
  history_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity VARCHAR(40) NOT NULL,
  entity_id VARCHAR(40) NOT NULL,
  field VARCHAR(40) NOT NULL,
  old_value VARCHAR(50),
  new_value VARCHAR(50),
  changed_by BIGINT REFERENCES user_account(userid) ON DELETE SET NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_pr_history_entity ON pr_status_history(entity, entity_id);
-- Gắn yêu cầu nội bộ với kế hoạch truyền thông (không trùng với pr_media_request của migration 004).
CREATE TABLE IF NOT EXISTS pr_request_plan (
  request_id BIGINT NOT NULL REFERENCES internal_request(requestid) ON DELETE CASCADE,
  plan_id BIGINT NOT NULL REFERENCES communication_plan(planid) ON DELETE CASCADE,
  PRIMARY KEY (request_id, plan_id)
);
-- KPI thực đo theo chiến dịch, kênh, ngày (tùy chọn gắn lượt đăng cụ thể).
CREATE TABLE IF NOT EXISTS pr_kpi_metric (
  metric_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plan_id BIGINT NOT NULL REFERENCES communication_plan(planid),
  channel_id BIGINT NOT NULL REFERENCES channel(channelid),
  publication_id BIGINT REFERENCES publication(publicationid),
  metric_date DATE NOT NULL,
  reach BIGINT CHECK (reach >= 0),
  impressions BIGINT CHECK (impressions >= 0),
  video_views BIGINT CHECK (video_views >= 0),
  likes BIGINT CHECK (likes >= 0),
  comments BIGINT CHECK (comments >= 0),
  shares BIGINT CHECK (shares >= 0),
  source VARCHAR(10) NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','import','sample')),
  entered_by BIGINT REFERENCES user_account(userid) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pr_kpi ON pr_kpi_metric(plan_id, channel_id, metric_date, COALESCE(publication_id, 0));
-- Ảnh chụp báo cáo chiến dịch tại thời điểm lưu.
CREATE TABLE IF NOT EXISTS pr_report (
  report_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plan_id BIGINT NOT NULL REFERENCES communication_plan(planid) ON DELETE CASCADE,
  snapshot JSONB NOT NULL,
  created_by BIGINT REFERENCES user_account(userid) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
