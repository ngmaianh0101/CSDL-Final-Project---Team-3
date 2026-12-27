-- Dữ liệu danh mục bắt buộc: 6 vai trò (chỉ thêm dòng, không đổi cấu trúc).
INSERT INTO role (rolename, description) VALUES
 ('Admin','Quản trị toàn bộ hệ thống'),
 ('Manager','Quản lý, theo dõi hoạt động chung và phê duyệt nội dung'),
 ('Communication Staff','Quản lý nghiệp vụ truyền thông'),
 ('Press Staff','Quản lý nghiệp vụ báo chí và cộng đồng'),
 ('Partnership Staff','Quản lý đối tác và hợp tác'),
 ('Viewer','Chỉ xem dữ liệu')
ON CONFLICT (rolename) DO NOTHING;
