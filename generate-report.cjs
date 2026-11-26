/**
 * S344 Salon Management System – Báo cáo thuyết trình dự án
 * Sinh file PPTX theo cấu trúc mẫu (17 slide, 4 người, theme tối sang trọng)
 *
 * Chạy: node generate-report.cjs
 */
const PptxGenJS = require('pptxgenjs');

const pptx = new PptxGenJS();

// ── Theme ──────────────────────────────────────────────────────────────
const C = {
  bg:       '1A1A1A',   // nền đen charcoal
  gold:     'C5A55A',   // vàng kim
  cream:    'FDFAF3',   // kem trắng
  white:    'FFFFFF',
  gray:     'B0B0B0',
  darkGray: '2C2C2C',
  accent:   '8B7340',   // vàng đậm phụ
  green:    '4CAF50',   // xanh cho checkmark/pass
  red:      'E74C3C',
};

pptx.author  = 'Nhóm 4 – S344';
pptx.company = 'S344 Salon Management System';
pptx.subject = 'Báo cáo thuyết trình Quản lý dự án phần mềm';
pptx.title   = 'S344 – Hệ thống Web Quản lý Salon';

// Default slide size 10x5.63 (widescreen)
pptx.defineLayout({ name: 'WIDE', width: 13.33, height: 7.5 });
pptx.layout = 'WIDE';

// ── Helper ─────────────────────────────────────────────────────────────
function darkBg(slide) {
  slide.background = { color: C.bg };
}

function addHeader(slide, person, section) {
  slide.addText(person + ' · ' + section, {
    x: 0.5, y: 0.25, w: 12.33, h: 0.4,
    fontSize: 11, fontFace: 'Arial',
    color: C.gold, bold: false,
    letterSpacing: 2,
  });
  // thin gold line
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.5, y: 0.7, w: 12.33, h: 0.02,
    fill: { color: C.gold },
  });
}

function addTitle(slide, title, opts = {}) {
  slide.addText(title, {
    x: opts.x || 0.5, y: opts.y || 0.9, w: opts.w || 12.33, h: opts.h || 0.6,
    fontSize: opts.fs || 28, fontFace: 'Arial',
    color: C.cream, bold: true,
  });
}

function addBullet(slide, items, opts = {}) {
  const textRows = items.map(item => {
    if (typeof item === 'string') {
      return { text: item, options: { bullet: { code: '25CF' }, indentLevel: 0, fontSize: 14, color: C.cream, fontFace: 'Arial', breakLine: true, lineSpacingMultiple: 1.4 } };
    }
    // { label, desc }
    return [
      { text: item.label + ': ', options: { bold: true, fontSize: 14, color: C.gold, fontFace: 'Arial', bullet: { code: '25CF' }, indentLevel: item.indent || 0 } },
      { text: item.desc, options: { fontSize: 14, color: C.cream, fontFace: 'Arial', breakLine: true, lineSpacingMultiple: 1.4 } },
    ];
  }).flat();

  slide.addText(textRows, {
    x: opts.x || 0.5, y: opts.y || 1.7, w: opts.w || 12.33, h: opts.h || 5.2,
    valign: 'top',
    paraSpaceAfter: 4,
  });
}

function addCard(slide, x, y, w, h, number, title, desc) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h,
    fill: { color: C.darkGray },
    rectRadius: 0.1,
    line: { color: C.accent, width: 1 },
  });
  if (number) {
    slide.addText(number, {
      x: x + 0.15, y: y + 0.15, w: 0.5, h: 0.5,
      fontSize: 24, fontFace: 'Arial', bold: true, color: C.gold,
    });
  }
  slide.addText(title, {
    x: x + 0.15, y: y + (number ? 0.65 : 0.15), w: w - 0.3, h: 0.4,
    fontSize: 16, fontFace: 'Arial', bold: true, color: C.cream,
  });
  slide.addText(desc, {
    x: x + 0.15, y: y + (number ? 1.1 : 0.55), w: w - 0.3, h: h - (number ? 1.3 : 0.7),
    fontSize: 12, fontFace: 'Arial', color: C.gray, valign: 'top',
    lineSpacingMultiple: 1.3,
  });
}

function addStatBox(slide, x, y, number, label) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w: 3.5, h: 1.5,
    fill: { color: C.darkGray },
    rectRadius: 0.1,
    line: { color: C.accent, width: 1 },
  });
  slide.addText(number, {
    x, y: y + 0.15, w: 3.5, h: 0.7,
    fontSize: 36, fontFace: 'Arial', bold: true, color: C.gold, align: 'center',
  });
  slide.addText(label, {
    x, y: y + 0.85, w: 3.5, h: 0.5,
    fontSize: 12, fontFace: 'Arial', color: C.cream, align: 'center',
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 1 – Trang bìa
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  // Gold border
  s.addShape(pptx.ShapeType.rect, { x: 0.3, y: 0.3, w: 12.73, h: 6.9, line: { color: C.gold, width: 2 }, fill: { type: 'none' } });

  s.addText('NHÓM 4 · QUẢN LÝ DỰ ÁN PHẦN MỀM', {
    x: 0.5, y: 1.0, w: 12.33, h: 0.5,
    fontSize: 14, fontFace: 'Arial', color: C.gold, letterSpacing: 3, align: 'center',
  });

  s.addText('Hệ Thống Web Quản Lý Salon', {
    x: 0.5, y: 2.0, w: 12.33, h: 1.0,
    fontSize: 40, fontFace: 'Arial', color: C.cream, bold: true, align: 'center',
  });

  s.addText('S344 Salon & Spa – Nền tảng đặt lịch trực tuyến\nQuản lý dịch vụ, điều phối chuyên viên và tối ưu vận hành salon hiện đại', {
    x: 1.5, y: 3.2, w: 10.33, h: 0.9,
    fontSize: 16, fontFace: 'Arial', color: C.gray, align: 'center', lineSpacingMultiple: 1.4,
  });

  // Gold divider
  s.addShape(pptx.ShapeType.rect, { x: 4, y: 4.3, w: 5.33, h: 0.03, fill: { color: C.gold } });

  s.addText('Báo cáo thuyết trình nhóm 4 người · 17 Slide', {
    x: 0.5, y: 4.6, w: 12.33, h: 0.4,
    fontSize: 13, fontFace: 'Arial', color: C.accent, align: 'center',
  });

  // Team names
  s.addText([
    { text: 'Đỗ Bùi Gia Huy', options: { fontSize: 12, color: C.cream, fontFace: 'Arial' } },
    { text: ' · PM & Business Rep    ', options: { fontSize: 10, color: C.gray, fontFace: 'Arial' } },
    { text: 'Phan Trường Giang', options: { fontSize: 12, color: C.cream, fontFace: 'Arial' } },
    { text: ' · Sponsor & User Rep\n', options: { fontSize: 10, color: C.gray, fontFace: 'Arial' } },
    { text: 'Trần Ngọc Huy', options: { fontSize: 12, color: C.cream, fontFace: 'Arial' } },
    { text: ' · Tech Lead / Dev / QA    ', options: { fontSize: 10, color: C.gray, fontFace: 'Arial' } },
    { text: 'Huỳnh Minh Đức Mạnh', options: { fontSize: 12, color: C.cream, fontFace: 'Arial' } },
    { text: ' · BA / UI-UX / DevOps', options: { fontSize: 10, color: C.gray, fontFace: 'Arial' } },
  ], {
    x: 1.5, y: 5.3, w: 10.33, h: 1.0,
    align: 'center', lineSpacingMultiple: 1.6,
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 2 – Người 1: Tổng quan dự án
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 1', 'TỔNG QUAN & PHẠM VI');
  addTitle(s, 'Tổng quan dự án S344 Salon & Spa');
  addBullet(s, [
    { label: 'Đặt lịch thông minh', desc: 'Chọn chi nhánh, dịch vụ, chuyên viên và khung giờ trống – xác nhận chỉ 1 bước.' },
    { label: 'Danh mục dịch vụ & E-commerce', desc: 'Hiển thị bảng giá, thời lượng và sản phẩm mỹ phẩm đi kèm.' },
    { label: 'Hệ thống chi nhánh', desc: '3 chi nhánh tại TP. Đà Nẵng: Hải Châu, Sơn Trà, Ngũ Hành Sơn.' },
    { label: 'Chuyên viên & Đánh giá', desc: 'Xem hồ sơ chuyên viên, điểm sao trung bình và gửi phản hồi sau dịch vụ.' },
    { label: 'Bảo mật & Cô lập dữ liệu', desc: 'Mật khẩu băm SHA-256, phiên đăng nhập 8 giờ, lịch hẹn chỉ hiển thị cho đúng chủ sở hữu.' },
  ]);
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 3 – Người 1: Phạm vi chức năng
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 1', 'TỔNG QUAN & PHẠM VI');
  addTitle(s, 'Phạm vi chức năng hiện tại');

  // In scope column
  s.addText('Trong phạm vi (In Scope)', {
    x: 0.5, y: 1.7, w: 5.9, h: 0.4,
    fontSize: 16, fontFace: 'Arial', bold: true, color: C.gold,
  });

  const inScope = [
    { label: 'HR-1 Đăng ký tài khoản', desc: 'Thông tin cá nhân, kiểm tra trùng lặp, mã hóa SHA-256.' },
    { label: 'HR-2 Đăng nhập & Session', desc: 'ID/Mật khẩu, phiên 8 giờ, HITL-02 quên mật khẩu.' },
    { label: 'HR-3 Xem chi tiết Salon', desc: '4 khu vực: thông tin, dịch vụ, cơ sở vật chất, đánh giá.' },
    { label: 'HR-4 Chọn dịch vụ & sản phẩm', desc: 'Đa dịch vụ + chuyên viên + mỹ phẩm tùy chọn.' },
    { label: 'HR-5 Đặt lịch hẹn', desc: 'Chọn ngày giờ 08:00–22:00, chặn trùng lịch chuyên viên.' },
    { label: 'HR-6 Lịch hẹn của tôi', desc: 'Xem lịch hẹn cá nhân, HITL-03 đổi/hủy tại quầy.' },
    { label: 'HR-7 Danh sách chuyên viên', desc: 'Lọc theo chi nhánh & chuyên môn.' },
    { label: 'HR-8 Phản hồi & đánh giá', desc: 'Gửi sao + bình luận, kiểm duyệt HITL-04.' },
  ];
  const leftItems = inScope.map(item => [
    { text: item.label + '\n', options: { fontSize: 12, color: C.cream, fontFace: 'Arial', bold: true, bullet: { code: '2713' }, lineSpacingMultiple: 1.1 } },
    { text: item.desc + '\n', options: { fontSize: 10.5, color: C.gray, fontFace: 'Arial', lineSpacingMultiple: 1.4 } },
  ]).flat();
  s.addText(leftItems, { x: 0.5, y: 2.15, w: 5.9, h: 5.0, valign: 'top' });

  // Out of scope column
  s.addText('Ngoài phạm vi (Out of Scope)', {
    x: 6.9, y: 1.7, w: 5.9, h: 0.4,
    fontSize: 16, fontFace: 'Arial', bold: true, color: C.red,
  });
  const outScope = [
    'Phân hệ Quản trị viên (Admin Module) tách biệt.',
    'Admin duyệt/từ chối đơn đặt lịch tự động.',
    'Thanh toán trực tuyến (VNPay, MoMo).',
    'Thông báo đa kênh (Zalo OA, SMS).',
    'Quản lý kho mỹ phẩm nâng cao.',
    'Tích điểm thành viên & hạng thẻ.',
  ];
  const rightItems = outScope.map(t => ({
    text: t + '\n', options: { fontSize: 12, color: C.gray, fontFace: 'Arial', bullet: { code: '2717' }, lineSpacingMultiple: 1.6 },
  }));
  s.addText(rightItems, { x: 6.9, y: 2.15, w: 5.9, h: 5.0, valign: 'top' });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 4 – Người 1: Các khu vực giao diện chính
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 1', 'TỔNG QUAN & PHẠM VI');
  addTitle(s, 'Các khu vực giao diện chính (9 View)');

  const views = [
    { n: '01', t: 'Đăng ký & Đăng nhập',          d: 'Tạo tài khoản, xác thực ID/mật khẩu, nút điền nhanh demo.' },
    { n: '02', t: 'Danh sách Salon',                d: '3 chi nhánh Đà Nẵng với card ảnh, địa chỉ và mô tả.' },
    { n: '03', t: 'Chi tiết Salon & Dịch vụ',       d: 'Thông tin, bảng dịch vụ/giá, cơ sở vật chất, đánh giá.' },
    { n: '04', t: 'Cấu hình Đặt lịch & E-commerce', d: 'Chọn nhiều dịch vụ, chuyên viên, sản phẩm mỹ phẩm.' },
    { n: '05', t: 'Chọn Ngày Giờ',                  d: 'Lịch ngày, bảng khung giờ 08:00–22:00, slot kín lịch.' },
    { n: '06', t: 'Lịch hẹn của tôi',               d: 'Danh sách đặt lịch cá nhân, HITL-03 đổi/hủy tại quầy.' },
    { n: '07', t: 'Đội ngũ Chuyên viên',            d: 'Lọc theo chi nhánh & chuyên môn, xem điểm sao.' },
    { n: '08', t: 'Gửi Phản hồi',                   d: 'Chọn sao 1–5, nhập bình luận, kiểm duyệt HITL-04.' },
  ];

  const cols = 4, rows = 2;
  const cw = 2.9, ch = 1.8, gx = 0.2, gy = 0.25;
  const startX = 0.5, startY = 1.75;
  views.forEach((v, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    addCard(s, startX + col * (cw + gx), startY + row * (ch + gy), cw, ch, v.n, v.t, v.d);
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 5 – Người 2: Quy trình & HITL
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 2', 'QUY TRÌNH, BACKLOG & SPRINT');
  addTitle(s, 'Quy trình 4 bước và Human In The Loop');

  s.addText([
    { text: 'Human In The Loop: ', options: { bold: true, fontSize: 14, color: C.gold, fontFace: 'Arial' } },
    { text: 'Nhóm kiểm soát chặt chẽ dữ liệu gốc (HITL-01), hỗ trợ quên mật khẩu (HITL-02), lễ tân tại quầy (HITL-03), kiểm duyệt phản hồi (HITL-04) và nghiệm thu UAT (HITL-05).', options: { fontSize: 13, color: C.cream, fontFace: 'Arial' } },
  ], { x: 0.5, y: 1.6, w: 12.33, h: 0.7 });

  const steps = [
    { n: 'BƯỚC 1', t: 'Requirement', d: 'Chuẩn hóa 8 yêu cầu chức năng (HR-1→HR-8) và 4 yêu cầu phi chức năng (NFR-1→NFR-4).' },
    { n: 'BƯỚC 2', t: 'Backlog & AC', d: 'Xây dựng User Story, Acceptance Criteria và phân gói MVP / Release 1.0.' },
    { n: 'BƯỚC 3', t: 'MVP Build', d: 'Triển khai 6 tính năng Must-have (HR-1→HR-6), kiểm chứng nghiệp vụ đặt lịch lõi.' },
    { n: 'BƯỚC 4', t: 'Release & Test', d: 'Hoàn thiện HR-7, HR-8, kiểm thử tự động (43 Unit + 44 E2E), nghiệm thu UAT.' },
  ];
  steps.forEach((st, i) => {
    addCard(s, 0.5 + i * 3.15, 2.8, 2.95, 2.5, st.n, st.t, st.d);
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 6 – Người 2: Quy mô Product Backlog
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 2', 'QUY TRÌNH, BACKLOG & SPRINT');
  addTitle(s, 'Quy mô Product Backlog hiện tại');

  addStatBox(s, 0.5,  2.2, '8', 'Yêu cầu chức năng (HR-1 → HR-8)');
  addStatBox(s, 4.9,  2.2, '4', 'Yêu cầu phi chức năng (NFR-1 → NFR-4)');
  addStatBox(s, 9.3,  2.2, '5', 'Điểm chạm vận hành HITL');

  s.addText('Phân bổ hợp lý: 6 Must-have (MVP giao tại M4) + 2 Should-have (Release 1.0 tại M7)\nBám sát nghiệp vụ đặt lịch và quản lý salon thực tế', {
    x: 1.5, y: 4.5, w: 10.33, h: 0.8,
    fontSize: 14, fontFace: 'Arial', color: C.gray, align: 'center', lineSpacingMultiple: 1.5,
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 7 – Người 2: Sprint Breakdown (Table)
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 2', 'QUY TRÌNH, BACKLOG & SPRINT');
  addTitle(s, 'Phân bổ yêu cầu theo Giai đoạn');

  const rows = [
    [{ text: 'Giai đoạn', options: { bold: true, color: C.bg, fill: { color: C.gold } } },
     { text: 'Nội dung', options: { bold: true, color: C.bg, fill: { color: C.gold } } },
     { text: 'Yêu cầu', options: { bold: true, color: C.bg, fill: { color: C.gold } } },
     { text: 'Trạng thái', options: { bold: true, color: C.bg, fill: { color: C.gold } } }],
    ['MVP (M4)', 'Tính năng Must-have cốt lõi', 'HR-1 → HR-6', '✅ Hoàn thành'],
    ['Release 1.0 (M7)', 'Tính năng Should-have', 'HR-7, HR-8', '✅ Hoàn thành'],
    ['Xuyên suốt', 'Yêu cầu phi chức năng', 'NFR-1 → NFR-4', '✅ Đạt'],
    ['Xuyên suốt', 'Điểm chạm HITL', 'HITL-01 → HITL-05', '✅ Triển khai'],
    ['Kiểm thử (M5)', 'Unit + E2E + UAT', '43 + 44 Test', '✅ Passed'],
  ];

  s.addTable(rows, {
    x: 0.5, y: 1.8, w: 12.33,
    fontSize: 13, fontFace: 'Arial',
    color: C.cream,
    border: { type: 'solid', pt: 0.5, color: C.accent },
    rowH: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
    colW: [2.5, 4.5, 2.83, 2.5],
    autoPage: false,
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 8 – Người 2: Phân công vai trò
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 2', 'QUY TRÌNH, BACKLOG & SPRINT');
  addTitle(s, 'Phân công vai trò và phối hợp nhóm');

  const members = [
    { name: 'Đỗ Bùi Gia Huy', role: 'PROJECT MANAGER & BUSINESS REP', desc: 'Điều phối tiến độ, phạm vi, lịch trình.\nQuản trị dữ liệu gốc (HITL-01) & kiểm duyệt phản hồi (HITL-04).' },
    { name: 'Phan Trường Giang', role: 'PROJECT SPONSOR & USER REP', desc: 'Đại diện phía Salon, phê duyệt nghiệp vụ.\nXác minh tài khoản (HITL-02), lễ tân đổi/hủy lịch (HITL-03).' },
    { name: 'Trần Ngọc Huy', role: 'TECH LEAD / DEVELOPER / QA', desc: 'Kiến trúc hệ thống, mã nguồn, kiểm thử.\nHỗ trợ kỹ thuật & cấp lại mật khẩu (HITL-02).' },
    { name: 'Huỳnh Minh Đức Mạnh', role: 'BUSINESS ANALYST / UI-UX / DEVOPS', desc: 'Đặc tả nghiệp vụ, thiết kế giao diện.\nVận hành triển khai môi trường.' },
  ];

  members.forEach((m, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.5 + col * 6.3, y = 1.8 + row * 2.7;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 5.9, h: 2.4,
      fill: { color: C.darkGray },
      rectRadius: 0.1,
      line: { color: C.accent, width: 1 },
    });
    s.addText(m.name, { x: x + 0.2, y: y + 0.15, w: 5.5, h: 0.35, fontSize: 16, fontFace: 'Arial', bold: true, color: C.cream });
    s.addText(m.role, { x: x + 0.2, y: y + 0.5, w: 5.5, h: 0.3, fontSize: 10, fontFace: 'Arial', color: C.gold, letterSpacing: 1 });
    s.addText(m.desc, { x: x + 0.2, y: y + 0.9, w: 5.5, h: 1.3, fontSize: 12, fontFace: 'Arial', color: C.gray, valign: 'top', lineSpacingMultiple: 1.4 });
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 9 – Người 3: Kiến trúc & Công nghệ
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 3', 'KIẾN TRÚC, DỮ LIỆU & VẬN HÀNH');
  addTitle(s, 'Nền tảng công nghệ và kiến trúc hệ thống');

  s.addText('Kiến trúc SPA (Single Page Application)', {
    x: 0.5, y: 1.7, w: 12.33, h: 0.4,
    fontSize: 16, fontFace: 'Arial', bold: true, color: C.gold,
  });

  const techCards = [
    { n: '', t: 'Frontend', d: 'HTML5 + Tailwind CSS CDN\nVanilla JavaScript ES6+\nHash Router (SPA 9 view)\nTương thích Chrome / Edge / Firefox' },
    { n: '', t: 'Dữ liệu & Storage', d: 'LocalStorage – CSDL quan hệ\nSessionStorage – Phiên đăng nhập\nTự động seeding (HITL-01)\nTry-catch + Memory Fallback (NFR-3)' },
    { n: '', t: 'Bảo mật', d: 'SHA-256 + salt (pepper::userId::pw)\nSession hạn 8 giờ\nEscape HTML chống XSS\nCô lập dữ liệu theo userId (NFR-2)' },
    { n: '', t: 'Vận hành & Triển khai', d: 'Chạy trực tiếp file:// (không cần server)\nHoặc Live Server / npx serve\nTự phục hồi dữ liệu hỏng\nNút Reset Seed Data' },
  ];
  techCards.forEach((c, i) => {
    addCard(s, 0.5 + i * 3.15, 2.3, 2.95, 3.3, '', c.t, c.d);
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 10 – Người 3: Quy tắc nghiệp vụ
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 3', 'KIẾN TRÚC, DỮ LIỆU & VẬN HÀNH');
  addTitle(s, 'Quy tắc nghiệp vụ và điều phối lịch');

  addBullet(s, [
    { label: 'Chống trùng khung giờ', desc: 'Kiểm tra khoảng [StartTime, StartTime + Duration) giao nhau với cùng chuyên viên cùng ngày. Khóa slot ngay khi đã có khách đặt.' },
    { label: 'Tính tổng thời lượng', desc: 'Cộng dồn thời gian khi khách chọn nhiều dịch vụ; đảm bảo kết thúc trước 22:00.' },
    { label: 'Cập nhật giá tự động', desc: 'Tổng = Σ(dịch vụ) + Σ(sản phẩm × số lượng). Minh bạch trước khi xác nhận.' },
    { label: 'Vòng đời trạng thái', desc: 'Chờ xác nhận → Đã xác nhận → Hoàn thành hoặc Đã hủy (HITL-03: quầy lễ tân).' },
    { label: 'Giới hạn giờ mở cửa', desc: 'Chỉ cho phép đặt trong 08:00–22:00, bước 30 phút; đặt trước tối đa 60 ngày.' },
    { label: 'Chặn ngày quá khứ', desc: 'Không cho phép chọn ngày/giờ đã qua. Khung giờ trong ngày hiện tại trước thời điểm hiện tại bị vô hiệu.' },
  ]);
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 11 – Người 3: Dữ liệu & HITL
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 3', 'KIẾN TRÚC, DỮ LIỆU & VẬN HÀNH');
  addTitle(s, 'Quản trị dữ liệu và điểm chạm vận hành HITL');

  const hitlCards = [
    { t: 'HITL-01 · Dữ liệu gốc', d: 'Tự động nạp 3 salon, 8 dịch vụ, 6 chuyên viên, 6 sản phẩm, 2 tài khoản mẫu, 5 lịch hẹn, 3 đánh giá.\nQuản trị: Đỗ Bùi Gia Huy' },
    { t: 'HITL-02 · Quên mật khẩu', d: 'Modal hướng dẫn liên hệ Hotline 1900 3440 hoặc quầy lễ tân.\nXử lý: Phan Trường Giang & Trần Ngọc Huy' },
    { t: 'HITL-03 · Lễ tân tại quầy', d: 'Đổi lịch, hủy lịch và thanh toán trực tiếp tại Salon.\nĐại diện: Phan Trường Giang' },
    { t: 'HITL-04 · Kiểm duyệt phản hồi', d: 'Phản hồi mới hiển thị ngay; ẩn qua DevTools (isVisible: false).\nKiểm duyệt: Đỗ Bùi Gia Huy' },
  ];
  hitlCards.forEach((c, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    addCard(s, 0.5 + col * 6.3, 1.8 + row * 2.7, 5.9, 2.4, '', c.t, c.d);
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 12 – Người 3: Chi nhánh Đà Nẵng
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 3', 'KIẾN TRÚC, DỮ LIỆU & VẬN HÀNH');
  addTitle(s, 'Hệ thống 3 chi nhánh tại TP. Đà Nẵng');

  const branches = [
    { name: 'S344 Luxury Salon & Spa – Hải Châu', addr: '88 Nguyễn Văn Linh, Q. Hải Châu, Đà Nẵng', services: '8 dịch vụ, 3 chuyên viên', hours: '08:00 – 22:00' },
    { name: 'S344 Herbal Spa – Sơn Trà', addr: '45 Ngô Quyền, Q. Sơn Trà, Đà Nẵng', services: '6 dịch vụ, 2 chuyên viên', hours: '08:00 – 22:00' },
    { name: 'S344 Beauty Lounge – Ngũ Hành Sơn', addr: '12 Lê Văn Hiến, Q. Ngũ Hành Sơn, Đà Nẵng', services: '5 dịch vụ, 1 chuyên viên', hours: '08:00 – 22:00' },
  ];

  branches.forEach((b, i) => {
    addCard(s, 0.5 + i * 4.15, 1.8, 3.95, 3.5, '', b.name,
      'Địa chỉ: ' + b.addr + '\n\n' + b.services + '\nGiờ hoạt động: ' + b.hours);
  });

  s.addText('Dữ liệu gốc (Seed) tự động nạp lần đầu chạy · Nút "Khôi phục dữ liệu gốc" ở chân trang để reset', {
    x: 0.5, y: 5.8, w: 12.33, h: 0.4,
    fontSize: 12, fontFace: 'Arial', color: C.gray, align: 'center',
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 13 – Người 4: Kiểm thử tổng quan
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 4', 'KIỂM THỬ, RỦI RO & KẾT LUẬN');
  addTitle(s, 'Kiểm thử và nghiệm thu chất lượng');

  s.addText('Bao phủ toàn bộ luồng đặt lịch, kiểm tra trùng giờ, giá trị biên, bảo mật và cô lập dữ liệu.', {
    x: 0.5, y: 1.6, w: 12.33, h: 0.5,
    fontSize: 14, fontFace: 'Arial', color: C.gray,
  });

  addStatBox(s, 0.5, 2.5, '43/43', 'Unit Test (Node.js) – PASSED');
  addStatBox(s, 4.9, 2.5, '44/44', 'E2E Test (Chrome CDP) – PASSED');
  addStatBox(s, 9.3, 2.5, '0', 'JavaScript Error');

  addStatBox(s, 0.5, 4.5, '34', 'Test Cases thiết kế (D4)');
  addStatBox(s, 4.9, 4.5, '8+4', 'HR + NFR bao phủ');
  addStatBox(s, 9.3, 4.5, '100%', 'Acceptance Criteria đạt');
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 14 – Người 4: Trọng tâm kiểm thử theo chức năng
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 4', 'KIỂM THỬ, RỦI RO & KẾT LUẬN');
  addTitle(s, 'Trọng tâm kiểm thử theo chức năng');

  const rows = [
    [{ text: 'Nhóm chức năng', options: { bold: true, color: C.bg, fill: { color: C.gold } } },
     { text: 'Tình huống kiểm tra', options: { bold: true, color: C.bg, fill: { color: C.gold } } },
     { text: 'Kỳ vọng nghiệm thu', options: { bold: true, color: C.bg, fill: { color: C.gold } } }],
    ['Tài khoản & Phiên\n(HR-1, HR-2)', 'Đăng ký trùng, đăng nhập sai, session hết hạn', 'Chặn trùng lặp, mã hóa SHA-256, session 8 giờ'],
    ['Đặt lịch & Khung giờ\n(HR-4, HR-5)', 'Chỉ chọn sản phẩm, trùng giờ chuyên viên, giờ quá khứ', 'Yêu cầu dịch vụ bắt buộc, cảnh báo kín lịch, chặn quá khứ'],
    ['Dịch vụ & Bảng giá\n(HR-3, HR-4)', 'Chọn nhiều dịch vụ, thêm sản phẩm E-commerce', 'Cộng dồn tiền và phút chính xác, cập nhật tức thì'],
    ['Lịch hẹn & Phản hồi\n(HR-6, HR-7, HR-8)', 'Cô lập userId, gửi sao, lọc chuyên viên', 'Chỉ thấy lịch của mình, điểm sao cập nhật, kiểm duyệt HITL-04'],
    ['Phi chức năng\n(NFR-1→NFR-4)', 'Hiệu năng, bảo mật, sẵn sàng, tương thích', 'Phản hồi < 1s, XSS escape, try-catch toàn cục, Chrome/Edge/Firefox'],
  ];

  s.addTable(rows, {
    x: 0.5, y: 1.8, w: 12.33,
    fontSize: 12, fontFace: 'Arial',
    color: C.cream,
    border: { type: 'solid', pt: 0.5, color: C.accent },
    rowH: [0.45, 0.7, 0.7, 0.7, 0.7, 0.7],
    colW: [3.5, 4.4, 4.43],
    autoPage: false,
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 15 – Người 4: Rủi ro dự án
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 4', 'KIỂM THỬ, RỦI RO & KẾT LUẬN');
  addTitle(s, 'Rủi ro dự án và biện pháp xử lý');

  const risks = [
    { t: 'Trùng lịch đặt đồng thời', d: 'Kiểm tra khoảng [Start, End) giao nhau trước khi lưu. Hiển thị "Kín lịch" tại bảng khung giờ.' },
    { t: 'Lệch phạm vi tính năng', d: 'Chốt giao diện theo bản demo hiện hành. Mọi thay đổi qua Change Control (PM).' },
    { t: 'Mất dữ liệu LocalStorage', d: 'Cơ chế auto-seed: dữ liệu bị xóa/hỏng tự phục hồi từ seed ban đầu.' },
    { t: 'Khách nhập dữ liệu sai', d: 'Validate từng trường: SĐT 10 số, email hợp lệ, mật khẩu ≥ 6 ký tự, escape HTML chống XSS.' },
  ];

  risks.forEach((r, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    addCard(s, 0.5 + col * 6.3, 1.8 + row * 2.7, 5.9, 2.4, '', r.t, r.d);
  });
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 16 – Người 4: Tổng kết
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  addHeader(s, 'NGƯỜI 4', 'KIỂM THỬ, RỦI RO & KẾT LUẬN');
  addTitle(s, 'Tổng kết và bước tiếp theo');

  addBullet(s, [
    { label: 'Hoàn thành 100% phân hệ người dùng', desc: '8/8 yêu cầu chức năng (HR-1→HR-8), 4/4 yêu cầu phi chức năng đều đạt tiêu chí nghiệm thu.' },
    { label: 'Kiểm thử toàn diện', desc: '43/43 Unit Test + 44/44 E2E Test đều PASSED, 0 JS Error. 34 Test Case thiết kế bao phủ luồng chính và ngoại lệ.' },
    { label: 'Vận hành HITL hiệu quả', desc: '5 điểm chạm Human In The Loop đảm bảo kiểm soát chất lượng: seed data, quên mật khẩu, lễ tân, kiểm duyệt, UAT.' },
    { label: 'Ứng dụng thực tiễn cao', desc: 'Giải quyết trực tiếp bài toán đặt lịch, chống trùng giờ và quản lý chuyên viên tại 3 chi nhánh Đà Nẵng.' },
    { label: 'Giai đoạn tiếp theo', desc: 'Tích hợp thanh toán trực tuyến (VNPay/MoMo), nhắc lịch tự động (Zalo OA), quản lý kho và tích điểm thành viên.' },
  ]);
}

// ═══════════════════════════════════════════════════════════════════════
//  SLIDE 17 – Cảm ơn & Hỏi đáp
// ═══════════════════════════════════════════════════════════════════════
{
  const s = pptx.addSlide();
  darkBg(s);
  s.addShape(pptx.ShapeType.rect, { x: 0.3, y: 0.3, w: 12.73, h: 6.9, line: { color: C.gold, width: 2 }, fill: { type: 'none' } });

  s.addText('NHÓM 4 · HỆ THỐNG WEB QUẢN LÝ SALON', {
    x: 0.5, y: 1.5, w: 12.33, h: 0.5,
    fontSize: 14, fontFace: 'Arial', color: C.gold, letterSpacing: 3, align: 'center',
  });

  s.addText('Cảm ơn và Hỏi đáp', {
    x: 0.5, y: 2.5, w: 12.33, h: 1.0,
    fontSize: 40, fontFace: 'Arial', color: C.cream, bold: true, align: 'center',
  });

  s.addShape(pptx.ShapeType.rect, { x: 4, y: 3.8, w: 5.33, h: 0.03, fill: { color: C.gold } });

  s.addText('Sẵn sàng trao đổi về nghiệp vụ đặt lịch, kiến trúc hệ thống,\nquy trình quản lý dự án và kiểm thử chất lượng.', {
    x: 1.5, y: 4.1, w: 10.33, h: 0.9,
    fontSize: 16, fontFace: 'Arial', color: C.gray, align: 'center', lineSpacingMultiple: 1.4,
  });

  s.addText('S344 Salon & Spa – TP. Đà Nẵng  ·  Hotline: 1900 3440', {
    x: 0.5, y: 5.5, w: 12.33, h: 0.4,
    fontSize: 13, fontFace: 'Arial', color: C.accent, align: 'center',
  });
}

// ── Write file ─────────────────────────────────────────────────────────
const outPath = 'd:\\1\\Bao-Cao-Du-An-S344-Salon.pptx';
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('✅ Đã tạo thành công: ' + outPath);
}).catch(err => {
  console.error('❌ Lỗi:', err);
});
