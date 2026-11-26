# S344 Salon Management System (Mã dự án: S344-SALON)

Hệ thống Đặt lịch Salon & Spa – ứng dụng Web SPA chạy trực tiếp trên trình duyệt (HTML5 + Tailwind CSS CDN + Vanilla JavaScript ES6+). LocalStorage đóng vai trò cơ sở dữ liệu quan hệ, SessionStorage lưu phiên đăng nhập và phiên đặt lịch. Ứng dụng được xây dựng theo bản đặc tả **SRS & Product Backlog – Deliverable D1 v2.0**.

---

## 1. Cấu trúc thư mục

```
├── index.html          # SPA – 9 View: Đăng nhập, Đăng ký, Danh sách Salon, Chi tiết Salon,
│                       #        Cấu hình Đặt lịch & E-commerce, Chọn Ngày Giờ, Lịch hẹn của tôi,
│                       #        Đội ngũ Chuyên viên, Gửi Phản hồi (+ trang 404)
├── css/styles.css      # Giao diện Vàng kim – Trắng kem – Đen than, hiệu ứng chuyển cảnh
├── js/seed-data.js     # S344DB (đọc/ghi Storage an toàn, try-catch) + HITL-01 Master Data Seeding
├── js/auth.js          # HR-1, HR-2, SHA-256, quản lý Session, HITL-02 (Quên mật khẩu)
├── js/app.js           # Router SPA + nghiệp vụ HR-3 → HR-8, validation, giỏ hàng, cập nhật DOM
└── README.md
```

Thứ tự nạp script: `seed-data.js` → `auth.js` → `app.js` (khai báo sẵn trong `index.html`).

## 2. Cách chạy

| Cách | Thao tác |
|---|---|
| Mở trực tiếp | Nhấp đúp `index.html` (Chrome / Edge / Firefox). |
| Live Server (VS Code) | Chuột phải `index.html` → **Open with Live Server**. |
| Máy chủ tĩnh | `npx serve .` hoặc `python -m http.server 8080` rồi mở `http://localhost:8080` (khớp `.vscode/launch.json`). |

> Cần Internet để tải Tailwind CSS CDN, Google Fonts và ảnh Unsplash. Toàn bộ nghiệp vụ và dữ liệu vẫn hoạt động khi không có mạng; ảnh lỗi sẽ được thay bằng ảnh "Chưa có hình ảnh cập nhật".

Lần mở đầu tiên, hệ thống tự nạp dữ liệu gốc (HITL-01). Để quay về trạng thái ban đầu, nhấn **⟲ Khôi phục dữ liệu gốc (Reset Seed Data)** ở chân trang.

## 3. Tài khoản mẫu (Demo Accounts)

| User ID | Mật khẩu | Họ tên | SĐT | Lịch hẹn mẫu |
|---|---|---|---|---|
| `khachhang1` | `123456` | Nguyễn Thị Lan Anh | 0901234567 | `BK-2026-1001` (đã hoàn thành, đã đánh giá) · `BK-2026-1005` (**ngày mai 09:00 – Nguyễn Thảo Vy**, Hải Châu) |
| `khachhang2` | `123456` | Trần Quốc Bảo | 0912345678 | `BK-2026-1002`, `BK-2026-1003` (đã hoàn thành, đã đánh giá) · `BK-2026-1004` (2 ngày tới, chưa đánh giá) |

Màn hình đăng nhập có nút điền nhanh tài khoản mẫu. Năm trong mã Booking ID lấy theo năm hiện tại; ngày hẹn được tính tương đối theo ngày khởi chạy.

## 4. Dữ liệu gốc (HITL-01)

| Bảng (LocalStorage) | Nội dung |
|---|---|
| `s344_salons` | 3 chi nhánh tại TP. Đà Nẵng: Hải Châu, Sơn Trà, Ngũ Hành Sơn – giờ mở cửa 08:00–22:00, 3–4 cơ sở vật chất có ảnh |
| `s344_services` | 8 dịch vụ (30–90 phút, 150.000–850.000 ₫) phân bổ theo chi nhánh |
| `s344_specialists` | 6 chuyên viên – Tóc, Da, Spa, Tư vấn mỹ phẩm – có điểm sao ban đầu |
| `s344_products` | 6 sản phẩm E-commerce: Serum, Kem dưỡng, Tinh dầu, Dầu gội thảo dược, Mặt nạ, Xịt dưỡng tóc |
| `s344_users` | 2 tài khoản mẫu (mật khẩu đã băm SHA-256) |
| `s344_bookings` | 5 lịch hẹn mẫu |
| `s344_reviews` | 3 đánh giá mẫu (cờ `isVisible`, `moderationStatus` cho HITL-04) |
| `s344_team` | Đội dự án & điểm chạm HITL |
| SessionStorage | `s344_current_session`, `s344_booking_draft`, `s344_return_route` |

### Đội dự án & Điểm chạm vận hành HITL

| Thành viên | Vai trò | Điểm chạm |
|---|---|---|
| Đỗ Bùi Gia Huy | Project Manager & Business Rep | HITL-01 Quản trị dữ liệu gốc · HITL-04 Kiểm duyệt phản hồi |
| Phan Trường Giang | Project Sponsor & User Rep | HITL-02 Xác minh tài khoản · HITL-03 Lễ tân/đổi lịch/thanh toán tại quầy |
| Trần Ngọc Huy | Technical Lead / Dev / QA | Hỗ trợ kỹ thuật & CSDL, cấp lại quyền truy cập (HITL-02) |
| Huỳnh Minh Đức Mạnh | BA / UI-UX / DevOps | Đặc tả, thiết kế giao diện, vận hành |

**Kiểm duyệt phản hồi (HITL-04):** phản hồi mới được hiển thị ngay (`isVisible: true`, `moderationStatus: "published"`). Để ẩn một phản hồi, người kiểm duyệt đặt `isVisible` thành `false` cho bản ghi tương ứng trong `s344_reviews` (DevTools → Application → Local Storage). Phản hồi bị ẩn sẽ không còn xuất hiện ở trang Salon, không được tính vào điểm chuyên viên, và hiển thị nhãn "Đã ẩn bởi kiểm duyệt" với khách hàng đã gửi.

## 5. Bảng đối chiếu nghiệm thu (Acceptance Criteria Checklist)

| Mã | Tiêu chí | Cách kiểm thử | Kết quả |
|---|---|---|---|
| **HR-1** | AC 1.1 – Đăng ký hợp lệ | Nhập đủ thông tin mới → "Đăng ký tài khoản thành công", chuyển sang Đăng nhập (User ID điền sẵn) | ☑ |
| | AC 1.2 – Trùng lặp | Đăng ký với SĐT `0901234567` hoặc User ID `khachhang1` → "Tài khoản hoặc Số điện thoại này đã tồn tại trên hệ thống" | ☑ |
| | Kiểm tra định dạng | Họ tên, SĐT VN 10 số, Email, User ID 4–20 ký tự, mật khẩu ≥ 6, xác nhận khớp – báo lỗi từng trường | ☑ |
| **HR-2** | AC 2.1 – Đăng nhập đúng | `khachhang1/123456` → tạo `s344_current_session`, vào Danh sách Salon | ☑ |
| | AC 2.2 – Đăng nhập sai | Sai mật khẩu → ô mật khẩu bị xóa, giữ màn hình, "ID hoặc mật khẩu không đúng, vui lòng thử lại" | ☑ |
| | HITL-02 | "Quên mật khẩu?" → Modal hướng dẫn Hotline/Quầy lễ tân, Phan Trường Giang & Trần Ngọc Huy | ☑ |
| **HR-3** | AC 3.1 – 4 khu vực | Chi tiết Salon: Giới thiệu & Địa chỉ · Dịch vụ/Giá/Thời lượng · Cơ sở vật chất · Đánh giá | ☑ |
| | E1 | Chi nhánh Ngũ Hành Sơn chưa có đánh giá → "Chưa có đánh giá cập nhật"; ảnh thiếu/lỗi → "Chưa có hình ảnh cập nhật" | ☑ |
| | AC 3.2 | "Đặt lịch tại Salon này" → lưu mã Salon vào phiên đặt lịch, chuyển sang HR-4 | ☑ |
| **HR-4** | AC 4.1 – Đa dịch vụ + chuyên viên | Tích nhiều dịch vụ, chọn chuyên viên chi nhánh; tổng thời lượng & tạm tính cập nhật tức thì | ☑ |
| | E-commerce | Thêm/bớt số lượng sản phẩm (0–10), cộng vào tạm tính (nhận & thanh toán tại quầy) | ☑ |
| | AC 4.2 – E1 (Ví dụ 1) | Chi nhánh Hải Châu → chỉ chọn "Serum Dưỡng Da" → "Tiếp tục chọn giờ" → thông báo đỏ "Vui lòng chọn ít nhất 01 dịch vụ làm đẹp trước khi tiếp tục" | ☑ |
| **HR-5** | E1 – Quá khứ / ngoài giờ | Ngày quá khứ, khung giờ đã qua, giờ trước 08:00 hoặc kết thúc sau 22:00 bị chặn | ☑ |
| | E2 – Trùng lịch (Ví dụ 2) | Đăng nhập `khachhang2` → Hải Châu → chọn dịch vụ + **Nguyễn Thảo Vy** → ngày mai → khung 09:00 hiển thị "Kín lịch", nhấn vào → "Chuyên viên đã kín lịch vào khung giờ này, vui lòng chọn khung giờ khác hoặc đổi chuyên viên" | ☑ |
| | AC 5.1 | "Xác nhận Đặt lịch" → sinh mã `BK-2026-XXXX`, lưu `s344_bookings`, thông báo thành công, chuyển tới "Lịch hẹn của tôi" | ☑ |
| **HR-6** | AC 6.1 | Chỉ hiển thị lịch hẹn của `userId` đang đăng nhập, mới nhất trước; đủ Booking ID, Salon, dịch vụ, chuyên viên, sản phẩm, tổng tiền, ngày giờ, trạng thái | ☑ |
| | HITL-03 | Hộp hướng dẫn đổi/hủy lịch & thanh toán tại quầy – Đại diện Salon Phan Trường Giang | ☑ |
| | E1 | Tài khoản mới → "Bạn chưa có lịch hẹn nào" + nút "Đặt lịch ngay" | ☑ |
| **HR-7** | AC 7.1 | Trang Chuyên viên: họ tên, ảnh, chuyên môn, chi nhánh, điểm trung bình | ☑ |
| | Bộ lọc & E1 | Lọc kết hợp Chi nhánh + Lĩnh vực; không khớp → "Không tìm thấy chuyên viên phù hợp với bộ lọc" | ☑ |
| **HR-8** | E1 | Gửi khi thiếu số sao hoặc nội dung → bị chặn kèm thông báo | ☑ |
| | AC 8.1 | Lưu `s344_reviews` (cờ HITL-04), "Cảm ơn bạn đã gửi phản hồi", đánh giá xuất hiện ngay ở Chi tiết Salon và điểm chuyên viên được cập nhật | ☑ |
| **NFR-1** | Hiệu năng | Toàn bộ truy vấn đồng bộ trên LocalStorage, chuyển màn hình tức thì (cảnh báo console nếu > 1 giây) | ☑ |
| **NFR-2** | Bảo mật | Mật khẩu băm SHA-256 + salt theo User ID; kiểm tra phiên (hạn 8 giờ, tài khoản tồn tại) trước các màn hình Đặt lịch / Lịch hẹn / Phản hồi; lọc lịch hẹn theo `userId`; escape HTML chống XSS | ☑ |
| **NFR-3** | Sẵn sàng | Mọi thao tác Storage bọc `try-catch`, JSON hỏng tự phục hồi từ seed, bộ nhớ tạm khi Storage bị chặn, bắt lỗi toàn cục – không trắng trang | ☑ |

## 6. Kịch bản kiểm thử nhanh

1. **NFR-2:** đăng nhập `khachhang1` → *Lịch hẹn của tôi* hiển thị 2 lịch (`…1005`, `…1001`); đăng xuất, đăng nhập `khachhang2` → chỉ thấy 3 lịch của mình.
2. **HR-5 E2:** với `khachhang2`, đặt lịch Chi nhánh Hải Châu + Nguyễn Thảo Vy vào ngày mai: các khung giờ chồng lấn 09:00–10:15 bị khóa "Kín lịch".
3. **HR-8 → HR-3/HR-7:** với `khachhang2`, gửi phản hồi 5 sao cho `…1004` → trang Chi nhánh Sơn Trà có thêm đánh giá, điểm của Phạm Quốc Anh tăng.
4. **Bảo vệ route:** khi chưa đăng nhập, truy cập `#my-bookings` → chuyển về Đăng nhập; đăng nhập xong tự quay lại trang đã yêu cầu.

## 7. Ghi chú kỹ thuật

- **Định tuyến:** hash router (`#salons`, `#salon/{id}`, `#start-booking/{salonId}[/{specialistId}]`, `#booking-config`, `#booking-time`, `#my-bookings`, `#specialists`, `#feedback[/{bookingId}]`).
- **Băm mật khẩu:** SHA-256 viết bằng JavaScript thuần (đồng bộ, chạy được cả với `file://`), đầu vào = `pepper::userId::password`.
- **Kiểm tra trùng lịch:** hai lịch hẹn trùng khi khoảng `[giờ bắt đầu, giờ bắt đầu + tổng thời lượng)` giao nhau với cùng chuyên viên trong cùng ngày.
- **Khung giờ:** mỗi 30 phút từ 08:00; khung cuối cùng phải kết thúc trước hoặc đúng 22:00; đặt trước tối đa 60 ngày. Có thể nhập giờ tùy ý (bước 5 phút) – hệ thống vẫn áp dụng đầy đủ ràng buộc.
- Đây là bản Frontend mô phỏng; nền tảng chính thức trong SRS là ASP.NET/C#. Cấu trúc dữ liệu đã được thiết kế tương thích để chuyển đổi sang CSDL quan hệ.

