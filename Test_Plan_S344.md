# KẾ HOẠCH KIỂM THỬ (TEST PLAN) – S344 SALON MANAGEMENT SYSTEM

| Hạng mục | Nội dung Chi tiết |
|---|---|
| **Tên dự án / Mã dự án** | Salon Management System (`S344-SALON`) |
| **Sản phẩm bàn giao** | Deliverable D4 – Test Plan, Test Cases & Test Automation Suite |
| **Tài liệu căn cứ** | Đặc tả SRS & Product Backlog (Deliverable D1 – Phiên bản v2.0, Baseline M2) |
| **Nền tảng mục tiêu** | ASP.NET, C#, Visual Studio 2010+ / .NET trên Windows 7+ (CPU ≥ i3, RAM ≥ 4GB, Storage ≥ 100GB) |
| **Hiện trạng Workspace (`d:\1`)** | Đã có bản ứng dụng Web Frontend SPA mô phỏng (`index.html`, `css/styles.css`, `js/*.js`); **chưa có** mã nguồn ASP.NET & C# (`.sln`/`.csproj`) và **chưa cài đặt** .NET SDK / khung test tự động |
| **Người lập** | Trần Ngọc Huy – Technical Lead / Developer & QA/Tester |
| **Người phê duyệt UAT** | Phan Trường Giang – Project Sponsor & User Representative |

---

## 1. Mục tiêu Kiểm thử (Test Objectives)

Kế hoạch kiểm thử này hướng tới xác nhận hệ thống **S344-SALON** đáp ứng đầy đủ 3 mục tiêu cốt lõi và 5 tiêu chí nghiệm thu tổng thể trong SRS (D1):

1. **Xác minh năng lực đặt lịch trực tuyến (Mục tiêu O-1, AC-01 → AC-03):** Khách hàng có thể đăng ký, đăng nhập, xem chi tiết salon, chọn nhiều dịch vụ + chuyên viên + sản phẩm E-commerce tùy chọn, đặt lịch theo ngày giờ hợp lệ và xem lại danh sách lịch hẹn cá nhân.
2. **Đảm bảo độ hoàn thiện 100% phân hệ Người dùng (Mục tiêu O-2, AC-04, AC-05):** Toàn bộ 6 yêu cầu bắt buộc (**HR-1 → HR-6**, gói MVP) và 2 yêu cầu nên có (**HR-7, HR-8**, gói Release 1.0) hoạt động đúng cả luồng chính, luồng ngoại lệ và trường hợp biên, không còn lỗi mức **Major/Critical**.
3. **Đảm bảo chất lượng trải nghiệm và yêu cầu phi chức năng (Mục tiêu O-3, NFR-1 → NFR-5):** Giao diện trực quan, phản hồi nhanh (≤ 3 giây), mật khẩu mã hóa, cô lập dữ liệu cá nhân theo phiên đăng nhập, xử lý ngoại lệ an toàn và tương thích trình duyệt/Windows.

---

## 2. Phạm vi Kiểm thử (Test Scope)

### 2.1. Trong phạm vi kiểm thử (In Scope)

| Nhóm | Mã yêu cầu | Mô tả | Gói phát hành |
|---|---|---|---|
| **Chức năng Must-have** | HR-1 | Đăng ký tài khoản cá nhân (kiểm tra định dạng, trùng lặp, mã hóa mật khẩu) | MVP (M4) |
| | HR-2 | Đăng nhập bằng ID & Mật khẩu, quản lý Session, luồng Quên mật khẩu (HITL-02) | MVP (M4) |
| | HR-3 | Chọn Salon & xem 4 khu vực chi tiết (Thông tin, Dịch vụ, Cơ sở vật chất, Đánh giá) | MVP (M4) |
| | HR-4 | Chọn đa dịch vụ, chuyên viên & sản phẩm E-commerce tùy chọn, tính tổng thời lượng/chi phí | MVP (M4) |
| | HR-5 | Đặt lịch hẹn theo ngày giờ (08:00–22:00), chặn quá khứ và trùng lịch chuyên viên | MVP (M4) |
| | HR-6 | Xem danh sách lịch hẹn đã đặt (lọc đúng `userId`, sắp xếp mới nhất → cũ nhất, HITL-03) | MVP (M4) |
| **Chức năng Should-have** | HR-7 | Xem danh sách chuyên viên tư vấn / làm đẹp & lọc theo Chi nhánh / Chuyên môn | Release 1.0 (M7) |
| | HR-8 | Gửi phản hồi 1–5 sao sau dịch vụ, cập nhật HR-3 & HR-7, cờ kiểm duyệt (HITL-04) | Release 1.0 (M7) |
| **Phi chức năng** | NFR-1 → NFR-5 | Hiệu năng phản hồi, Bảo mật tài khoản & cô lập dữ liệu, Sẵn sàng & Global Exception Handling, Tương thích Windows/ASP.NET/Trình duyệt, Tuân thủ thu thập dữ liệu tối thiểu | Xuyên suốt M4–M7 |
| **Điểm chạm vận hành** | HITL-01 → HITL-05 | Nạp dữ liệu gốc, hỗ trợ quên mật khẩu, lễ tân/đổi lịch/thanh toán tại quầy, kiểm duyệt phản hồi, nghiệm thu UAT | Xuyên suốt M4–M6 |

### 2.2. Ngoài phạm vi kiểm thử (Out of Scope)

- Phân hệ Quản trị viên tách biệt (**Separate Admin Management Module**).
- Chức năng Admin tự động duyệt hoặc từ chối đơn đặt lịch (**Order Accept/Decline**).
- Quản lý kho hàng nâng cao, tích hợp cổng thanh toán trực tuyến tự động.
- Các yêu cầu nghiệp vụ phát sinh sau Baseline M2 chưa được phê duyệt qua Change Control.

---

## 3. Phân công Trách nhiệm Kiểm thử (Roles & Responsibilities)

Theo cơ cấu tổ chức đã chuẩn hóa (SRS Phần 2.1):

| Thành viên | Vai trò trong Dự án | Trách nhiệm trong Hoạt động Kiểm thử |
|---|---|---|
| **Trần Ngọc Huy** | Technical Lead / Architect, Developer & QA / Tester | Chủ trì lập Test Plan & Test Cases (D4); xây dựng và chạy kiểm thử tự động (Unit/Integration với xUnit/NUnit/MSTest; E2E với Playwright/Selenium); ghi nhận, phân loại, sửa lỗi và chạy Regression Test. |
| **Phan Trường Giang** | Project Sponsor & User Representative | Trực tiếp tham gia kiểm thử chấp nhận người dùng UAT (T5.3, HITL-05) dựa trên nghiệp vụ vận hành tại quầy Salon; ký biên bản nghiệm thu UAT tại cột mốc M6 và bàn giao D6. |
| **Đỗ Bùi Gia Huy** | Project Manager (PM) & Business Unit Representative | Điều phối tiến độ giai đoạn kiểm thử (T5.1–T5.4), giám sát đường găng; rà soát & ký xác nhận bộ dữ liệu gốc chuẩn (HITL-01, DP1) trước UAT; xử lý Change Request nếu phát sinh. |
| **Huỳnh Minh Đức Mạnh** | BA, UI/UX Designer & DevOps / Operations | Thiết lập môi trường kiểm thử UAT (T5.2 – tận dụng 5 ngày Float hỗ trợ rà soát kịch bản nghiệp vụ T5.1); đối chiếu độ bám sát SRS (D1) và đánh giá tính dễ sử dụng UI/UX (Mục tiêu O-3). |

---

## 4. Chiến lược Kiểm thử Đa tầng (Multi-Layer Test Strategy)

### 4.1. Tầng 1 – Unit Test & Integration Test (Backend ASP.NET & C#)
- **Công cụ đề xuất:** **xUnit** (ưu tiên vì gọn nhẹ, hỗ trợ `[Theory]` / `[InlineData]` tốt cho kiểm thử biên) hoặc **NUnit / MSTest** chạy qua `dotnet test` / Visual Studio Test Explorer.
- **Đối tượng kiểm thử:**
  - `AuthService`: kiểm tra cú pháp đầu vào (HR-1), kiểm tra trùng lặp `UserId`/`Email`/`Phone`, băm mật khẩu SHA-256/PBKDF2 (NFR-2), xác thực đăng nhập & vòng đời Session (HR-2).
  - `BookingService`: tính tổng thời lượng và tổng tiền (dịch vụ + E-commerce), chặn đặt khi thiếu dịch vụ cốt lõi (HR-4 E1), kiểm tra khung giờ 08:00–22:00 & chặn quá khứ (HR-5 E1), phát hiện xung đột lịch chuyên viên theo khoảng `[StartTime, EndTime)` (HR-5 E2), sinh `BookingId` duy nhất.
  - `AppointmentQueryService` & `FeedbackService`: truy vấn lịch hẹn lọc chặt theo `userId` (HR-6 / NFR-2), lưu đánh giá gắn cờ kiểm duyệt `IsVisible` (HITL-04) và tính lại điểm trung bình chuyên viên (HR-7/HR-8).
  - **Integration Test:** kiểm tra tầng truy cập dữ liệu (Entity Framework / Parameterized SQL Queries) trên CSDL kiểm thử, xác minh chống SQL Injection (NFR-2) và xử lý ngoại lệ dữ liệu rỗng (HR-3 E1, NFR-3).

### 4.2. Tầng 2 – End-to-End (E2E) & UI Test
- **Công cụ đề xuất:** **Playwright** (hỗ trợ C#/.NET và Node.js, tự động chờ phần tử ổn định, chụp screenshot/trace khi lỗi) hoặc **Selenium WebDriver**.
- **Luồng E2E trọng tâm:**
  1. Đăng ký tài khoản mới → Đăng nhập → Xem chi tiết Salon (4 khu vực) → Chọn 2 dịch vụ + chuyên viên + 1 sản phẩm E-commerce → Chọn ngày giờ hợp lệ → Xác nhận đặt lịch → Xác minh trong *Lịch hẹn của tôi*.
  2. Luồng ngoại lệ bắt buộc: đăng ký trùng (AC 1.2), đăng nhập sai (AC 2.2), chỉ chọn sản phẩm E-commerce không chọn dịch vụ (HR-4 E1), hai tài khoản đặt trùng chuyên viên cùng khung giờ (HR-5 E2).
  3. Luồng cô lập dữ liệu (NFR-2): `khachhang1` và `khachhang2` chỉ nhìn thấy lịch hẹn của chính mình; khách chưa đăng nhập truy cập trang bảo vệ bị chuyển về Đăng nhập.
  4. Luồng Release 1.0: Lọc chuyên viên kết hợp Chi nhánh + Chuyên môn (HR-7); Gửi phản hồi 5 sao → kiểm tra cập nhật tức thì tại Chi tiết Salon (HR-3) và điểm trung bình Chuyên viên (HR-7).

### 4.3. Tầng 3 – Kiểm thử Phi chức năng (Non-Functional Testing)
- **Hiệu năng (NFR-1):** Đo thời gian phản hồi trang và truy vấn bằng Playwright Timing API / DevTools Network & Benchmark trên môi trường UAT:
  - Đăng nhập (HR-2), Xem danh sách/Chi tiết Salon (HR-3), Xác nhận đặt lịch (HR-5): **≤ 3 giây**.
  - Truy vấn *Lịch hẹn của tôi* (HR-6): **≤ 2 giây**.
- **Bảo mật (NFR-2):**
  - Kiểm tra CSDL / LocalStorage đảm bảo mật khẩu không lưu plaintext.
  - Thử truy cập URL/API lịch hẹn của User B khi đang giữ Session của User A (IDOR check).
  - Nhập chuỗi SQL Injection (`' OR '1'='1`) và XSS (`<script>alert(1)</script>`) vào các ô Đăng nhập, Đăng ký, Phản hồi.
- **Tính sẵn sàng & Xử lý lỗi (NFR-3):**
  - Kiểm tra vận hành ổn định trong khung giờ 08:00–22:00 (Uptime ≥ 99.0%).
  - Giả lập dữ liệu rỗng/lỗi định dạng (Global Exception Handling) để xác nhận hệ thống hiển thị thông báo thân thiện, không sập ứng dụng hoặc trắng trang.
- **Tính tương thích (NFR-4):**
  - Kiểm thử trên Windows (7/10/11), cấu hình tham chiếu ≥ Core i3, RAM ≥ 4GB, Storage ≥ 100GB.
  - Kiểm thử hiển thị và thao tác trên 3 trình duyệt: **Google Chrome, Microsoft Edge, Mozilla Firefox** (Desktop 1366×768, 1920×1080 và Mobile 390×844).

---

## 5. Lịch trình & Cột mốc Kiểm thử (WBS & Milestones)

| Công việc / Cột mốc | Thời gian kế hoạch | Nhân sự chính | Sản phẩm / Tiêu chí xác nhận |
|---|---|---|---|
| **M4 – Demo/MVP completed** | Ngày 154 | Trần Ngọc Huy, Huỳnh Minh Đức Mạnh | Các luồng cốt lõi HR-1 → HR-6 chạy thông suốt phục vụ Demo T4.6. |
| **T5.1 – Xây dựng Test Suite (D4)** | Ngày 154 → 169 (15 ngày) | Trần Ngọc Huy (QA) | Hoàn thiện `Test_Plan_S344.md`, `Test_Cases_S344.md` và bộ mã kiểm thử tự động. |
| **T5.2 – Thiết lập môi trường UAT** | Ngày 154 → 164 (10 ngày, Float = 5 ngày) | Huỳnh Minh Đức Mạnh (DevOps) | Môi trường Windows/IIS/SQL Server ổn định, đã nạp dữ liệu chuẩn HITL-01 (DP1). |
| **M5 – Ready for UAT** | Ngày 169 | Trần Ngọc Huy, Huỳnh Minh Đức Mạnh | Bản Build ổn định + D4 hoàn tất + dữ liệu mẫu sẵn sàng. |
| **T5.3 – Thực thi UAT (HITL-05)** | Ngày 169 → 189 (20 ngày) | Phan Trường Giang (User Rep), Ngọc Huy, Mạnh | Thực thi thực tế toàn bộ kịch bản HR-1 → HR-8 & NFR-1 → NFR-4. |
| **T5.4 / M6 – UAT accepted** | Ngày 191 | Phan Trường Giang (Sponsor) | Ký biên bản nghiệm thu UAT chính thức khi đạt Exit Criteria. |

---

## 6. Tiêu chí Bắt đầu, Kết thúc & Nghiệm thu UAT

### 6.1. Tiêu chí Bắt đầu (Entry Criteria)
- Baseline SRS (D1 – M2) và Thiết kế hệ thống (D2 – M3) đã được ký duyệt.
- Mã nguồn hoàn thiện gói MVP (M4) cho giai đoạn System Test và tích hợp đầy đủ HR-7, HR-8 trước UAT (M5).
- Môi trường kiểm thử (T5.2) hoạt động ổn định; bộ dữ liệu gốc chuẩn (HITL-01: chi nhánh, dịch vụ, chuyên viên, sản phẩm, tài khoản mẫu) đã được Đỗ Bùi Gia Huy xác nhận và nạp vào hệ thống.
- Bộ Test Cases (D4) đã được rà soát giữa QA (Trần Ngọc Huy) và BA (Huỳnh Minh Đức Mạnh).

### 6.2. Tiêu chí Tạm dừng & Tiếp tục (Suspension / Resumption Criteria)
- **Tạm dừng:** Xuất hiện lỗi **Blocker/Critical** làm gián đoạn luồng Đăng nhập (HR-2) hoặc lưu Đặt lịch (HR-5), hoặc môi trường/CSDL không truy cập được.
- **Tiếp tục:** Lỗi Blocker/Critical đã được khắc phục, triển khai lại bản Build mới và vượt qua Smoke Test.

### 6.3. Tiêu chí Kết thúc & Nghiệm thu UAT (Exit & UAT Acceptance Criteria)
- **100%** Test Case thuộc nhóm **Must-have (HR-1 → HR-6)** và **Bảo mật (NFR-2)** được thực thi và đạt trạng thái **Pass**.
- **≥ 95%** Test Case thuộc nhóm **Should-have (HR-7, HR-8)** và các NFR còn lại đạt **Pass**; các sai khác nhỏ (Minor/Cosmetic) nếu còn phải có phương án xử lý hoặc được Sponsor chấp thuận.
- **Zero Major / Critical Defects:** Không còn bất kỳ lỗi mức nghiêm trọng (Critical) hoặc lớn (Major) nào ở trạng thái Mở (Open/Reopened).
- Biên bản nghiệm thu UAT được **Phan Trường Giang** (Project Sponsor / User Representative) ký xác nhận tại cột mốc **M6 (Ngày 191)**.

---

## 7. Quản lý Lỗi & Rủi ro Kiểm thử

### 7.1. Phân loại mức độ nghiêm trọng của lỗi (Defect Severity)
- **Critical (S1):** Sập hệ thống, trắng trang, rò rỉ mật khẩu plaintext, tài khoản A xem được lịch hẹn của tài khoản B, không thể đăng nhập hoặc đặt lịch.
- **Major (S2):** Sai logic nghiệp vụ chính (đặt trùng lịch chuyên viên vẫn cho qua, chỉ chọn sản phẩm không chọn dịch vụ vẫn đặt được, tính sai tổng tiền/thời lượng, phản hồi không lưu).
- **Minor (S3):** Lỗi thông báo chưa khớp hoàn toàn câu chữ, lỗi lọc/sắp xếp phụ, lỗi hiển thị nhẹ trên một kích thước màn hình.
- **Trivial / Cosmetic (S4):** Lỗi chính tả, căn lề, khoảng cách nhỏ không ảnh hưởng chức năng.

### 7.2. Rủi ro Kiểm thử & Biện pháp Giảm thiểu
- **R1 (Thay đổi phạm vi sau M2):** Áp dụng Change Control; chỉ cập nhật Test Case khi Change Request được phê duyệt.
- **R2 (Môi trường ASP.NET/C# & VS chưa chuẩn – DP2):** Trần Ngọc Huy và Huỳnh Minh Đức Mạnh chuẩn hóa môi trường ngay trước Phase 4 và kiểm tra trước M5.
- **R3 (Không có module Admin):** Kiểm thử đầy đủ các điểm chạm vận hành thủ công HITL-01 → HITL-04 thay cho chức năng Admin tự động.
- **R4 (Thiếu dữ liệu gốc – DP1):** Rà soát và nạp đủ dữ liệu 3 chi nhánh, 8 dịch vụ, 6 chuyên viên, 6 sản phẩm và 2 tài khoản mẫu trước M5.
