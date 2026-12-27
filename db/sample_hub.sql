-- DỮ LIỆU MẪU cho phần Smart Hub. KPI mang source='sample' và được gắn nhãn "mẫu" trên giao diện.
INSERT INTO pr_campaign_meta (plan_id, objective, priority) VALUES
 (1,'Tăng số sinh viên tham gia ngày hội và lan tỏa hình ảnh gắn kết doanh nghiệp','High'),
 (2,'Đưa thông tin hội thảo tới giảng viên, sinh viên và báo chí','High'),
 (5,'Tăng nhận diện thương hiệu và thu hút học sinh THPT','High')
ON CONFLICT DO NOTHING;
INSERT INTO pr_kpi_metric (plan_id, channel_id, metric_date, reach, impressions, video_views, likes, comments, shares, source) VALUES
 (1,1,'2026-12-12',4200,6100,NULL,120,14,30,'sample'),
 (1,2,'2026-12-12',15800,24300,3100,940,120,210,'sample'),
 (1,2,'2026-12-14',11200,17000,1800,610,75,98,'sample'),
 (1,3,'2026-12-14',2600,3900,2100,140,22,31,'sample'),
 (4,1,'2026-11-20',3100,4300,NULL,95,9,18,'sample'),
 (4,2,'2026-11-20',9800,13900,NULL,720,66,84,'sample')
ON CONFLICT DO NOTHING;
