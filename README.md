# Thư viện Học Liệu Số (THPT Kết nối tri thức & Slide Đại học)

Website bán và phân phối học liệu số thiết kế hiện đại, tối giản, dễ cập nhật nội dung và tích hợp sẵn thanh toán **PayOS (VietQR tự động)**.

## Điểm nổi bật
- **Giao diện Editorial Storefront tối giản, lấy hình ảnh làm trung tâm** (được chuẩn hóa thành skill `editorial-storefront-design` trong `.agents/skills/editorial-storefront-design/SKILL.md` và cấu hình toàn cục): loại bỏ chữ giải thích rườm rà, tập trung tối đa vào không gian trưng bày Slide 16:9 sắc nét.
- **Phân khu THPT (Chuyên sâu bộ sách Kết nối tri thức - KNTT)**: Phân cấp đầy đủ `Lớp (10, 11, 12) → Môn học → Chương → Bài học → Học liệu`, hỗ trợ cả chế độ **Lưới** và **Cây bài học**.
- **Phân khu Đại học**: Không chia môn — bấm vào **Slide Đại học** là hiển thị trực tiếp lưới trưng bày các bộ Slide (16:9), hỗ trợ xem nhanh từng slide ngay trên thẻ.
- **Trình xem trước tương tác (Interactive Deck Preview)**: Lật từng slide bằng nút hoặc phím mũi tên `←` / `→`, phóng to toàn màn hình, tự động phủ watermark bảo vệ.
- **Thanh toán PayOS VietQR đơn giản nhất**:
  - Hỗ trợ **PayOS Live** (chỉ cần điền 3 khóa vào `.env.local`).
  - Có sẵn **Chế độ Demo VietQR** khi chưa điền khóa để kiểm thử trọn quy trình đặt hàng → xác nhận thanh toán → mở khóa tại **Thư viện của tôi** → tải tệp gốc.
- **Khu Quản trị (`/admin`) đa dụng & dễ cập nhật**: Thêm/sửa/xóa học liệu THPT (KNTT) và Slide Đại học trực tiếp, tải lên ảnh bìa & tệp gốc bảo mật (`.pptx`, `.docx`, `.zip`), mở rộng cây bài học KNTT và theo dõi đơn hàng.

## Kiến trúc tách riêng 2 ứng dụng độc lập
1. **Web chính (Khách hàng)** — thư mục gốc, chạy tại `http://localhost:3000`:
   - Cho phép xem tự do toàn bộ Trang chủ, THPT (KNTT), Slide Đại học & Lật xem trước Slide.
   - Chỉ yêu cầu đăng nhập (Google / Email) khi bấm **Tải về** hoặc **Mua / Thanh toán**.
   - Không chứa bất kỳ trang hoặc đường dẫn `/admin` nào.
2. **Admin Portal độc lập** — thư mục `admin-portal/`, chạy riêng tại `http://localhost:3001`:
   - Giao diện quản trị toàn màn hình riêng biệt (8 phân hệ), đồng bộ trực tiếp dữ liệu (`data/library-db.json`) và tệp tải lên (`storage/private`, `public/uploads/previews`) với Web chính.

## Chạy cả 2 hệ thống trên máy cá nhân

```bash
# Terminal 1: Web chính (http://localhost:3000)
npm install
npm run dev

# Terminal 2: Admin Portal độc lập (http://localhost:3001)
npm --prefix admin-portal install
npm run dev:admin
```

Tài khoản Admin mặc định tại `http://localhost:3001`: `admin@hoclieuso.vn` / `admin123` (hoặc nút Đăng nhập Google Admin).

## Kết nối Google OAuth & PayOS Live trong 1 phút
1. **Google OAuth 2.0 (Đăng nhập bằng Gmail)**:
   - Tạo OAuth Client ID tại [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
   - Thêm Authorized redirect URI: `http://localhost:3000/api/auth/google/callback` (hoặc tên miền thật).
2. **PayOS VietQR Tự động**:
   - Đăng ký tài khoản tại [my.payos.vn](https://my.payos.vn) và tạo Kênh thanh toán.
3. Sao chép `.env.example` thành `.env.local` và điền các khóa:
   ```env
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ADMIN_EMAILS=admin@hoclieuso.vn,email_quan_tri_cua_ban@gmail.com
   AUTH_SECRET=chuoi_bi_mat_ngau_nhien

   PAYOS_CLIENT_ID=your_client_id
   PAYOS_API_KEY=your_api_key
   PAYOS_CHECKSUM_KEY=your_checksum_key
   NEXT_PUBLIC_APP_URL=https://ten-mien-cua-ban.vn
   ADMIN_PASSCODE=mat_khau_rieng_cua_ban
   ```
4. (Khi deploy lên mạng) Dán Webhook URL `https://ten-mien-cua-ban.vn/api/payos/webhook` vào trang quản trị PayOS.
