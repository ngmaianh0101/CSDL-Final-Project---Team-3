# FTU Smart Communication Hub

Hệ thống thông tin quản lý cho Phòng Truyền thông và Quan hệ đối ngoại – FTU.
Công nghệ: Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL, Recharts, Zod, React Hook Form.

## Cách nhanh: bấm đúp một file

- **Windows:** giải nén vào `C:\ftu`, bấm đúp `CHAY-WINDOWS.bat`.
- **Mac:** giải nén, bấm đúp `CHAY-MAC.command`.

Không cần cài PostgreSQL hay sửa `.env`. Lần đầu cần có mạng. Dữ liệu nằm trong thư mục `.data`.

## 1. Cài thủ công (chỉ khi muốn dùng PostgreSQL riêng)

Cần cài trước:
- **Node.js 22** (tải bản LTS tại nodejs.org)
- **PostgreSQL 16** (postgresql.org), hoặc Docker Desktop

Mở Terminal (Windows: PowerShell) **trong thư mục dự án** rồi làm lần lượt:

1. Nếu dùng Docker: `docker compose up -d`. Nếu cài PostgreSQL trực tiếp thì bỏ qua.
2. Tạo file cấu hình: chép `.env.example` thành `.env`.
3. Mở `.env`, sửa:
   - `DATABASE_URL`: thay chữ `postgres` thứ hai bằng mật khẩu PostgreSQL bạn đặt khi cài.
   - `SESSION_SECRET`: gõ một chuỗi ngẫu nhiên dài từ 16 ký tự.
4. Cài thư viện: `npm install`
5. Tạo database và bảng: `npm run db:setup`
6. Nạp dữ liệu mẫu (chỉ khi database còn trống): `npm run db:seed`
7. Chạy: `npm run build` rồi `npm start`
8. Mở trình duyệt: http://localhost:3000

> Nếu nhóm đã có database chứa dữ liệu thật, **sao lưu trước**. `db:setup` không tạo lại 31 bảng đã có,
> nhưng sẽ thêm 6 vai trò và 7 bảng bổ sung `pr_*`.

## Đưa lên mạng (Vercel + database Neon miễn phí)

1. Vercel → Add New → Project → chọn repo này.
2. Tab **Storage** → tạo database **Neon** và nối vào project (tự thêm `DATABASE_URL`).
3. Settings → Environment Variables: `SESSION_SECRET` (chuỗi ngẫu nhiên ≥ 16 ký tự),
   `DEMO_PASSWORD` (mật khẩu quản trị, giữ kín), `VIEWER_PASSWORD` (gửi cho người chấm), `DB_SCHEMA=pr`.
4. Deploy. Lần build đầu tự tạo bảng và nạp dữ liệu mẫu.

GitHub Pages không chạy được dự án này vì chỉ phục vụ trang tĩnh.

## 2. Tài khoản demo

Mật khẩu chung: giá trị `DEMO_PASSWORD` trong `.env` (mặc định `Ftu@2026`).

| Tài khoản | Vai trò | Quyền |
|---|---|---|
| admin | Admin | Toàn bộ, gồm quản trị người dùng |
| quanly | Manager | Mọi nghiệp vụ, được phê duyệt |
| truyenthong | Communication Staff | Truyền thông |
| baochi | Press Staff | Báo chí, cộng đồng |
| doitac | Partnership Staff | Đối tác, hợp tác |
| viewer | Viewer | Chỉ xem |

Dùng thật: không chạy `db:seed`, tạo Admin bằng
`npm run create-admin -- "Họ tên" tendangnhap matkhau`

## 3. Bật trợ lý AI (tùy chọn)

Chưa có khóa thì website vẫn chạy, trang AI báo "Chưa cấu hình dịch vụ AI".

1. Lấy API key từ nhà cung cấp (Anthropic: console.anthropic.com). API key **tính phí riêng**, không đi kèm gói Claude.ai.
2. Trong `.env`: `AI_API_KEY=...` (không gửi file này cho người khác, không đưa lên GitHub).
3. Khởi động lại website.

Dịch vụ tương thích OpenAI: đặt `AI_PROVIDER=openai`, `AI_MODEL`, `AI_BASE_URL`.

## 4. Cách thử nhanh

| Việc | Cách làm |
|---|---|
| CRUD | Vào "Sự kiện" → Thêm, Sửa, Xóa |
| Phê duyệt | "Phiên bản nội dung" → mở một bản → Gửi duyệt → đăng nhập `quanly` → Duyệt |
| Lịch | Smart Content Calendar → kéo một lượt đăng sang ngày khác |
| Nhắc việc | Biểu tượng chuông trên đầu trang |
| Phân tích | Campaign Analytics → chọn chiến dịch, nhập KPI, lưu báo cáo |
| Xuất file | Nút CSV (mở được bằng Excel); "In / lưu PDF" |

Kiểm thử tự động (**chỉ chạy trên database demo vừa seed**, vì test có thêm/sửa dữ liệu):
mở website ở một cửa sổ, chạy `npm test` ở cửa sổ khác.

## 5. Cấu trúc thư mục

```
db/            001 (31 bảng gốc), 010 (vai trò), 101 (bảng bổ sung + bản gỡ), dữ liệu mẫu
scripts/       tạo database, nạp dữ liệu, tạo admin, kiểm thử
src/app/(app)/ các trang (dashboard, nghiệp vụ, câu hỏi, AI, lịch, thông báo, phân tích, quản trị)
src/app/api/   API
src/components/ giao diện dùng chung (viết tay theo phong cách shadcn/ui, không cài thư viện shadcn)
src/lib/       kết nối DB, đăng nhập, phân quyền, quy tắc nghiệp vụ, SQL câu hỏi, AI
src/modules/   khai báo từng nghiệp vụ (bảng, cột, biểu mẫu)
docs/          phân tích, database, API
```

## 6. Lỗi thường gặp

- `ECONNREFUSED ... 5432`: PostgreSQL chưa chạy.
- `password authentication failed`: sai mật khẩu trong `DATABASE_URL`.
- Cổng 3000 bận: `npm start -- -p 3001`.
