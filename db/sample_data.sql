-- DỮ LIỆU MẪU (HƯ CẤU) chỉ dùng để kiểm thử và demo. Không phải dữ liệu thật của FTU.
-- Chỉ nạp vào database đang trống. Tên chính đều có đuôi "(mẫu)".
INSERT INTO unit (unitname, unittype, email) VALUES
 ('Phòng Truyền thông và Quan hệ đối ngoại','Phòng chức năng','truyenthong@example.com'),
 ('Khoa Đào tạo quốc tế (mẫu)','Khoa','dtqt@example.com'),
 ('Trường Kinh doanh (mẫu)','Trường','kinhdoanh@example.com'),
 ('Trung tâm Hỗ trợ Sinh viên (mẫu)','Trung tâm','fssc@example.com');

INSERT INTO employee (fullname, email, phone, position, unitid) VALUES
 ('Nguyễn Minh Anh (mẫu)','anh@example.com','0900000001','Trưởng phòng',1),
 ('Trần Quốc Bảo (mẫu)','bao@example.com','0900000002','Chuyên viên truyền thông',1),
 ('Lê Thu Cúc (mẫu)','cuc@example.com','0900000003','Chuyên viên báo chí',1),
 ('Phạm Đức Duy (mẫu)','duy@example.com','0900000004','Chuyên viên đối ngoại',1),
 ('Hoàng Lan Hương (mẫu)','huong@example.com','0900000005','Cộng tác viên',1),
 ('Vũ Gia Khánh (mẫu)','khanh@example.com','0900000006','Giảng viên',3);

INSERT INTO event (eventname, startdate, enddate, location, organizerunitid, description) VALUES
 ('Ngày hội Việc làm FTU 2026 (mẫu)','2026-12-12','2026-12-13','Sân trường cơ sở Hà Nội',4,'Kết nối sinh viên với nhà tuyển dụng'),
 ('Hội thảo Kinh tế số (mẫu)','2026-12-29','2026-12-29','Hội trường A',3,NULL),
 ('Chào đón tân sinh viên quốc tế (mẫu)','2027-01-15','2027-01-15','Phòng D201',2,NULL),
 ('Lễ kỷ niệm ngày Nhà giáo (mẫu)','2026-11-20','2026-11-20','Hội trường lớn',1,NULL),
 ('Tư vấn tuyển sinh 2027 (mẫu)','2027-02-20','2027-03-05','Trực tuyến',1,NULL);

INSERT INTO communication_plan (eventid, planname, createddate, startdate, enddate, status, budget) VALUES
 (1,'Truyền thông Ngày hội Việc làm (mẫu)','2026-11-01','2026-11-20','2026-12-15','Completed',35000000),
 (2,'Kế hoạch đưa tin Hội thảo Kinh tế số (mẫu)','2026-12-01','2026-12-15','2027-01-05','In Progress',18000000),
 (3,'Truyền thông đón tân sinh viên quốc tế (mẫu)','2026-12-10','2027-01-05','2027-01-20','Pending',8000000),
 (4,'Truyền thông ngày Nhà giáo (mẫu)','2026-10-20','2026-11-05','2026-11-22','Completed',12000000),
 (5,'Chiến dịch tuyển sinh 2027 (mẫu)','2026-12-18','2026-12-28','2027-03-10','Approved',120000000),
 (2,'Phương án livestream đã hủy (mẫu)','2026-12-02','2026-12-20','2026-12-29','Cancelled',5000000);

INSERT INTO plan_assignment (planid, employeeid, assignmentrole, assigneddate) VALUES
 (1,2,'Phụ trách chính','2026-11-02'),(1,5,'Hỗ trợ','2026-11-02'),
 (2,2,'Phụ trách chính','2026-12-02'),(2,3,'Liên hệ báo chí','2026-12-02'),
 (3,5,'Phụ trách chính','2026-12-11'),(4,2,'Phụ trách chính','2026-10-21'),
 (5,1,'Chỉ đạo','2026-12-18'),(5,2,'Phụ trách chính','2026-12-18');

INSERT INTO content_type (typename, description) VALUES
 ('Bài viết','Bài đăng website, mạng xã hội'),('Thông cáo báo chí','Gửi cơ quan báo chí'),
 ('Video','Video sự kiện'),('Ấn phẩm thiết kế','Poster, banner');

INSERT INTO content (eventid, contenttypeid, title, deadline, createdby, assignedto) VALUES
 (1,1,'Tổng kết Ngày hội Việc làm (mẫu)','2026-12-16',2,2),
 (2,2,'Thông cáo Hội thảo Kinh tế số (mẫu)','2026-12-27',2,3),
 (2,1,'Bài giới thiệu diễn giả hội thảo (mẫu)','2026-12-24',2,5),
 (3,3,'Video chào tân sinh viên quốc tế (mẫu)','2027-01-10',5,5),
 (4,1,'Bài tri ân ngày Nhà giáo (mẫu)','2026-11-19',2,2),
 (5,4,'Poster tuyển sinh 2027 (mẫu)','2026-12-30',2,5),
 (5,1,'Giới thiệu chương trình đào tạo 2027 (mẫu)','2027-01-08',2,2),
 (1,3,'Video phỏng vấn nhà tuyển dụng (mẫu)','2026-12-18',2,5),
 (5,1,'Hỏi đáp tuyển sinh (mẫu)','2027-01-15',2,5),
 (NULL,1,'Bản tin nội bộ tháng 1 (mẫu)','2027-01-03',1,2);

-- Trigger trg_current_version tự tắt phiên bản cũ, nên chèn theo đúng thứ tự phiên bản.
INSERT INTO content_version (contentid, versionnumber, contenttext, createddate, productionstatus) VALUES
 (1,1,'Bản nháp tổng kết','2026-12-13 09:00','Completed'),
 (1,2,'Bản hoàn chỉnh tổng kết Ngày hội Việc làm','2026-12-14 15:00','Completed');
INSERT INTO content_version (contentid, versionnumber, contenttext, createddate, productionstatus) VALUES
 (2,1,'Dự thảo thông cáo','2026-12-20 10:00','Pending Editing'),
 (3,1,'Thông tin diễn giả còn thiếu ảnh','2026-12-22 14:30','Pending Completion'),
 (4,1,'Kịch bản video','2026-12-23 08:00','Draft'),
 (5,1,'Bài tri ân','2026-11-18 16:00','Completed'),
 (6,1,'Poster bản 1','2026-12-19 11:00','Completed');
INSERT INTO content_version (contentid, versionnumber, contenttext, createddate, productionstatus) VALUES
 (6,2,'Poster chỉnh màu theo nhận diện','2026-12-24 09:00','Pending Editing');
INSERT INTO content_version (contentid, versionnumber, contenttext, createddate, productionstatus) VALUES
 (7,1,'Nội dung giới thiệu chương trình','2026-12-21 17:00','Completed'),
 (8,1,'Video đã hủy','2026-12-12 10:00','Cancelled'),
 (10,1,'Bản tin nội bộ','2026-12-25 10:00','Completed');

INSERT INTO approval (versionid, approverid, approvalstatus, approvaldate, comments) VALUES
 (2,1,'Approved','2026-12-15 09:00','Đồng ý đăng'),
 (6,1,'Approved','2026-11-19 08:00',NULL),
 (7,1,'Approved','2026-12-20 09:00','Duyệt bản 1 (đã có bản 2 thay thế)'),
 (9,1,'Pending',NULL,NULL),
 (9,1,'Approved','2026-12-23 10:00',NULL),
 (11,1,'Approved','2026-12-25 11:00',NULL),
 (11,1,'Revoked','2026-12-26 08:00','Cần cập nhật số liệu');

INSERT INTO channel (channelname, channeltype, url) VALUES
 ('Website trường','Website','https://example.com/web'),
 ('Fanpage','Mạng xã hội','https://example.com/fanpage'),
 ('YouTube','Video','https://example.com/youtube');

INSERT INTO publication (versionid, channelid, scheduleddate, publisheddate, publicationstatus, publishedurl) VALUES
 (2,1,'2026-12-15 10:00','2026-12-15 10:05','Published','https://example.com/web/tong-ket'),
 (2,2,'2026-12-28 09:00',NULL,'Scheduled',NULL),
 (6,1,'2026-11-20 07:00','2026-11-20 07:00','Published','https://example.com/web/tri-an'),
 (9,1,'2026-12-24 09:00',NULL,'Failed',NULL);

INSERT INTO asset (contentid, assetname, assettype, fileurl, uploadedby) VALUES
 (1,'Ảnh toàn cảnh ngày hội (mẫu)','Hình ảnh','https://example.com/files/toan-canh.jpg',5),
 (6,'File thiết kế poster (mẫu)','Thiết kế','https://example.com/files/poster.ai',5);

INSERT INTO press_organization (pressname, presstype, address, email, phone) VALUES
 ('Báo Giáo dục Mẫu','Báo điện tử','Hà Nội','toasoan.gd@example.com','0240000001'),
 ('Đài Truyền hình Mẫu','Truyền hình','Hà Nội','tv@example.com','0240000002'),
 ('Tạp chí Kinh tế Mẫu','Tạp chí','Hà Nội','tapchi@example.com','0240000003'),
 ('Báo Tuổi trẻ Mẫu (chỉ có trong danh bạ)','Báo in','TP. Hồ Chí Minh','tt@example.com','0280000004');

INSERT INTO press_contact (pressid, fullname, position, email, phone) VALUES
 (1,'Đỗ Hải Yến (mẫu)','Phóng viên','yen@example.com','0911000001'),
 (1,'Bùi Tiến Đạt (mẫu)','Biên tập viên','dat@example.com','0911000002'),
 (2,'Ngô Thanh Mai (mẫu)','Phóng viên','mai@example.com','0911000003'),
 (4,'Phan Văn Sơn (mẫu)','Phóng viên','son@example.com','0911000004');

INSERT INTO press_interaction (pressid, presscontactid, employeeid, interactiondate, interactiontype, topic, result) VALUES
 (1,1,3,'2026-11-18 09:00','Gửi thông cáo','Hoạt động ngày Nhà giáo','Đã đăng tin'),
 (1,2,3,'2026-12-12 14:00','Mời dự sự kiện','Ngày hội Việc làm','Cử phóng viên tham dự'),
 (2,3,3,'2026-12-10 10:00','Phỏng vấn','Xu hướng việc làm của sinh viên','Phát sóng ngày 13/12'),
 (3,NULL,3,'2026-10-05 15:00','Trao đổi qua email','Đặt bài chuyên đề','Chờ phản hồi');

INSERT INTO press_request (pressid, receiveddate, requesttype, requestcontent, responsibleemployeeid, responsedecision, responsedate) VALUES
 (1,'2026-12-24 09:00','Phỏng vấn','Xin phỏng vấn lãnh đạo về tuyển sinh 2027',3,NULL,NULL),
 (2,'2026-12-18 11:00','Cung cấp thông tin','Số liệu việc làm sau tốt nghiệp',3,'Đồng ý cung cấp',NULL),
 (3,'2026-12-01 08:30','Cung cấp thông tin','Danh sách diễn giả hội thảo',3,'Đã gửi qua email','2026-12-02 10:00');

INSERT INTO community_program (programname, startdate, enddate, budget, status, description) VALUES
 ('Tư vấn hướng nghiệp tại địa phương (mẫu)','2026-12-05','2027-01-30',20000000,'In Progress',NULL),
 ('Tình nguyện Mùa đông ấm (mẫu)','2026-12-20','2026-12-22',15000000,'Completed',NULL);
INSERT INTO program_unit (programid, unitid, cooperationrole) VALUES (1,1,'Chủ trì'),(1,4,'Phối hợp'),(2,4,'Chủ trì'),(2,1,'Truyền thông');

INSERT INTO shared_resource (resourcename, resourcetype, fileurl, ownerunitid) VALUES
 ('Bộ nhận diện dùng chung 3 cơ sở (mẫu)','Bộ nhận diện','https://example.com/files/brand.zip',1),
 ('Mẫu slide chính thức (mẫu)','Mẫu thiết kế','https://example.com/files/slide.pptx',1);
INSERT INTO school_policy (policyname, description, effectivedate, status, resourceid) VALUES
 ('Quy định sử dụng logo (mẫu)','Cách dùng logo trên ấn phẩm','2026-09-01','Active',1),
 ('Quy tắc phát ngôn với báo chí (mẫu)','Đầu mối phát ngôn','2026-06-01','Active',NULL);

INSERT INTO partner (partnername, partnertype, industry, address, email, phone, relationshipstatus) VALUES
 ('Công ty Công nghệ Sao Việt (mẫu)','Doanh nghiệp','Công nghệ','Hà Nội','contact@saoviet.example.com','0241111111','Active'),
 ('Ngân hàng Phương Nam Xanh (mẫu)','Doanh nghiệp','Tài chính - Ngân hàng','Hà Nội','hr@pnx.example.com','0242222222','Active'),
 ('Hiệp hội Logistics Mẫu','Hiệp hội','Logistics','TP. Hồ Chí Minh','office@logi.example.com','0283333333','Potential'),
 ('Quỹ Khuyến học Ánh Dương (mẫu)','Tổ chức phi lợi nhuận','Giáo dục','Đà Nẵng','quy@anhduong.example.com','0236444444','Potential');

INSERT INTO partner_contact (partnerid, fullname, position, email, phone) VALUES
 (1,'Lý Hoài Nam (mẫu)','Giám đốc nhân sự','nam@saoviet.example.com','0922000001'),
 (1,'Đặng Mỹ Linh (mẫu)','Chuyên viên','linh@saoviet.example.com','0922000002'),
 (2,'Cao Văn Phúc (mẫu)','Trưởng phòng đào tạo','phuc@pnx.example.com','0922000003'),
 (3,'Tạ Ngọc Hà (mẫu)','Chánh văn phòng','ha@logi.example.com','0922000004');

INSERT INTO cooperation_proposal (partnerid, receiveddate, proposalcontent, cooperationscope, status, decision, responsibleemployeeid) VALUES
 (3,'2026-12-15','Đề xuất tổ chức cuộc thi Logistics','Cuộc thi học thuật','Reviewing',NULL,4),
 (1,'2026-08-10','Chương trình thực tập sinh','Thực tập, tuyển dụng','Accepted','Lãnh đạo đồng ý triển khai',4);

INSERT INTO cooperation_program (programname, startdate, enddate, responsibleunitid, status, result) VALUES
 ('Thực tập sinh công nghệ 2026-2027 (mẫu)','2026-09-01','2027-08-31',3,'In Progress',NULL),
 ('Học bổng tài năng tài chính (mẫu)','2026-01-15','2026-11-30',1,'Completed','Trao 20 suất học bổng'),
 ('Chuỗi talkshow nghề nghiệp (mẫu)','2027-01-10','2027-06-30',4,'Planned',NULL);
INSERT INTO partner_program (partnerid, cooperationid, participationrole) VALUES
 (1,1,'Đối tác chính'),(2,2,'Nhà tài trợ'),(1,3,'Đồng tổ chức'),(2,3,'Đồng tổ chức');

INSERT INTO agreement (partnerid, cooperationid, agreementname, agreementtype, signingdate, expirydate, status) VALUES
 (1,1,'MOU hợp tác FTU - Sao Việt (mẫu)','MOU','2026-08-20','2029-08-20','Signed'),
 (1,3,'Phụ lục talkshow nghề nghiệp (mẫu)','Phụ lục','2026-12-01','2027-06-30','Signed'),
 (2,2,'Thỏa thuận học bổng 2026 (mẫu)','Thỏa thuận tài trợ','2026-01-10','2026-12-10','Expired');

INSERT INTO sponsorship (partnerid, cooperationid, sponsorshiptype, value, description, receiveddate, handoverdate, status) VALUES
 (2,2,'Cash',200000000,'Học bổng','2026-02-01','2026-03-15','Handed Over'),
 (1,1,'In-kind',45000000,'15 máy tính cho phòng lab','2026-10-05',NULL,'Received');

INSERT INTO internal_request (senderunitid, receiverunitid, responsibleemployeeid, requesttitle, requestcontent, receiveddate, status, responsecontent, completeddate) VALUES
 (3,1,2,'Đề nghị đưa tin hội thảo (mẫu)','Nhờ Phòng hỗ trợ truyền thông hội thảo ngày 29/12','2026-12-18 09:00','Processing',NULL,NULL),
 (2,1,NULL,'Xin ảnh bộ nhận diện (mẫu)','Cần bộ logo mới nhất','2026-12-23 14:00','Open',NULL,NULL),
 (4,1,5,'Chia sẻ tư liệu Ngày hội Việc làm (mẫu)','Cần ảnh để làm báo cáo','2026-12-14 08:00','Closed','Đã gửi thư mục ảnh','2026-12-16 17:00');
