/**
 * S344 Salon Management System (Mã dự án: S344-SALON)
 * File: js/app.js
 *
 * Điều phối SPA (hash router) và toàn bộ luồng nghiệp vụ:
 *  - HR-3: Danh sách & Chi tiết Salon (4 khu vực bắt buộc).
 *  - HR-4: Chọn đa dịch vụ, chuyên viên & sản phẩm E-commerce, tính giỏ hàng trực tiếp.
 *  - HR-5: Chọn ngày giờ, chặn quá khứ/ngoài giờ (E1), chặn trùng lịch chuyên viên (E2).
 *  - HR-6: Lịch hẹn của tôi (lọc theo userId – NFR-2) + hướng dẫn HITL-03.
 *  - HR-7: Đội ngũ chuyên viên với bộ lọc kết hợp.
 *  - HR-8: Gửi phản hồi (kèm cờ kiểm duyệt HITL-04).
 */
(function (global) {
  'use strict';

  const S344DB = global.S344DB;
  const S344Seed = global.S344Seed;
  const S344Auth = global.S344Auth;
  const KEYS = S344Seed.STORAGE_KEYS;
  const SKEYS = S344Seed.SESSION_KEYS;

  const SPECIALTIES = ['Tóc', 'Da', 'Spa', 'Tư vấn mỹ phẩm'];
  const SLOT_STEP_MINUTES = 30;
  const MAX_ADVANCE_DAYS = 60;
  const MAX_PRODUCT_QTY = 10;
  const MAX_COMMENT_LENGTH = 500;

  const MSG = Object.freeze({
    NEED_SERVICE: 'Vui lòng chọn ít nhất 01 dịch vụ làm đẹp trước khi tiếp tục',
    NEED_SPECIALIST: 'Vui lòng chọn chuyên viên phụ trách trước khi tiếp tục',
    SPECIALIST_BUSY: 'Chuyên viên đã kín lịch vào khung giờ này, vui lòng chọn khung giờ khác hoặc đổi chuyên viên',
    PAST_TIME: 'Không thể đặt lịch vào ngày giờ trong quá khứ, vui lòng chọn thời điểm khác',
    OUT_OF_HOURS: 'Khung giờ không hợp lệ: Salon chỉ phục vụ từ 08:00 đến 22:00 (dịch vụ phải hoàn tất trước giờ đóng cửa)',
    NO_REVIEWS: 'Chưa có đánh giá cập nhật',
    NO_IMAGES: 'Chưa có hình ảnh cập nhật',
    NO_BOOKINGS: 'Bạn chưa có lịch hẹn nào',
    NO_SPECIALIST_MATCH: 'Không tìm thấy chuyên viên phù hợp với bộ lọc',
    FEEDBACK_THANKS: 'Cảm ơn bạn đã gửi phản hồi',
    LOGIN_REQUIRED: 'Vui lòng đăng nhập để sử dụng chức năng này',
    STORAGE_FAILED: 'Không thể lưu dữ liệu vào trình duyệt. Vui lòng kiểm tra bộ nhớ hoặc chế độ riêng tư.'
  });

  const FALLBACK_IMAGE = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2C2A27"/><stop offset="1" stop-color="#1C1B19"/></linearGradient></defs>' +
    '<rect width="800" height="600" fill="url(#g)"/>' +
    '<circle cx="400" cy="270" r="70" fill="none" stroke="#C9A54C" stroke-width="3"/>' +
    '<text x="400" y="290" text-anchor="middle" font-family="Georgia,serif" font-size="56" fill="#C9A54C">S344</text>' +
    '<text x="400" y="390" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="#E6CF8F">Chưa có hình ảnh cập nhật</text>' +
    '</svg>'
  );

  /* ==================================================================
   * Tiện ích chung
   * ================================================================== */
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function formatCurrency(amount) {
    const value = Number(amount) || 0;
    return value.toLocaleString('vi-VN') + ' ₫';
  }

  function formatDuration(minutes) {
    const total = Number(minutes) || 0;
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    if (!hours) return rest + ' phút';
    return rest ? hours + ' giờ ' + rest + ' phút' : hours + ' giờ';
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function toISODate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function addDays(date, days) {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() + days);
    return result;
  }

  function parseISODate(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) return null;
    return date;
  }

  function timeToMinutes(time) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(time || ''));
    if (!match) return NaN;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return NaN;
    return hours * 60 + minutes;
  }

  function minutesToTime(total) {
    return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
  }

  const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  function formatDateVN(iso) {
    const date = parseISODate(iso);
    if (!date) return String(iso || '');
    return WEEKDAYS[date.getDay()] + ', ' + pad2(date.getDate()) + '/' + pad2(date.getMonth() + 1) + '/' + date.getFullYear();
  }

  function formatDateTimeVN(isoString) {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ' · ' + pad2(date.getDate()) + '/' + pad2(date.getMonth() + 1) + '/' + date.getFullYear();
  }

  function nowMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }

  function renderStars(rating, extraClass) {
    const rounded = Math.round(Number(rating) || 0);
    let html = '<span class="stars ' + (extraClass || '') + '" aria-label="' + (Number(rating) || 0).toFixed(1) + ' trên 5 sao">';
    for (let i = 1; i <= 5; i++) {
      html += '<span class="' + (i <= rounded ? 'star-filled' : 'star-empty') + '">★</span>';
    }
    return html + '</span>';
  }

  function imageTag(src, alt, className) {
    const safeSrc = src ? escapeHtml(src) : FALLBACK_IMAGE;
    return '<img src="' + safeSrc + '" alt="' + escapeHtml(alt) + '" class="' + (className || '') + '" loading="lazy" referrerpolicy="no-referrer">';
  }

  function emptyState(icon, title, description, actionHtml) {
    return (
      '<div class="empty-state">' +
      '<div class="empty-state-icon">' + icon + '</div>' +
      '<h3 class="font-display text-2xl text-charcoal">' + escapeHtml(title) + '</h3>' +
      (description ? '<p class="text-charcoal-soft mt-2 max-w-md mx-auto">' + escapeHtml(description) + '</p>' : '') +
      (actionHtml ? '<div class="mt-6">' + actionHtml + '</div>' : '') +
      '</div>'
    );
  }

  function pageHeader(eyebrow, title, subtitle) {
    return (
      '<div class="mb-8">' +
      '<p class="section-eyebrow">' + escapeHtml(eyebrow) + '</p>' +
      '<h1 class="section-title">' + escapeHtml(title) + '</h1>' +
      '<div class="gold-divider"></div>' +
      (subtitle ? '<p class="text-charcoal-soft max-w-3xl">' + subtitle + '</p>' : '') +
      '</div>'
    );
  }

  /* ==================================================================
   * Tầng truy vấn dữ liệu
   * ================================================================== */
  const Store = {
    salons() { return S344DB.read(KEYS.SALONS, []).filter(Boolean); },
    services() { return S344DB.read(KEYS.SERVICES, []).filter(Boolean); },
    specialists() { return S344DB.read(KEYS.SPECIALISTS, []).filter(Boolean); },
    products() { return S344DB.read(KEYS.PRODUCTS, []).filter(Boolean); },
    bookings() { return S344DB.read(KEYS.BOOKINGS, []).filter(b => b && typeof b === 'object' && b.id); },
    reviews() { return S344DB.read(KEYS.REVIEWS, []).filter(r => r && typeof r === 'object' && r.id); },
    team() { return S344DB.read(KEYS.TEAM, []).filter(Boolean); },

    salonById(id) {
      return this.salons().find(s => s.id === id) || null;
    },
    servicesBySalon(salonId) {
      return this.services().filter(s => Array.isArray(s.salonIds) && s.salonIds.includes(salonId));
    },
    specialistsBySalon(salonId) {
      return this.specialists().filter(s => s.salonId === salonId);
    },
    visibleReviews() {
      return this.reviews().filter(r => r.isVisible !== false);
    },
    reviewsBySalon(salonId) {
      return this.visibleReviews()
        .filter(r => r.salonId === salonId)
        .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    },
    specialistStats(specialist, reviewPool) {
      const pool = reviewPool || this.visibleReviews();
      const own = pool.filter(r => r.specialistId === specialist.id);
      const baseCount = Number(specialist.baseReviewCount) || 0;
      const baseRating = Number(specialist.baseRating) || 0;
      const total = baseRating * baseCount + own.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
      const count = baseCount + own.length;
      return { average: count ? total / count : 0, count: count, newReviews: own.length };
    },
    salonStats(salonId) {
      const specialists = this.specialistsBySalon(salonId);
      const pool = this.visibleReviews();
      let total = 0;
      let count = 0;
      specialists.forEach(sp => {
        const stats = this.specialistStats(sp, pool);
        total += stats.average * stats.count;
        count += stats.count;
      });
      return { average: count ? total / count : 0, count: count };
    },
    userBookings(userId) {
      return this.bookings()
        .filter(b => b.userId === userId)
        .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    },
    saveBookings(list) { return S344DB.write(KEYS.BOOKINGS, list); },
    saveReviews(list) { return S344DB.write(KEYS.REVIEWS, list); }
  };

  /* ==================================================================
   * Toast, Modal, Alert
   * ================================================================== */
  const UI = {
    toast(type, message, duration) {
      const container = $('#toast-container');
      if (!container) return;
      const icons = { success: '✓', error: '!', warning: '⚠', info: 'i' };
      const toast = document.createElement('div');
      toast.className = 'toast toast-' + (icons[type] ? type : 'info');
      toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
      toast.innerHTML =
        '<span class="toast-icon">' + (icons[type] || 'i') + '</span>' +
        '<span class="toast-message">' + escapeHtml(message) + '</span>' +
        '<button type="button" class="toast-close" aria-label="Đóng">×</button>';
      container.appendChild(toast);
      const remove = () => {
        toast.classList.add('toast-leave');
        setTimeout(() => toast.remove(), 280);
      };
      toast.querySelector('.toast-close').addEventListener('click', remove);
      setTimeout(remove, duration || 4200);
    },

    openModal(config) {
      const root = $('#modal-root');
      if (!root) return;
      const cfg = config || {};
      $('#modal-title').textContent = cfg.title || '';
      $('#modal-body').innerHTML = cfg.body || '';
      const actions = $('#modal-actions');
      actions.innerHTML = '';
      const list = Array.isArray(cfg.actions) && cfg.actions.length ? cfg.actions : [{ label: 'Đóng', variant: 'outline' }];
      list.forEach(action => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-' + (action.variant || 'outline');
        button.textContent = action.label;
        button.addEventListener('click', () => {
          let keepOpen = false;
          if (typeof action.onClick === 'function') {
            try {
              keepOpen = action.onClick() === false;
            } catch (error) {
              console.error('[S344] Lỗi xử lý hành động modal.', error);
            }
          }
          if (!keepOpen) UI.closeModal();
        });
        actions.appendChild(button);
      });
      root.classList.remove('hidden');
      root.classList.add('is-open');
      document.body.classList.add('overflow-hidden');
      const firstButton = actions.querySelector('button');
      if (firstButton) firstButton.focus();
    },

    closeModal() {
      const root = $('#modal-root');
      if (!root) return;
      root.classList.remove('is-open');
      root.classList.add('hidden');
      document.body.classList.remove('overflow-hidden');
    },

    setAlert(element, type, message, options) {
      if (!element) return;
      const opts = options || {};
      if (!message || (Array.isArray(message) && !message.length)) {
        element.className = 'hidden';
        element.innerHTML = '';
        return;
      }
      const icons = { success: '✓', error: '!', warning: '⚠', info: 'i' };
      let content;
      if (Array.isArray(message)) {
        content = '<ul class="list-disc pl-4 space-y-0.5">' + message.map(m => '<li>' + escapeHtml(m) + '</li>').join('') + '</ul>';
      } else {
        content = opts.html ? message : escapeHtml(message);
      }
      element.className = 'alert alert-' + type;
      element.innerHTML = '<span class="alert-icon">' + (icons[type] || 'i') + '</span><div class="flex-1">' + content + '</div>';
      if (type === 'error' || type === 'warning') {
        element.classList.remove('shake');
        void element.offsetWidth;
        element.classList.add('shake');
      }
    }
  };

  /* ==================================================================
   * Phiên đặt lịch hiện tại (Booking Draft – SessionStorage)
   * ================================================================== */
  const Draft = {
    read() {
      const session = S344Auth.getCurrentSession();
      if (!session) return null;
      const draft = S344DB.readSession(SKEYS.BOOKING_DRAFT, null);
      if (!draft || typeof draft !== 'object' || draft.userId !== session.userId) return null;
      draft.serviceIds = Array.isArray(draft.serviceIds) ? draft.serviceIds : [];
      draft.products = draft.products && typeof draft.products === 'object' && !Array.isArray(draft.products) ? draft.products : {};
      return draft;
    },
    write(draft) {
      draft.updatedAt = new Date().toISOString();
      return S344DB.writeSession(SKEYS.BOOKING_DRAFT, draft);
    },
    start(salonId, specialistId) {
      const session = S344Auth.getCurrentSession();
      if (!session) return null;
      const draft = {
        userId: session.userId,
        salonId: salonId,
        serviceIds: [],
        specialistId: specialistId || null,
        products: {},
        date: null,
        time: null
      };
      this.write(draft);
      return draft;
    },
    clear() {
      S344DB.removeSession(SKEYS.BOOKING_DRAFT);
    }
  };

  function computeCart(draft) {
    const salon = Store.salonById(draft.salonId);
    const services = Store.servicesBySalon(draft.salonId).filter(s => draft.serviceIds.includes(s.id));
    const specialist = Store.specialistsBySalon(draft.salonId).find(s => s.id === draft.specialistId) || null;
    const catalog = Store.products();
    const products = Object.keys(draft.products).map(id => {
      const product = catalog.find(p => p.id === id);
      const quantity = Math.max(0, Math.min(MAX_PRODUCT_QTY, parseInt(draft.products[id], 10) || 0));
      if (!product || quantity <= 0) return null;
      return { id: product.id, name: product.name, price: product.price, image: product.image, quantity: quantity, subtotal: product.price * quantity };
    }).filter(Boolean);
    const totalDuration = services.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
    const serviceTotal = services.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
    const productTotal = products.reduce((sum, p) => sum + p.subtotal, 0);
    return {
      salon: salon,
      services: services,
      specialist: specialist,
      products: products,
      totalDuration: totalDuration,
      serviceTotal: serviceTotal,
      productTotal: productTotal,
      totalAmount: serviceTotal + productTotal
    };
  }

  function stepper(activeStep) {
    const steps = ['Dịch vụ & Sản phẩm', 'Ngày & Giờ hẹn', 'Hoàn tất'];
    return (
      '<ol class="stepper mb-8">' +
      steps.map((label, index) => {
        const number = index + 1;
        const state = number < activeStep ? 'is-done' : number === activeStep ? 'is-active' : '';
        return '<li class="stepper-item ' + state + '"><span class="stepper-dot">' + (number < activeStep ? '✓' : number) + '</span><span class="stepper-label">' + label + '</span></li>';
      }).join('') +
      '</ol>'
    );
  }

  function cartSummaryHtml(cart, options) {
    const opts = options || {};
    const servicesHtml = cart.services.length
      ? cart.services.map(s =>
        '<li class="flex justify-between gap-3"><span>' + escapeHtml(s.name) + ' <span class="text-xs text-charcoal-soft">(' + formatDuration(s.duration) + ')</span></span><span class="font-medium whitespace-nowrap">' + formatCurrency(s.price) + '</span></li>'
      ).join('')
      : '<li class="text-charcoal-soft italic">Chưa chọn dịch vụ nào</li>';
    const productsHtml = cart.products.length
      ? cart.products.map(p =>
        '<li class="flex justify-between gap-3"><span>' + escapeHtml(p.name) + ' <span class="text-xs text-charcoal-soft">× ' + p.quantity + '</span></span><span class="font-medium whitespace-nowrap">' + formatCurrency(p.subtotal) + '</span></li>'
      ).join('')
      : '<li class="text-charcoal-soft italic">Không chọn sản phẩm (tùy chọn)</li>';
    const scheduleHtml = opts.showSchedule
      ? '<div class="summary-block"><p class="summary-label">Ngày giờ hẹn</p><p class="font-medium" id="summary-schedule">' +
      (opts.date && opts.time
        ? escapeHtml(formatDateVN(opts.date)) + ' · ' + escapeHtml(opts.time) + ' – ' + minutesToTime(timeToMinutes(opts.time) + cart.totalDuration)
        : '<span class="text-charcoal-soft italic">Chưa chọn khung giờ</span>') +
      '</p></div>'
      : '';

    return (
      '<div class="summary-block"><p class="summary-label">Chi nhánh</p><p class="font-display text-lg text-charcoal">' + escapeHtml(cart.salon ? cart.salon.name : '') + '</p></div>' +
      '<div class="summary-block"><p class="summary-label">Dịch vụ làm đẹp</p><ul class="space-y-1.5 text-sm">' + servicesHtml + '</ul></div>' +
      '<div class="summary-block"><p class="summary-label">Chuyên viên phụ trách</p><p class="text-sm">' +
      (cart.specialist ? escapeHtml(cart.specialist.name) + ' <span class="text-charcoal-soft">· ' + escapeHtml(cart.specialist.specialty) + '</span>' : '<span class="text-charcoal-soft italic">Chưa chọn chuyên viên</span>') +
      '</p></div>' +
      '<div class="summary-block"><p class="summary-label">Sản phẩm E-commerce (nhận & thanh toán tại quầy)</p><ul class="space-y-1.5 text-sm">' + productsHtml + '</ul></div>' +
      scheduleHtml +
      '<div class="summary-totals">' +
      '<div class="flex justify-between text-sm"><span>Tổng thời lượng dự kiến</span><strong id="summary-duration">' + cart.totalDuration + ' phút' + (cart.totalDuration >= 60 ? ' (' + formatDuration(cart.totalDuration) + ')' : '') + '</strong></div>' +
      '<div class="flex justify-between text-sm"><span>Tiền dịch vụ</span><span>' + formatCurrency(cart.serviceTotal) + '</span></div>' +
      '<div class="flex justify-between text-sm"><span>Tiền sản phẩm</span><span>' + formatCurrency(cart.productTotal) + '</span></div>' +
      '<div class="flex justify-between items-end pt-3 mt-2 border-t border-gold/30"><span class="font-semibold">Tạm tính</span><span class="text-2xl font-display text-gold-dark" id="summary-total">' + formatCurrency(cart.totalAmount) + '</span></div>' +
      '</div>'
    );
  }

  /* ==================================================================
   * HR-3: Danh sách Salon
   * ================================================================== */
  function renderSalonList() {
    const container = $('#salon-list');
    const salons = Store.salons();
    const session = S344Auth.getCurrentSession();
    const greeting = $('#salons-greeting');
    if (greeting) {
      greeting.textContent = session
        ? 'Xin chào ' + session.fullName + ', hãy chọn chi nhánh để bắt đầu hành trình làm đẹp của bạn.'
        : 'Khám phá hệ thống chi nhánh S344 – đăng nhập để đặt lịch chỉ trong vài bước.';
    }
    if (!salons.length) {
      container.innerHTML = emptyState('🏛', 'Chưa có chi nhánh Salon nào', 'Dữ liệu chi nhánh đang trống. Vui lòng nhấn "Khôi phục dữ liệu gốc" ở chân trang.');
      return;
    }
    container.innerHTML = salons.map((salon, index) => {
      const stats = Store.salonStats(salon.id);
      const services = Store.servicesBySalon(salon.id);
      const specialists = Store.specialistsBySalon(salon.id);
      const reviewCount = Store.reviewsBySalon(salon.id).length;
      return (
        '<article class="card-lux card-hover overflow-hidden flex flex-col" style="animation-delay:' + (index * 80) + 'ms">' +
        '<div class="relative h-56 overflow-hidden img-zoom">' +
        imageTag(salon.coverImage, salon.name, 'w-full h-full object-cover') +
        '<div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"></div>' +
        '<span class="badge badge-gold absolute top-4 left-4">' + escapeHtml(salon.city || '') + '</span>' +
        '<div class="absolute bottom-4 left-4 right-4 text-white">' +
        '<p class="text-xs uppercase tracking-[0.25em] text-gold-light">' + escapeHtml(salon.shortName || '') + '</p>' +
        '<h3 class="font-display text-2xl leading-tight">' + escapeHtml(salon.name) + '</h3>' +
        '</div></div>' +
        '<div class="p-6 flex flex-col gap-4 flex-1">' +
        '<p class="text-sm text-charcoal-soft flex gap-2"><span class="text-gold">⌖</span><span>' + escapeHtml(salon.address) + '</span></p>' +
        '<div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">' +
        '<span class="flex items-center gap-1.5">' + renderStars(stats.average) + '<strong>' + stats.average.toFixed(1) + '</strong></span>' +
        '<span class="text-charcoal-soft">🕗 ' + escapeHtml(salon.openTime) + ' – ' + escapeHtml(salon.closeTime) + '</span>' +
        '</div>' +
        '<div class="grid grid-cols-3 gap-2 text-center">' +
        '<div class="stat-chip"><strong>' + services.length + '</strong><span>Dịch vụ</span></div>' +
        '<div class="stat-chip"><strong>' + specialists.length + '</strong><span>Chuyên viên</span></div>' +
        '<div class="stat-chip"><strong>' + reviewCount + '</strong><span>Đánh giá</span></div>' +
        '</div>' +
        '<div class="mt-auto flex gap-3 pt-2">' +
        '<a href="#salon/' + encodeURIComponent(salon.id) + '" class="btn btn-outline flex-1">Xem chi tiết</a>' +
        '<a href="#start-booking/' + encodeURIComponent(salon.id) + '" class="btn btn-gold flex-1">Đặt lịch ngay</a>' +
        '</div></div></article>'
      );
    }).join('');
  }

  /* ==================================================================
   * HR-3: Chi tiết Salon (4 khu vực bắt buộc – AC 3.1)
   * ================================================================== */
  function renderSalonDetail(params) {
    const container = $('#salon-detail-content');
    const salon = Store.salonById(params[0]);
    if (!salon) {
      container.innerHTML = '<div class="max-w-7xl mx-auto px-4 py-16">' +
        emptyState('🔍', 'Không tìm thấy chi nhánh Salon', 'Chi nhánh bạn yêu cầu không tồn tại hoặc đã bị gỡ khỏi hệ thống.', '<a href="#salons" class="btn btn-gold">Quay lại danh sách Salon</a>') +
        '</div>';
      return;
    }

    const services = Store.servicesBySalon(salon.id);
    const facilities = Array.isArray(salon.facilities) ? salon.facilities : [];
    const reviews = Store.reviewsBySalon(salon.id);
    const specialists = Store.specialistsBySalon(salon.id);
    const stats = Store.salonStats(salon.id);
    const pool = Store.visibleReviews();

    const highlights = (salon.highlights || []).map(h => '<li class="flex gap-2"><span class="text-gold">✦</span>' + escapeHtml(h) + '</li>').join('');

    const servicesHtml = services.length
      ? '<div class="overflow-x-auto"><table class="table-lux"><thead><tr><th>Dịch vụ</th><th>Lĩnh vực</th><th class="text-center">Thời lượng</th><th class="text-right">Giá</th></tr></thead><tbody>' +
      services.map(s =>
        '<tr><td><p class="font-semibold text-charcoal">' + escapeHtml(s.name) + '</p><p class="text-xs text-charcoal-soft mt-0.5">' + escapeHtml(s.description || '') + '</p></td>' +
        '<td><span class="badge badge-cream">' + escapeHtml(s.category) + '</span></td>' +
        '<td class="text-center whitespace-nowrap">' + s.duration + ' phút</td>' +
        '<td class="text-right font-semibold text-gold-dark whitespace-nowrap">' + formatCurrency(s.price) + '</td></tr>'
      ).join('') +
      '</tbody></table></div>'
      : '<p class="empty-inline">Chi nhánh chưa cập nhật danh mục dịch vụ.</p>';

    const facilitiesHtml = facilities.length
      ? '<div class="grid sm:grid-cols-2 gap-5">' +
      facilities.map(f =>
        '<figure class="facility-card">' +
        (f.image
          ? '<div class="h-48 overflow-hidden img-zoom">' + imageTag(f.image, f.name, 'w-full h-full object-cover') + '</div>'
          : '<div class="h-48 flex items-center justify-center bg-charcoal text-gold-light text-sm">' + MSG.NO_IMAGES + '</div>') +
        '<figcaption class="p-4"><p class="font-display text-lg text-charcoal">' + escapeHtml(f.name) + '</p><p class="text-sm text-charcoal-soft mt-1">' + escapeHtml(f.description || '') + '</p></figcaption>' +
        '</figure>'
      ).join('') + '</div>'
      : '<p class="empty-inline">' + MSG.NO_IMAGES + '</p>';

    const reviewsHtml = reviews.length
      ? '<div class="space-y-4">' + reviews.map(r =>
        '<article class="review-card">' +
        '<div class="flex flex-wrap items-start justify-between gap-2">' +
        '<div class="flex items-center gap-3"><div class="avatar-initial">' + escapeHtml((r.customerName || '?').trim().split(' ').pop().charAt(0).toUpperCase()) + '</div>' +
        '<div><p class="font-semibold text-charcoal">' + escapeHtml(r.customerName) + '</p><p class="text-xs text-charcoal-soft">' + escapeHtml(formatDateTimeVN(r.createdAt)) + '</p></div></div>' +
        renderStars(r.rating) +
        '</div>' +
        '<p class="mt-3 text-sm text-charcoal-soft leading-relaxed">“' + escapeHtml(r.comment) + '”</p>' +
        '<p class="mt-3 text-xs"><span class="badge badge-gold">Chuyên viên: ' + escapeHtml(r.specialistName) + '</span>' +
        (Array.isArray(r.serviceNames) && r.serviceNames.length ? ' <span class="text-charcoal-soft ml-1">· ' + escapeHtml(r.serviceNames.join(', ')) + '</span>' : '') +
        '</p></article>'
      ).join('') + '</div>'
      : '<p class="empty-inline">' + MSG.NO_REVIEWS + '</p>';

    const specialistsHtml = specialists.length
      ? specialists.map(sp => {
        const spStats = Store.specialistStats(sp, pool);
        return '<div class="flex items-center gap-3 p-3 rounded-xl bg-cream border border-gold/20">' +
          imageTag(sp.avatar, sp.name, 'w-12 h-12 rounded-full object-cover ring-2 ring-gold/50') +
          '<div class="min-w-0"><p class="font-semibold text-charcoal truncate">' + escapeHtml(sp.name) + '</p>' +
          '<p class="text-xs text-charcoal-soft">' + escapeHtml(sp.specialty) + ' · ★ ' + spStats.average.toFixed(1) + '</p></div></div>';
      }).join('')
      : '<p class="empty-inline">Chi nhánh chưa cập nhật chuyên viên.</p>';

    container.innerHTML =
      '<div class="relative h-[360px] sm:h-[420px] overflow-hidden">' +
      imageTag(salon.coverImage, salon.name, 'absolute inset-0 w-full h-full object-cover') +
      '<div class="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/60 to-charcoal/10"></div>' +
      '<div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end pb-10 text-white">' +
      '<a href="#salons" class="text-gold-light text-sm mb-4 hover:text-white transition">← Tất cả chi nhánh</a>' +
      '<p class="text-xs uppercase tracking-[0.3em] text-gold-light">' + escapeHtml(salon.shortName || '') + '</p>' +
      '<h1 class="font-display text-3xl sm:text-5xl mt-2">' + escapeHtml(salon.name) + '</h1>' +
      '<div class="flex flex-wrap items-center gap-4 mt-4 text-sm text-white/85">' +
      '<span class="flex items-center gap-1.5">' + renderStars(stats.average) + ' ' + stats.average.toFixed(1) + ' (' + stats.count + ' lượt)</span>' +
      '<span>🕗 ' + escapeHtml(salon.openTime) + ' – ' + escapeHtml(salon.closeTime) + '</span>' +
      '<span>☎ ' + escapeHtml(salon.phone) + '</span>' +
      '</div>' +
      '<div class="mt-6"><button type="button" class="btn btn-gold btn-lg" data-action="book-salon" data-salon="' + escapeHtml(salon.id) + '">Đặt lịch tại Salon này</button></div>' +
      '</div></div>' +

      '<div class="sticky top-20 z-30 bg-cream/95 backdrop-blur border-b border-gold/20">' +
      '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-2 overflow-x-auto py-3 text-sm">' +
      '<button type="button" class="chip" data-scroll-to="sec-intro">1. Giới thiệu & Địa chỉ</button>' +
      '<button type="button" class="chip" data-scroll-to="sec-services">2. Dịch vụ & Bảng giá</button>' +
      '<button type="button" class="chip" data-scroll-to="sec-facilities">3. Cơ sở vật chất</button>' +
      '<button type="button" class="chip" data-scroll-to="sec-reviews">4. Đánh giá (' + reviews.length + ')</button>' +
      '</div></div>' +

      '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-3 gap-8">' +
      '<div class="lg:col-span-2 space-y-8">' +

      '<section id="sec-intro" class="card-lux p-6 sm:p-8 scroll-mt-40">' +
      '<p class="section-eyebrow">Khu vực 1</p><h2 class="section-subtitle">Giới thiệu chung & Địa chỉ</h2>' +
      '<p class="text-charcoal-soft leading-relaxed mt-3">' + escapeHtml(salon.description || 'Chi nhánh chưa cập nhật phần giới thiệu.') + '</p>' +
      '<div class="grid sm:grid-cols-2 gap-4 mt-6 text-sm">' +
      '<div class="info-tile"><span class="info-tile-label">Địa chỉ</span><span>' + escapeHtml(salon.address) + '</span>' +
      '<a class="text-gold-dark underline underline-offset-2 mt-1 inline-block" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(salon.address) + '">Xem bản đồ ↗</a></div>' +
      '<div class="info-tile"><span class="info-tile-label">Giờ mở cửa</span><span>' + escapeHtml(salon.openTime) + ' – ' + escapeHtml(salon.closeTime) + ' (tất cả các ngày)</span>' +
      '<span class="info-tile-label mt-3">Quầy lễ tân</span><span>' + escapeHtml(salon.phone) + '</span></div>' +
      '</div>' +
      (highlights ? '<ul class="grid sm:grid-cols-2 gap-2 mt-6 text-sm">' + highlights + '</ul>' : '') +
      '</section>' +

      '<section id="sec-services" class="card-lux p-6 sm:p-8 scroll-mt-40">' +
      '<p class="section-eyebrow">Khu vực 2</p><h2 class="section-subtitle">Danh mục dịch vụ & Bảng giá</h2>' +
      '<div class="mt-5">' + servicesHtml + '</div></section>' +

      '<section id="sec-facilities" class="card-lux p-6 sm:p-8 scroll-mt-40">' +
      '<p class="section-eyebrow">Khu vực 3</p><h2 class="section-subtitle">Hình ảnh & Cơ sở vật chất</h2>' +
      '<div class="mt-5">' + facilitiesHtml + '</div></section>' +

      '<section id="sec-reviews" class="card-lux p-6 sm:p-8 scroll-mt-40">' +
      '<div class="flex flex-wrap items-end justify-between gap-3"><div><p class="section-eyebrow">Khu vực 4</p><h2 class="section-subtitle">Đánh giá của khách hàng về chuyên viên</h2></div>' +
      '<a href="#feedback" class="text-sm text-gold-dark underline underline-offset-4">Gửi phản hồi của bạn →</a></div>' +
      '<div class="mt-5">' + reviewsHtml + '</div></section>' +

      '</div>' +
      '<aside class="space-y-6"><div class="card-lux p-6 lg:sticky lg:top-40">' +
      '<p class="section-eyebrow">Đội ngũ tại chi nhánh</p><h3 class="font-display text-xl text-charcoal mb-4">Chuyên viên phụ trách</h3>' +
      '<div class="space-y-3">' + specialistsHtml + '</div>' +
      '<button type="button" class="btn btn-gold w-full mt-6" data-action="book-salon" data-salon="' + escapeHtml(salon.id) + '">Đặt lịch tại Salon này</button>' +
      '<p class="text-xs text-charcoal-soft mt-3 text-center">Thanh toán dịch vụ & sản phẩm trực tiếp tại quầy.</p>' +
      '</div></aside>' +
      '</div>';
  }

  /** AC 3.2: lưu mã Salon vào phiên đặt lịch hiện tại và chuyển sang HR-4. */
  function startBookingAction(params) {
    const salon = Store.salonById(params[0]);
    if (!salon) {
      UI.toast('error', 'Không tìm thấy chi nhánh Salon để đặt lịch.');
      location.replace('#salons');
      return;
    }
    let specialistId = null;
    if (params[1]) {
      const specialist = Store.specialistsBySalon(salon.id).find(s => s.id === params[1]);
      if (specialist) specialistId = specialist.id;
    }
    const existing = Draft.read();
    if (existing && existing.salonId === salon.id && !specialistId) {
      location.replace('#booking-config');
      return;
    }
    Draft.start(salon.id, specialistId);
    location.replace('#booking-config');
  }

  /* ==================================================================
   * HR-4: Cấu hình đặt lịch & E-commerce
   * ================================================================== */
  function renderBookingConfig() {
    const container = $('#booking-config-content');
    const draft = Draft.read();
    if (!draft || !Store.salonById(draft.salonId)) {
      UI.toast('info', 'Vui lòng chọn chi nhánh Salon trước khi đặt lịch.');
      location.replace('#salons');
      return;
    }
    const salon = Store.salonById(draft.salonId);
    const services = Store.servicesBySalon(salon.id);
    const specialists = Store.specialistsBySalon(salon.id);
    const products = Store.products();
    const pool = Store.visibleReviews();

    const servicesHtml = services.length
      ? services.map(s => {
        const checked = draft.serviceIds.includes(s.id);
        return '<label class="select-card ' + (checked ? 'is-selected' : '') + '">' +
          '<input type="checkbox" class="sr-only" data-role="service" value="' + escapeHtml(s.id) + '"' + (checked ? ' checked' : '') + '>' +
          '<span class="select-check" aria-hidden="true">✓</span>' +
          '<span class="flex-1 min-w-0"><span class="flex flex-wrap items-center gap-2"><span class="font-semibold text-charcoal">' + escapeHtml(s.name) + '</span><span class="badge badge-cream">' + escapeHtml(s.category) + '</span></span>' +
          '<span class="block text-xs text-charcoal-soft mt-1">' + escapeHtml(s.description || '') + '</span></span>' +
          '<span class="text-right shrink-0"><span class="block font-semibold text-gold-dark">' + formatCurrency(s.price) + '</span><span class="block text-xs text-charcoal-soft">' + s.duration + ' phút</span></span>' +
          '</label>';
      }).join('')
      : '<p class="empty-inline">Chi nhánh chưa cập nhật dịch vụ.</p>';

    const specialistsHtml = specialists.length
      ? specialists.map(sp => {
        const checked = draft.specialistId === sp.id;
        const stats = Store.specialistStats(sp, pool);
        return '<label class="select-card ' + (checked ? 'is-selected' : '') + '">' +
          '<input type="radio" name="booking-specialist" class="sr-only" data-role="specialist" value="' + escapeHtml(sp.id) + '"' + (checked ? ' checked' : '') + '>' +
          imageTag(sp.avatar, sp.name, 'w-14 h-14 rounded-full object-cover ring-2 ring-gold/40 shrink-0') +
          '<span class="flex-1 min-w-0"><span class="block font-semibold text-charcoal">' + escapeHtml(sp.name) + '</span>' +
          '<span class="block text-xs text-charcoal-soft">' + escapeHtml(sp.title || '') + ' · ' + escapeHtml(sp.specialty) + ' · ' + (sp.experienceYears || 0) + ' năm KN</span>' +
          '<span class="flex items-center gap-1 text-xs mt-1">' + renderStars(stats.average) + ' <strong>' + stats.average.toFixed(1) + '</strong></span></span>' +
          '<span class="select-radio" aria-hidden="true"></span>' +
          '</label>';
      }).join('')
      : '<p class="empty-inline">Chi nhánh chưa có chuyên viên.</p>';

    const productsHtml = products.length
      ? products.map(p => {
        const quantity = Math.max(0, parseInt(draft.products[p.id], 10) || 0);
        return '<div class="product-card ' + (quantity > 0 ? 'is-selected' : '') + '" data-product-card="' + escapeHtml(p.id) + '">' +
          '<div class="h-40 overflow-hidden rounded-t-2xl img-zoom">' + imageTag(p.image, p.name, 'w-full h-full object-cover') + '</div>' +
          '<div class="p-4 flex flex-col gap-2 flex-1">' +
          '<span class="badge badge-cream self-start">' + escapeHtml(p.category || 'Sản phẩm') + '</span>' +
          '<p class="font-semibold text-charcoal leading-snug">' + escapeHtml(p.name) + '</p>' +
          '<p class="text-xs text-charcoal-soft flex-1">' + escapeHtml(p.description || '') + '</p>' +
          '<div class="flex items-center justify-between mt-2">' +
          '<span class="font-semibold text-gold-dark">' + formatCurrency(p.price) + '</span>' +
          '<div class="qty-stepper">' +
          '<button type="button" data-action="qty-minus" data-product="' + escapeHtml(p.id) + '" aria-label="Giảm số lượng">−</button>' +
          '<span data-qty-for="' + escapeHtml(p.id) + '">' + quantity + '</span>' +
          '<button type="button" data-action="qty-plus" data-product="' + escapeHtml(p.id) + '" aria-label="Tăng số lượng">+</button>' +
          '</div></div></div></div>';
      }).join('')
      : '<p class="empty-inline">Chưa có sản phẩm E-commerce.</p>';

    container.innerHTML =
      '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">' +
      stepper(1) +
      pageHeader('Bước 1/2 · HR-4', 'Chọn dịch vụ, chuyên viên & sản phẩm',
        'Chi nhánh: <strong class="text-charcoal">' + escapeHtml(salon.name) + '</strong> · <a href="#salons" class="text-gold-dark underline underline-offset-2">Đổi chi nhánh</a>') +
      '<div class="grid lg:grid-cols-3 gap-8">' +
      '<div class="lg:col-span-2 space-y-8">' +
      '<section class="card-lux p-6"><div class="flex items-center justify-between mb-4"><h2 class="section-subtitle">1. Dịch vụ làm đẹp <span class="text-sm font-sans text-charcoal-soft">(chọn một hoặc nhiều)</span></h2></div>' +
      '<div class="space-y-3">' + servicesHtml + '</div></section>' +
      '<section class="card-lux p-6"><h2 class="section-subtitle mb-4">2. Chuyên viên phụ trách</h2><div class="grid sm:grid-cols-2 gap-3">' + specialistsHtml + '</div></section>' +
      '<section class="card-lux p-6"><h2 class="section-subtitle">3. Sản phẩm chăm sóc sắc đẹp <span class="text-sm font-sans text-charcoal-soft">(tùy chọn)</span></h2>' +
      '<p class="text-sm text-charcoal-soft mt-1 mb-5">Sản phẩm được chuẩn bị sẵn – bạn nhận hàng và thanh toán tại quầy lễ tân khi đến Salon.</p>' +
      '<div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">' + productsHtml + '</div></section>' +
      '</div>' +
      '<aside><div class="card-lux p-6 lg:sticky lg:top-28">' +
      '<h2 class="font-display text-2xl text-charcoal mb-4">Giỏ đặt lịch</h2>' +
      '<div id="config-summary" class="space-y-4"></div>' +
      '<div id="config-error" class="hidden"></div>' +
      '<button type="button" id="btn-continue-time" class="btn btn-gold btn-lg w-full mt-5">Tiếp tục chọn giờ →</button>' +
      '</div></aside>' +
      '</div></div>';

    refreshConfigSummary();
  }

  function refreshConfigSummary() {
    const draft = Draft.read();
    const holder = $('#config-summary');
    if (!draft || !holder) return;
    holder.innerHTML = cartSummaryHtml(computeCart(draft));
  }

  function handleConfigChange(event) {
    const target = event.target;
    const role = target && target.getAttribute('data-role');
    if (role !== 'service' && role !== 'specialist') return;
    const draft = Draft.read();
    if (!draft) {
      location.replace('#salons');
      return;
    }
    if (role === 'service') {
      const id = target.value;
      draft.serviceIds = target.checked
        ? Array.from(new Set(draft.serviceIds.concat(id)))
        : draft.serviceIds.filter(x => x !== id);
      const card = target.closest('.select-card');
      if (card) card.classList.toggle('is-selected', target.checked);
    } else {
      draft.specialistId = target.value;
      $$('input[data-role="specialist"]').forEach(input => {
        const card = input.closest('.select-card');
        if (card) card.classList.toggle('is-selected', input.checked);
      });
    }
    draft.time = null;
    Draft.write(draft);
    refreshConfigSummary();
    const cart = computeCart(draft);
    if (cart.services.length && cart.specialist) UI.setAlert($('#config-error'), null, '');
  }

  function handleConfigClick(event) {
    const qtyButton = event.target.closest('[data-action="qty-plus"], [data-action="qty-minus"]');
    if (qtyButton) {
      const draft = Draft.read();
      if (!draft) return;
      const productId = qtyButton.getAttribute('data-product');
      const current = Math.max(0, parseInt(draft.products[productId], 10) || 0);
      const delta = qtyButton.getAttribute('data-action') === 'qty-plus' ? 1 : -1;
      const next = Math.max(0, Math.min(MAX_PRODUCT_QTY, current + delta));
      if (next === current && delta > 0) UI.toast('info', 'Mỗi sản phẩm được đặt tối đa ' + MAX_PRODUCT_QTY + ' đơn vị.');
      if (next > 0) draft.products[productId] = next;
      else delete draft.products[productId];
      Draft.write(draft);
      const qtyLabel = $('[data-qty-for="' + productId + '"]');
      if (qtyLabel) qtyLabel.textContent = next;
      const card = $('[data-product-card="' + productId + '"]');
      if (card) card.classList.toggle('is-selected', next > 0);
      refreshConfigSummary();
      return;
    }

    if (event.target.closest('#btn-continue-time')) {
      const draft = Draft.read();
      if (!draft) {
        location.replace('#salons');
        return;
      }
      const cart = computeCart(draft);
      const alertBox = $('#config-error');
      if (!cart.services.length) {
        UI.setAlert(alertBox, 'error', MSG.NEED_SERVICE);
        UI.toast('error', MSG.NEED_SERVICE);
        return;
      }
      if (!cart.specialist) {
        UI.setAlert(alertBox, 'error', MSG.NEED_SPECIALIST);
        UI.toast('error', MSG.NEED_SPECIALIST);
        return;
      }
      UI.setAlert(alertBox, null, '');
      navigate('#booking-time');
    }
  }

  /* ==================================================================
   * HR-5: Chọn ngày giờ & kiểm tra ràng buộc
   * ================================================================== */
  function findSpecialistConflict(specialistId, date, start, end, excludeBookingId) {
    return Store.bookings().find(b => {
      if (b.specialistId !== specialistId || b.date !== date) return false;
      if (b.status === 'cancelled' || b.id === excludeBookingId) return false;
      const bookedStart = timeToMinutes(b.time);
      if (isNaN(bookedStart)) return false;
      const bookedEnd = bookedStart + (Number(b.totalDuration) || SLOT_STEP_MINUTES);
      return start < bookedEnd && bookedStart < end;
    }) || null;
  }

  function validateSchedule(input) {
    const { date, time, duration, specialistId, salon } = input;
    if (!date || !parseISODate(date)) return { ok: false, code: 'E1', message: 'Vui lòng chọn ngày hẹn hợp lệ' };
    if (!time) return { ok: false, code: 'E1', message: 'Vui lòng chọn khung giờ hẹn' };
    const start = timeToMinutes(time);
    if (isNaN(start)) return { ok: false, code: 'E1', message: 'Giờ hẹn không hợp lệ' };
    const today = toISODate(new Date());
    if (date < today || (date === today && start <= nowMinutes())) {
      return { ok: false, code: 'E1', message: MSG.PAST_TIME };
    }
    if (date > toISODate(addDays(new Date(), MAX_ADVANCE_DAYS))) {
      return { ok: false, code: 'E1', message: 'Hệ thống chỉ nhận đặt lịch trước tối đa ' + MAX_ADVANCE_DAYS + ' ngày' };
    }
    const open = timeToMinutes((salon && salon.openTime) || '08:00');
    const close = timeToMinutes((salon && salon.closeTime) || '22:00');
    if (start < open || start + duration > close) {
      return { ok: false, code: 'E1', message: MSG.OUT_OF_HOURS };
    }
    const conflict = findSpecialistConflict(specialistId, date, start, start + duration);
    if (conflict) return { ok: false, code: 'E2', message: MSG.SPECIALIST_BUSY, conflict: conflict };
    return { ok: true };
  }

  function computeSlots(salon, date, duration, specialistId) {
    const open = timeToMinutes(salon.openTime || '08:00');
    const close = timeToMinutes(salon.closeTime || '22:00');
    const today = toISODate(new Date());
    const current = nowMinutes();
    const slots = [];
    for (let start = open; start + duration <= close; start += SLOT_STEP_MINUTES) {
      let status = 'available';
      if (date < today || (date === today && start <= current)) status = 'past';
      else if (findSpecialistConflict(specialistId, date, start, start + duration)) status = 'busy';
      slots.push({ time: minutesToTime(start), status: status });
    }
    return slots;
  }

  function loadTimeContext() {
    const draft = Draft.read();
    if (!draft) return null;
    const cart = computeCart(draft);
    if (!cart.salon || !cart.services.length || !cart.specialist) return null;
    return { draft: draft, cart: cart };
  }

  function renderBookingTime() {
    const container = $('#booking-time-content');
    const draft = Draft.read();
    if (!draft || !Store.salonById(draft.salonId)) {
      UI.toast('info', 'Vui lòng chọn chi nhánh Salon trước khi đặt lịch.');
      location.replace('#salons');
      return;
    }
    const cart = computeCart(draft);
    if (!cart.services.length || !cart.specialist) {
      UI.toast('error', !cart.services.length ? MSG.NEED_SERVICE : MSG.NEED_SPECIALIST);
      location.replace('#booking-config');
      return;
    }

    const today = toISODate(new Date());
    const maxDate = toISODate(addDays(new Date(), MAX_ADVANCE_DAYS));
    if (!draft.date || draft.date < today || draft.date > maxDate) {
      draft.date = today;
      draft.time = null;
      Draft.write(draft);
    }

    const chips = [];
    for (let i = 0; i < 7; i++) {
      const day = addDays(new Date(), i);
      const iso = toISODate(day);
      chips.push('<button type="button" class="date-chip" data-date-chip="' + iso + '">' +
        '<span class="text-[11px] uppercase tracking-wider">' + (i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : WEEKDAYS_SHORT[day.getDay()]) + '</span>' +
        '<span class="text-lg font-display">' + pad2(day.getDate()) + '/' + pad2(day.getMonth() + 1) + '</span></button>');
    }

    container.innerHTML =
      '<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">' +
      stepper(2) +
      pageHeader('Bước 2/2 · HR-5', 'Chọn ngày & khung giờ hẹn',
        'Khung giờ phục vụ <strong class="text-charcoal">' + escapeHtml(cart.salon.openTime) + ' – ' + escapeHtml(cart.salon.closeTime) + '</strong>. ' +
        'Hệ thống tự động khóa các khung giờ đã qua và khung giờ chuyên viên <strong class="text-charcoal">' + escapeHtml(cart.specialist.name) + '</strong> đã kín lịch.') +
      '<div class="grid lg:grid-cols-3 gap-8">' +
      '<div class="lg:col-span-2 space-y-6">' +
      '<section class="card-lux p-6">' +
      '<div class="flex flex-wrap items-end gap-4 justify-between">' +
      '<div><label for="booking-date" class="label-lux">Ngày hẹn</label>' +
      '<input type="date" id="booking-date" class="input-lux w-56" min="' + today + '" max="' + maxDate + '" value="' + escapeHtml(draft.date) + '"></div>' +
      '<p class="text-sm text-charcoal-soft" id="selected-date-label">' + escapeHtml(formatDateVN(draft.date)) + '</p>' +
      '</div>' +
      '<div class="flex gap-2 overflow-x-auto mt-5 pb-1">' + chips.join('') + '</div>' +
      '</section>' +
      '<section class="card-lux p-6">' +
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 class="section-subtitle">Khung giờ khả dụng</h2>' +
      '<div class="flex flex-wrap gap-3 text-xs text-charcoal-soft">' +
      '<span class="legend"><i class="legend-dot bg-white border border-gold/50"></i>Còn trống</span>' +
      '<span class="legend"><i class="legend-dot bg-gold"></i>Đang chọn</span>' +
      '<span class="legend"><i class="legend-dot bg-rose-200"></i>Kín lịch</span>' +
      '<span class="legend"><i class="legend-dot bg-stone-200"></i>Đã qua</span>' +
      '</div></div>' +
      '<p class="text-xs text-charcoal-soft mb-4">Tổng thời lượng ' + cart.totalDuration + ' phút – mỗi khung giờ hiển thị thời điểm bắt đầu, dịch vụ phải hoàn tất trước ' + escapeHtml(cart.salon.closeTime) + '.</p>' +
      '<div id="slot-grid" class="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2"></div>' +
      '<div class="mt-6 pt-5 border-t border-gold/20">' +
      '<label for="manual-time" class="label-lux">Hoặc nhập giờ mong muốn</label>' +
      '<div class="flex flex-wrap gap-3"><input type="time" id="manual-time" class="input-lux w-40" step="300">' +
      '<button type="button" id="btn-check-time" class="btn btn-outline">Kiểm tra & chọn giờ</button></div>' +
      '</div>' +
      '<div id="time-alert" class="hidden mt-5"></div>' +
      '</section>' +
      '</div>' +
      '<aside><div class="card-lux p-6 lg:sticky lg:top-28">' +
      '<h2 class="font-display text-2xl text-charcoal mb-4">Xác nhận lịch hẹn</h2>' +
      '<div id="time-summary" class="space-y-4"></div>' +
      '<button type="button" id="btn-confirm-booking" class="btn btn-gold btn-lg w-full mt-5">Xác nhận Đặt lịch</button>' +
      '<a href="#booking-config" class="btn btn-ghost w-full mt-2">← Quay lại chỉnh dịch vụ</a>' +
      '<p class="text-xs text-charcoal-soft mt-3 text-center">Thanh toán dịch vụ & sản phẩm tại quầy lễ tân.</p>' +
      '</div></aside>' +
      '</div></div>';

    refreshTimeView();
  }

  function refreshTimeView() {
    const context = loadTimeContext();
    if (!context) return;
    const { draft, cart } = context;

    if (draft.time) {
      const check = validateSchedule({ date: draft.date, time: draft.time, duration: cart.totalDuration, specialistId: cart.specialist.id, salon: cart.salon });
      if (!check.ok) {
        draft.time = null;
        Draft.write(draft);
      }
    }

    const slots = computeSlots(cart.salon, draft.date, cart.totalDuration, cart.specialist.id);
    const grid = $('#slot-grid');
    if (grid) {
      const available = slots.filter(s => s.status === 'available').length;
      grid.innerHTML = slots.length
        ? slots.map(slot => {
          const selected = slot.status === 'available' && slot.time === draft.time;
          const note = slot.status === 'busy' ? 'Kín lịch' : slot.status === 'past' ? 'Đã qua' : selected ? 'Đang chọn' : 'Còn trống';
          return '<button type="button" class="slot slot-' + (selected ? 'selected' : slot.status) + '" data-slot="' + slot.time + '" data-status="' + slot.status + '"' +
            (slot.status !== 'available' ? ' aria-disabled="true"' : '') + '>' +
            '<span class="font-semibold">' + slot.time + '</span><span class="slot-note">' + note + '</span></button>';
        }).join('') +
        (available === 0 ? '<p class="col-span-full text-sm text-rose-700 mt-2">Không còn khung giờ trống trong ngày này – vui lòng chọn ngày khác hoặc đổi chuyên viên.</p>' : '')
        : '<p class="col-span-full empty-inline">Tổng thời lượng dịch vụ vượt quá giờ mở cửa trong ngày.</p>';
    }

    const dateLabel = $('#selected-date-label');
    if (dateLabel) dateLabel.textContent = formatDateVN(draft.date);
    const dateInput = $('#booking-date');
    if (dateInput && dateInput.value !== draft.date) dateInput.value = draft.date;
    $$('[data-date-chip]').forEach(chip => chip.classList.toggle('is-active', chip.getAttribute('data-date-chip') === draft.date));

    const summary = $('#time-summary');
    if (summary) summary.innerHTML = cartSummaryHtml(cart, { showSchedule: true, date: draft.date, time: draft.time });
    const confirmButton = $('#btn-confirm-booking');
    if (confirmButton) confirmButton.disabled = !draft.time;
  }

  function changeBookingDate(value) {
    const context = loadTimeContext();
    if (!context) {
      location.replace('#booking-config');
      return;
    }
    const alertBox = $('#time-alert');
    const date = parseISODate(value);
    const today = toISODate(new Date());
    const maxDate = toISODate(addDays(new Date(), MAX_ADVANCE_DAYS));
    if (!date) {
      UI.setAlert(alertBox, 'error', 'Ngày hẹn không hợp lệ, vui lòng chọn lại.');
      refreshTimeView();
      return;
    }
    if (value < today) {
      UI.setAlert(alertBox, 'error', MSG.PAST_TIME);
      refreshTimeView();
      return;
    }
    if (value > maxDate) {
      UI.setAlert(alertBox, 'error', 'Hệ thống chỉ nhận đặt lịch trước tối đa ' + MAX_ADVANCE_DAYS + ' ngày');
      refreshTimeView();
      return;
    }
    context.draft.date = value;
    context.draft.time = null;
    Draft.write(context.draft);
    UI.setAlert(alertBox, null, '');
    refreshTimeView();
  }

  function selectTime(time, sourceLabel) {
    const context = loadTimeContext();
    if (!context) {
      location.replace('#booking-config');
      return;
    }
    const { draft, cart } = context;
    const alertBox = $('#time-alert');
    const result = validateSchedule({ date: draft.date, time: time, duration: cart.totalDuration, specialistId: cart.specialist.id, salon: cart.salon });
    if (!result.ok) {
      UI.setAlert(alertBox, result.code === 'E2' ? 'warning' : 'error', result.message);
      if (result.code === 'E2') UI.toast('warning', result.message);
      return;
    }
    draft.time = minutesToTime(timeToMinutes(time));
    Draft.write(draft);
    UI.setAlert(alertBox, 'success', (sourceLabel || 'Đã chọn') + ' khung giờ ' + draft.time + ' – ' +
      minutesToTime(timeToMinutes(draft.time) + cart.totalDuration) + ', ' + formatDateVN(draft.date) + '. Nhấn "Xác nhận Đặt lịch" để hoàn tất.');
    refreshTimeView();
  }

  function generateBookingId(existing) {
    const year = new Date().getFullYear();
    const used = new Set(existing.map(b => b.id));
    for (let attempt = 0; attempt < 200; attempt++) {
      const code = String(1000 + Math.floor(Math.random() * 9000));
      const id = 'BK-' + year + '-' + code;
      if (!used.has(id)) return id;
    }
    let sequence = 10000;
    while (used.has('BK-' + year + '-' + sequence)) sequence++;
    return 'BK-' + year + '-' + sequence;
  }

  let lastCreatedBookingId = null;

  function confirmBooking() {
    const button = $('#btn-confirm-booking');
    const alertBox = $('#time-alert');
    const session = S344Auth.getCurrentSession();
    if (!session) {
      UI.toast('warning', MSG.LOGIN_REQUIRED);
      navigate('#login');
      return;
    }
    const context = loadTimeContext();
    if (!context) {
      UI.toast('error', MSG.NEED_SERVICE);
      navigate('#booking-config');
      return;
    }
    const { draft, cart } = context;
    const result = validateSchedule({ date: draft.date, time: draft.time, duration: cart.totalDuration, specialistId: cart.specialist.id, salon: cart.salon });
    if (!result.ok) {
      UI.setAlert(alertBox, result.code === 'E2' ? 'warning' : 'error', result.message);
      refreshTimeView();
      return;
    }
    if (button) button.disabled = true;

    const user = S344Auth.getCurrentUser();
    const bookings = Store.bookings();
    const start = timeToMinutes(draft.time);
    const booking = {
      id: generateBookingId(bookings),
      userId: session.userId,
      customerName: user ? user.fullName : session.fullName,
      customerPhone: user ? user.phone : '',
      salonId: cart.salon.id,
      salonName: cart.salon.name,
      salonAddress: cart.salon.address,
      services: cart.services.map(s => ({ id: s.id, name: s.name, category: s.category, price: s.price, duration: s.duration })),
      specialistId: cart.specialist.id,
      specialistName: cart.specialist.name,
      products: cart.products.map(p => ({ id: p.id, name: p.name, price: p.price, quantity: p.quantity, subtotal: p.subtotal })),
      totalDuration: cart.totalDuration,
      serviceTotal: cart.serviceTotal,
      productTotal: cart.productTotal,
      totalAmount: cart.totalAmount,
      date: draft.date,
      time: draft.time,
      endTime: minutesToTime(start + cart.totalDuration),
      status: 'confirmed',
      paymentMethod: 'Thanh toán tại quầy',
      note: '',
      createdAt: new Date().toISOString()
    };
    bookings.push(booking);
    if (!Store.saveBookings(bookings)) {
      UI.setAlert(alertBox, 'error', MSG.STORAGE_FAILED);
      if (button) button.disabled = false;
      return;
    }
    Draft.clear();
    lastCreatedBookingId = booking.id;
    UI.toast('success', 'Đặt lịch thành công! Mã đặt lịch của bạn: ' + booking.id, 6000);
    navigate('#my-bookings');
  }

  function handleTimeClick(event) {
    const chip = event.target.closest('[data-date-chip]');
    if (chip) {
      changeBookingDate(chip.getAttribute('data-date-chip'));
      return;
    }
    const slot = event.target.closest('[data-slot]');
    if (slot) {
      const status = slot.getAttribute('data-status');
      const alertBox = $('#time-alert');
      if (status === 'busy') {
        UI.setAlert(alertBox, 'warning', MSG.SPECIALIST_BUSY);
        UI.toast('warning', MSG.SPECIALIST_BUSY);
        return;
      }
      if (status === 'past') {
        UI.setAlert(alertBox, 'error', MSG.PAST_TIME);
        return;
      }
      selectTime(slot.getAttribute('data-slot'));
      return;
    }
    if (event.target.closest('#btn-check-time')) {
      const input = $('#manual-time');
      if (!input || !input.value) {
        UI.setAlert($('#time-alert'), 'error', 'Vui lòng nhập giờ mong muốn trước khi kiểm tra');
        return;
      }
      selectTime(input.value, 'Hợp lệ! Đã chọn');
      return;
    }
    if (event.target.closest('#btn-confirm-booking')) confirmBooking();
  }

  function handleTimeChange(event) {
    if (event.target && event.target.id === 'booking-date') changeBookingDate(event.target.value);
  }

  /* ==================================================================
   * HR-6: Lịch hẹn của tôi
   * ================================================================== */
  let myBookingsFilter = 'all';

  function bookingStatus(booking) {
    if (booking.status === 'cancelled') return { key: 'cancelled', label: 'Đã hủy', className: 'badge-gray' };
    const date = parseISODate(booking.date);
    const start = timeToMinutes(booking.time);
    const end = timeToMinutes(booking.endTime);
    if (!date || isNaN(start)) return { key: 'upcoming', label: 'Đã xác nhận', className: 'badge-gold' };
    const startAt = new Date(date.getTime() + start * 60000);
    const endAt = new Date(date.getTime() + (isNaN(end) ? start + (Number(booking.totalDuration) || 0) : end) * 60000);
    const now = new Date();
    if (endAt <= now) return { key: 'completed', label: 'Đã hoàn thành', className: 'badge-green' };
    if (startAt <= now) return { key: 'upcoming', label: 'Đang phục vụ', className: 'badge-blue' };
    return { key: 'upcoming', label: 'Đã xác nhận · Chờ phục vụ', className: 'badge-gold' };
  }

  function hitl03Notice() {
    const team = Store.team();
    const giang = team.find(m => m.id === 'tm-02') || { name: 'Phan Trường Giang', phone: '0903 344 002' };
    return '<div class="alert alert-info mb-8"><span class="alert-icon">i</span><div class="flex-1">' +
      '<p class="font-semibold text-charcoal">Hướng dẫn đổi/hủy lịch & thanh toán (HITL-03)</p>' +
      '<p class="mt-1">Để đổi/hủy lịch gấp hoặc thanh toán nhận sản phẩm E-commerce, vui lòng cung cấp mã <strong>Booking ID</strong> tại quầy lễ tân hoặc liên hệ Đại diện Salon (<strong>' + escapeHtml(giang.name) + '</strong> – ☎ ' + escapeHtml(giang.phone) + ' · Hotline ' + escapeHtml(S344Seed.HOTLINE) + ').</p>' +
      '</div></div>';
  }

  function renderMyBookings() {
    const container = $('#my-bookings-content');
    const session = S344Auth.getCurrentSession();
    if (!session) {
      navigate('#login');
      return;
    }
    const mine = Store.userBookings(session.userId);
    const reviewedIds = new Set(Store.reviews().filter(r => r.userId === session.userId).map(r => r.bookingId));
    const header = pageHeader('HR-6 · Lịch sử đặt hẹn', 'Lịch hẹn của tôi',
      'Danh sách lịch hẹn của tài khoản <strong class="text-charcoal">' + escapeHtml(session.userId) + '</strong>, sắp xếp từ mới nhất đến cũ nhất.');

    if (!mine.length) {
      container.innerHTML = '<div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">' + header + hitl03Notice() +
        emptyState('📅', MSG.NO_BOOKINGS, 'Hãy chọn một chi nhánh S344 và đặt lịch trải nghiệm dịch vụ làm đẹp ngay hôm nay.', '<a href="#salons" class="btn btn-gold btn-lg">Đặt lịch ngay</a>') +
        '</div>';
      return;
    }

    const withStatus = mine.map(b => ({ booking: b, status: bookingStatus(b) }));
    const counts = {
      all: withStatus.length,
      upcoming: withStatus.filter(x => x.status.key === 'upcoming').length,
      completed: withStatus.filter(x => x.status.key === 'completed').length
    };
    const visible = withStatus.filter(x => myBookingsFilter === 'all' || x.status.key === myBookingsFilter);
    const tabs = [['all', 'Tất cả'], ['upcoming', 'Sắp tới'], ['completed', 'Đã hoàn thành']].map(([key, label]) =>
      '<button type="button" class="chip ' + (myBookingsFilter === key ? 'is-active' : '') + '" data-booking-filter="' + key + '">' + label + ' (' + counts[key] + ')</button>'
    ).join('');

    const cards = visible.length
      ? visible.map(({ booking: b, status }) => {
        const services = (b.services || []).map(s =>
          '<li class="flex justify-between gap-3"><span>' + escapeHtml(s.name) + ' <span class="text-xs text-charcoal-soft">(' + (s.duration || 0) + ' phút)</span></span><span class="whitespace-nowrap">' + formatCurrency(s.price) + '</span></li>'
        ).join('');
        const products = (b.products || []).length
          ? (b.products || []).map(p =>
            '<li class="flex justify-between gap-3"><span>' + escapeHtml(p.name) + ' × ' + p.quantity + '</span><span class="whitespace-nowrap">' + formatCurrency(p.subtotal) + '</span></li>'
          ).join('')
          : '<li class="text-charcoal-soft italic">Không có sản phẩm đính kèm</li>';
        const reviewed = reviewedIds.has(b.id);
        const highlight = b.id === lastCreatedBookingId ? ' booking-new' : '';
        return '<article class="card-lux overflow-hidden' + highlight + '">' +
          '<header class="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-charcoal text-white">' +
          '<div class="flex items-center gap-3"><span class="font-mono text-gold-light text-lg tracking-wider">' + escapeHtml(b.id) + '</span>' +
          '<button type="button" class="copy-btn" data-copy="' + escapeHtml(b.id) + '" title="Sao chép mã Booking ID">Sao chép</button>' +
          (b.id === lastCreatedBookingId ? '<span class="badge badge-gold">Mới đặt</span>' : '') + '</div>' +
          '<span class="badge ' + status.className + '">' + status.label + '</span>' +
          '</header>' +
          '<div class="p-6 grid md:grid-cols-2 gap-6">' +
          '<div class="space-y-4 text-sm">' +
          '<div><p class="summary-label">Salon</p><p class="font-display text-lg text-charcoal">' + escapeHtml(b.salonName) + '</p><p class="text-charcoal-soft text-xs">' + escapeHtml(b.salonAddress || '') + '</p></div>' +
          '<div><p class="summary-label">Ngày giờ hẹn</p><p class="font-semibold text-charcoal">' + escapeHtml(formatDateVN(b.date)) + ' · ' + escapeHtml(b.time) + ' – ' + escapeHtml(b.endTime || '') + '</p></div>' +
          '<div><p class="summary-label">Chuyên viên</p><p>' + escapeHtml(b.specialistName) + '</p></div>' +
          '<div><p class="summary-label">Đặt lúc</p><p class="text-charcoal-soft">' + escapeHtml(formatDateTimeVN(b.createdAt)) + '</p></div>' +
          '</div>' +
          '<div class="space-y-4 text-sm">' +
          '<div><p class="summary-label">Dịch vụ</p><ul class="space-y-1">' + services + '</ul></div>' +
          '<div><p class="summary-label">Sản phẩm E-commerce</p><ul class="space-y-1">' + products + '</ul></div>' +
          '<div class="flex justify-between items-end pt-3 border-t border-gold/30"><span>Tổng tiền <span class="text-xs text-charcoal-soft">(' + (b.totalDuration || 0) + ' phút · ' + escapeHtml(b.paymentMethod || 'Thanh toán tại quầy') + ')</span></span>' +
          '<span class="font-display text-xl text-gold-dark">' + formatCurrency(b.totalAmount) + '</span></div>' +
          '</div></div>' +
          '<footer class="px-6 py-4 border-t border-gold/20 flex flex-wrap items-center justify-between gap-3 bg-cream/60">' +
          '<p class="text-xs text-charcoal-soft">Xuất trình mã <strong>' + escapeHtml(b.id) + '</strong> tại quầy lễ tân để check-in, đổi/hủy lịch hoặc nhận sản phẩm.</p>' +
          (reviewed
            ? '<span class="badge badge-green">✓ Đã gửi phản hồi</span>'
            : '<a href="#feedback/' + encodeURIComponent(b.id) + '" class="btn btn-outline btn-sm">Gửi phản hồi</a>') +
          '</footer></article>';
      }).join('')
      : emptyState('🗂', 'Không có lịch hẹn trong mục này', 'Hãy chọn bộ lọc khác để xem các lịch hẹn còn lại.');

    container.innerHTML = '<div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">' + header + hitl03Notice() +
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-6"><div class="flex flex-wrap gap-2">' + tabs + '</div>' +
      '<a href="#salons" class="btn btn-gold">+ Đặt lịch mới</a></div>' +
      '<div class="space-y-6">' + cards + '</div></div>';
  }

  function handleMyBookingsClick(event) {
    const filter = event.target.closest('[data-booking-filter]');
    if (filter) {
      myBookingsFilter = filter.getAttribute('data-booking-filter');
      renderMyBookings();
      return;
    }
    const copy = event.target.closest('[data-copy]');
    if (copy) {
      const value = copy.getAttribute('data-copy');
      const done = () => UI.toast('success', 'Đã sao chép mã ' + value);
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(value).then(done).catch(() => UI.toast('info', 'Mã Booking ID: ' + value));
        } else {
          UI.toast('info', 'Mã Booking ID: ' + value);
        }
      } catch (error) {
        UI.toast('info', 'Mã Booking ID: ' + value);
      }
    }
  }

  /* ==================================================================
   * HR-7: Đội ngũ chuyên viên
   * ================================================================== */
  function renderSpecialists() {
    const salonSelect = $('#filter-salon');
    const specialtySelect = $('#filter-specialty');
    const salons = Store.salons();
    const currentSalon = salonSelect.value;
    salonSelect.innerHTML = '<option value="">Tất cả chi nhánh</option>' +
      salons.map(s => '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>').join('');
    salonSelect.value = salons.some(s => s.id === currentSalon) ? currentSalon : '';
    const currentSpecialty = specialtySelect.value;
    specialtySelect.innerHTML = '<option value="">Tất cả lĩnh vực</option>' +
      SPECIALTIES.map(s => '<option value="' + escapeHtml(s) + '">' + escapeHtml(s) + '</option>').join('');
    specialtySelect.value = SPECIALTIES.includes(currentSpecialty) ? currentSpecialty : '';
    renderSpecialistList();
  }

  function renderSpecialistList() {
    const list = $('#specialist-list');
    const salonFilter = $('#filter-salon').value;
    const specialtyFilter = $('#filter-specialty').value;
    const salons = Store.salons();
    const pool = Store.visibleReviews();
    const matched = Store.specialists().filter(sp =>
      (!salonFilter || sp.salonId === salonFilter) && (!specialtyFilter || sp.specialty === specialtyFilter)
    );
    const counter = $('#specialist-count');
    if (counter) counter.textContent = matched.length + ' chuyên viên';

    if (!matched.length) {
      list.innerHTML = '<div class="col-span-full">' +
        emptyState('🔎', MSG.NO_SPECIALIST_MATCH, 'Thử bỏ bớt điều kiện lọc hoặc chọn chi nhánh khác.', '<button type="button" class="btn btn-outline" data-action="reset-specialist-filter">Xóa bộ lọc</button>') +
        '</div>';
      return;
    }
    list.innerHTML = matched.map(sp => {
      const salon = salons.find(s => s.id === sp.salonId);
      const stats = Store.specialistStats(sp, pool);
      return '<article class="card-lux card-hover p-6 flex flex-col items-center text-center">' +
        '<div class="relative">' + imageTag(sp.avatar, sp.name, 'w-28 h-28 rounded-full object-cover ring-4 ring-gold/40') +
        '<span class="absolute -bottom-2 left-1/2 -translate-x-1/2 badge badge-gold whitespace-nowrap">' + escapeHtml(sp.specialty) + '</span></div>' +
        '<h3 class="font-display text-xl text-charcoal mt-5">' + escapeHtml(sp.name) + '</h3>' +
        '<p class="text-xs uppercase tracking-widest text-gold-dark mt-1">' + escapeHtml(sp.title || '') + '</p>' +
        '<div class="flex items-center gap-2 mt-3">' + renderStars(stats.average) + '<strong class="text-charcoal">' + stats.average.toFixed(1) + '</strong><span class="text-xs text-charcoal-soft">(' + stats.count + ' đánh giá)</span></div>' +
        '<p class="text-sm text-charcoal-soft mt-3 flex-1">' + escapeHtml(sp.bio || '') + '</p>' +
        '<div class="w-full mt-4 pt-4 border-t border-gold/20 text-sm space-y-1">' +
        '<p><span class="text-charcoal-soft">Chi nhánh:</span> <a class="text-charcoal font-medium hover:text-gold-dark" href="#salon/' + encodeURIComponent(sp.salonId) + '">' + escapeHtml(salon ? salon.name : 'Chưa phân bổ') + '</a></p>' +
        '<p><span class="text-charcoal-soft">Kinh nghiệm:</span> ' + (sp.experienceYears || 0) + ' năm</p>' +
        '</div>' +
        (salon ? '<a href="#start-booking/' + encodeURIComponent(sp.salonId) + '/' + encodeURIComponent(sp.id) + '" class="btn btn-gold w-full mt-5">Đặt lịch với chuyên viên</a>' : '') +
        '</article>';
    }).join('');
  }

  /* ==================================================================
   * HR-8: Gửi phản hồi
   * ================================================================== */
  const feedbackState = { bookingId: '', rating: 0 };
  const RATING_LABELS = ['', 'Rất không hài lòng', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Tuyệt vời'];

  function renderFeedback(params) {
    const container = $('#feedback-content');
    const session = S344Auth.getCurrentSession();
    if (!session) {
      navigate('#login');
      return;
    }
    const mine = Store.userBookings(session.userId);
    const myReviews = Store.reviews()
      .filter(r => r.userId === session.userId)
      .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    const reviewedIds = new Set(myReviews.map(r => r.bookingId));
    const header = pageHeader('HR-8 · Phản hồi dịch vụ', 'Gửi phản hồi sau khi sử dụng dịch vụ',
      'Chia sẻ trải nghiệm của bạn để giúp chuyên viên và Salon phục vụ tốt hơn.');

    if (!mine.length) {
      container.innerHTML = '<div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">' + header +
        emptyState('💬', MSG.NO_BOOKINGS, 'Bạn cần có ít nhất một lịch hẹn để gửi phản hồi về chuyên viên/dịch vụ.', '<a href="#salons" class="btn btn-gold btn-lg">Đặt lịch ngay</a>') +
        '</div>';
      return;
    }

    const requested = params && params[0] ? params[0] : '';
    if (requested && mine.some(b => b.id === requested) && !reviewedIds.has(requested)) feedbackState.bookingId = requested;
    if (feedbackState.bookingId && (!mine.some(b => b.id === feedbackState.bookingId) || reviewedIds.has(feedbackState.bookingId))) {
      feedbackState.bookingId = '';
    }

    const options = mine.map(b => {
      const status = bookingStatus(b);
      const reviewed = reviewedIds.has(b.id);
      return '<option value="' + escapeHtml(b.id) + '"' + (reviewed ? ' disabled' : '') + (b.id === feedbackState.bookingId ? ' selected' : '') + '>' +
        escapeHtml(b.id + ' · ' + b.salonName + ' · ' + b.date.split('-').reverse().join('/') + ' ' + b.time + ' · ' + status.label + (reviewed ? ' (đã phản hồi)' : '')) +
        '</option>';
    }).join('');
    const allReviewed = mine.every(b => reviewedIds.has(b.id));

    const myReviewsHtml = myReviews.length
      ? myReviews.map(r => {
        const moderation = r.isVisible === false
          ? '<span class="badge badge-gray">Đã ẩn bởi kiểm duyệt</span>'
          : r.moderationStatus === 'pending'
            ? '<span class="badge badge-blue">Chờ kiểm duyệt</span>'
            : '<span class="badge badge-green">Đang hiển thị</span>';
        return '<article class="review-card">' +
          '<div class="flex flex-wrap items-center justify-between gap-2"><span class="font-mono text-xs text-gold-dark">' + escapeHtml(r.bookingId) + '</span>' + moderation + '</div>' +
          '<div class="flex items-center gap-2 mt-2">' + renderStars(r.rating) + '<span class="text-xs text-charcoal-soft">' + escapeHtml(formatDateTimeVN(r.createdAt)) + '</span></div>' +
          '<p class="text-sm text-charcoal-soft mt-2">“' + escapeHtml(r.comment) + '”</p>' +
          '<p class="text-xs mt-2">Chuyên viên: <strong>' + escapeHtml(r.specialistName) + '</strong></p>' +
          '</article>';
      }).join('')
      : '<p class="empty-inline">Bạn chưa gửi phản hồi nào.</p>';

    container.innerHTML = '<div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">' + header +
      '<div class="grid lg:grid-cols-5 gap-8">' +
      '<form id="fb-form" class="lg:col-span-3 card-lux p-6 sm:p-8 space-y-6" novalidate>' +
      '<div><label for="fb-booking" class="label-lux">Chọn lịch hẹn đã đặt</label>' +
      '<select id="fb-booking" class="input-lux"><option value="">— Chọn lịch hẹn cần phản hồi —</option>' + options + '</select>' +
      (allReviewed ? '<p class="text-xs text-emerald-700 mt-2">Bạn đã gửi phản hồi cho tất cả lịch hẹn. Cảm ơn bạn!</p>' : '') +
      '<div id="fb-booking-preview" class="mt-3"></div></div>' +
      '<div><span class="label-lux">Chấm điểm chất lượng</span>' +
      '<div class="flex items-center gap-4 flex-wrap"><div id="fb-stars" class="star-picker" role="radiogroup" aria-label="Chấm điểm từ 1 đến 5 sao">' +
      [1, 2, 3, 4, 5].map(n => '<button type="button" data-star="' + n + '" role="radio" aria-label="' + n + ' sao">★</button>').join('') +
      '</div><span id="fb-rating-label" class="text-sm text-charcoal-soft"></span></div></div>' +
      '<div><label for="fb-comment" class="label-lux">Nội dung nhận xét cho chuyên viên/dịch vụ</label>' +
      '<textarea id="fb-comment" class="input-lux min-h-[140px]" maxlength="' + MAX_COMMENT_LENGTH + '" placeholder="Ví dụ: Chuyên viên tư vấn tận tình, dịch vụ chuyên nghiệp, không gian sạch sẽ..."></textarea>' +
      '<p class="text-xs text-charcoal-soft text-right mt-1"><span id="fb-count">0</span>/' + MAX_COMMENT_LENGTH + '</p></div>' +
      '<div id="fb-alert" class="hidden"></div>' +
      '<button type="submit" class="btn btn-gold btn-lg w-full">Gửi phản hồi</button>' +
      '<p class="text-xs text-charcoal-soft">Phản hồi được hiển thị ngay trên trang Salon & Chuyên viên, đồng thời chịu sự kiểm duyệt hậu kiểm của PM <strong>Đỗ Bùi Gia Huy</strong> (HITL-04) – nội dung vi phạm tiêu chuẩn cộng đồng có thể bị ẩn.</p>' +
      '</form>' +
      '<aside class="lg:col-span-2 card-lux p-6"><h2 class="font-display text-xl text-charcoal mb-4">Phản hồi bạn đã gửi</h2><div class="space-y-4 max-h-[640px] overflow-y-auto pr-1">' + myReviewsHtml + '</div></aside>' +
      '</div></div>';

    updateFeedbackPreview();
    updateStarPicker();
  }

  function updateFeedbackPreview() {
    const holder = $('#fb-booking-preview');
    if (!holder) return;
    const session = S344Auth.getCurrentSession();
    const booking = session ? Store.userBookings(session.userId).find(b => b.id === feedbackState.bookingId) : null;
    if (!booking) {
      holder.innerHTML = '';
      return;
    }
    holder.innerHTML = '<div class="rounded-xl bg-cream border border-gold/30 p-4 text-sm grid sm:grid-cols-2 gap-2">' +
      '<p><span class="text-charcoal-soft">Salon:</span> ' + escapeHtml(booking.salonName) + '</p>' +
      '<p><span class="text-charcoal-soft">Chuyên viên:</span> <strong>' + escapeHtml(booking.specialistName) + '</strong></p>' +
      '<p class="sm:col-span-2"><span class="text-charcoal-soft">Dịch vụ:</span> ' + escapeHtml((booking.services || []).map(s => s.name).join(', ')) + '</p>' +
      '<p><span class="text-charcoal-soft">Ngày hẹn:</span> ' + escapeHtml(formatDateVN(booking.date)) + ' · ' + escapeHtml(booking.time) + '</p>' +
      '<p><span class="text-charcoal-soft">Trạng thái:</span> ' + bookingStatus(booking).label + '</p>' +
      '</div>';
  }

  function updateStarPicker(previewValue) {
    const value = previewValue || feedbackState.rating;
    $$('#fb-stars [data-star]').forEach(button => {
      const n = Number(button.getAttribute('data-star'));
      button.classList.toggle('is-on', n <= value);
      button.setAttribute('aria-checked', String(n === feedbackState.rating));
    });
    const label = $('#fb-rating-label');
    if (label) label.textContent = value ? value + '/5 · ' + RATING_LABELS[value] : 'Chưa chấm điểm';
  }

  function submitFeedback() {
    const session = S344Auth.getCurrentSession();
    if (!session) {
      navigate('#login');
      return;
    }
    const alertBox = $('#fb-alert');
    const comment = ($('#fb-comment').value || '').trim();
    const booking = Store.userBookings(session.userId).find(b => b.id === feedbackState.bookingId);
    const reviews = Store.reviews();
    const errors = [];
    if (!booking) errors.push('Vui lòng chọn lịch hẹn cần phản hồi');
    if (!(feedbackState.rating >= 1 && feedbackState.rating <= 5)) errors.push('Vui lòng chấm điểm từ 1 đến 5 sao');
    if (!comment) errors.push('Vui lòng nhập nội dung nhận xét cho chuyên viên/dịch vụ');
    else if (comment.length > MAX_COMMENT_LENGTH) errors.push('Nội dung nhận xét tối đa ' + MAX_COMMENT_LENGTH + ' ký tự');
    if (booking && reviews.some(r => r.bookingId === booking.id && r.userId === session.userId)) {
      errors.push('Lịch hẹn này đã được gửi phản hồi trước đó');
    }
    if (errors.length) {
      UI.setAlert(alertBox, 'error', errors);
      return;
    }

    const review = {
      id: 'RV-' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1000),
      bookingId: booking.id,
      userId: session.userId,
      customerName: session.fullName,
      salonId: booking.salonId,
      specialistId: booking.specialistId,
      specialistName: booking.specialistName,
      serviceNames: (booking.services || []).map(s => s.name),
      rating: feedbackState.rating,
      comment: comment,
      createdAt: new Date().toISOString(),
      isVisible: true,
      moderationStatus: 'published',
      moderatedBy: null
    };
    reviews.push(review);
    if (!Store.saveReviews(reviews)) {
      UI.setAlert(alertBox, 'error', MSG.STORAGE_FAILED);
      return;
    }
    feedbackState.bookingId = '';
    feedbackState.rating = 0;
    UI.toast('success', MSG.FEEDBACK_THANKS);
    renderFeedback([]);
    UI.setAlert($('#fb-alert'), 'success',
      MSG.FEEDBACK_THANKS + '! Đánh giá của bạn đã được cập nhật tại <a class="underline font-semibold" href="#salon/' + encodeURIComponent(review.salonId) + '">trang Chi tiết Salon</a> và điểm trung bình tại <a class="underline font-semibold" href="#specialists">trang Chuyên viên</a>.',
      { html: true });
  }

  function handleFeedbackEvents() {
    const container = $('#feedback-content');
    container.addEventListener('change', event => {
      if (event.target.id === 'fb-booking') {
        feedbackState.bookingId = event.target.value;
        updateFeedbackPreview();
      }
    });
    container.addEventListener('click', event => {
      const star = event.target.closest('[data-star]');
      if (star) {
        feedbackState.rating = Number(star.getAttribute('data-star'));
        updateStarPicker();
      }
    });
    container.addEventListener('mouseover', event => {
      const star = event.target.closest('[data-star]');
      if (star) updateStarPicker(Number(star.getAttribute('data-star')));
    });
    container.addEventListener('mouseout', event => {
      if (event.target.closest('[data-star]')) updateStarPicker();
    });
    container.addEventListener('input', event => {
      if (event.target.id === 'fb-comment') {
        const counter = $('#fb-count');
        if (counter) counter.textContent = event.target.value.length;
      }
    });
    container.addEventListener('submit', event => {
      if (event.target.id === 'fb-form') {
        event.preventDefault();
        submitFeedback();
      }
    });
  }

  /* ==================================================================
   * Header, Footer & Reset Seed Data
   * ================================================================== */
  function renderAuthArea() {
    const session = S344Auth.getCurrentSession();
    const desktop = $('#auth-area');
    const mobile = $('#auth-area-mobile');
    let html;
    if (session) {
      const initial = (session.fullName || session.userId).trim().split(' ').pop().charAt(0).toUpperCase();
      html = '<div class="flex items-center gap-3"><div class="avatar-initial avatar-sm">' + escapeHtml(initial) + '</div>' +
        '<div class="leading-tight"><p class="text-xs text-white/60">Xin chào</p><p class="text-sm text-white font-medium max-w-[160px] truncate">' + escapeHtml(session.fullName) + '</p></div>' +
        '<button type="button" class="btn btn-outline-light btn-sm" data-action="logout">Đăng xuất</button></div>';
    } else {
      html = '<div class="flex items-center gap-2"><a href="#login" class="btn btn-ghost-light btn-sm">Đăng nhập</a><a href="#register" class="btn btn-gold btn-sm">Đăng ký</a></div>';
    }
    if (desktop) desktop.innerHTML = html;
    if (mobile) mobile.innerHTML = html;
  }

  function updateNav(active) {
    $$('[data-nav]').forEach(link => link.classList.toggle('active', link.getAttribute('data-nav') === active));
  }

  function renderFooter() {
    const meta = S344Seed.getSeedMeta();
    const metaHolder = $('#seed-meta');
    if (metaHolder) {
      metaHolder.textContent = meta && meta.seededAt
        ? 'Dữ liệu gốc phiên bản ' + meta.version + ' · nạp lúc ' + formatDateTimeVN(meta.seededAt) + (S344DB.isPersistent ? '' : ' · (bộ nhớ tạm)')
        : 'Chưa nạp dữ liệu gốc';
    }
  }

  function confirmResetSeed() {
    UI.openModal({
      title: 'Khôi phục dữ liệu gốc (HITL-01)',
      body: '<div class="space-y-3 text-sm text-charcoal-soft leading-relaxed">' +
        '<p>Thao tác này sẽ <strong class="text-rose-700">xóa toàn bộ dữ liệu hiện tại</strong> trong LocalStorage (tài khoản đăng ký mới, lịch hẹn, phản hồi) và nạp lại bộ dữ liệu gốc do PM <strong>Đỗ Bùi Gia Huy</strong> quản trị:</p>' +
        '<ul class="list-disc pl-5 space-y-1"><li>03 chi nhánh Salon & Spa, 08 dịch vụ, 06 chuyên viên, 06 sản phẩm</li><li>02 tài khoản mẫu <code>khachhang1</code>, <code>khachhang2</code> (mật khẩu <code>123456</code>)</li><li>05 lịch hẹn mẫu & 03 đánh giá mẫu</li></ul>' +
        '<p>Phiên đăng nhập hiện tại sẽ kết thúc. Bạn có chắc chắn muốn tiếp tục?</p></div>',
      actions: [
        { label: 'Hủy', variant: 'outline' },
        {
          label: 'Khôi phục dữ liệu gốc',
          variant: 'dark',
          onClick: () => {
            const ok = S344Seed.resetSeedData();
            S344Auth.logout();
            S344Auth.resetAuthForms();
            myBookingsFilter = 'all';
            feedbackState.bookingId = '';
            feedbackState.rating = 0;
            lastCreatedBookingId = null;
            renderFooter();
            UI.toast(ok ? 'success' : 'warning', ok ? 'Đã khôi phục dữ liệu gốc thành công. Vui lòng đăng nhập lại.' : 'Đã khôi phục dữ liệu nhưng trình duyệt không lưu bền vững được.');
            navigate('#login');
          }
        }
      ]
    });
  }

  /* ==================================================================
   * Router SPA
   * ================================================================== */
  const ROUTES = {
    login: { viewId: 'view-login', access: 'guest', title: 'Đăng nhập', render: () => { } },
    register: { viewId: 'view-register', access: 'guest', title: 'Đăng ký tài khoản', render: () => { } },
    salons: { viewId: 'view-salons', access: 'public', title: 'Danh sách Salon', nav: 'salons', render: renderSalonList },
    salon: { viewId: 'view-salon-detail', access: 'public', title: 'Chi tiết Salon', nav: 'salons', render: renderSalonDetail },
    'start-booking': { access: 'protected', action: startBookingAction },
    'booking-config': { viewId: 'view-booking-config', access: 'protected', title: 'Cấu hình Đặt lịch', nav: 'salons', render: renderBookingConfig },
    'booking-time': { viewId: 'view-booking-time', access: 'protected', title: 'Chọn Ngày Giờ', nav: 'salons', render: renderBookingTime },
    'my-bookings': { viewId: 'view-my-bookings', access: 'protected', title: 'Lịch hẹn của tôi', nav: 'my-bookings', render: renderMyBookings },
    specialists: { viewId: 'view-specialists', access: 'public', title: 'Đội ngũ Chuyên viên', nav: 'specialists', render: renderSpecialists },
    feedback: { viewId: 'view-feedback', access: 'protected', title: 'Gửi Phản hồi', nav: 'feedback', render: renderFeedback }
  };

  function parseHash() {
    let raw = (location.hash || '').replace(/^#\/?/, '');
    try {
      raw = decodeURIComponent(raw);
    } catch (error) {
      raw = '';
    }
    const parts = raw.split('/').filter(Boolean);
    return { name: parts[0] || '', params: parts.slice(1) };
  }

  function navigate(hash) {
    if (location.hash === hash) handleRoute();
    else location.hash = hash;
  }

  function showView(viewId) {
    $$('.view').forEach(view => {
      if (view.id === viewId) {
        view.classList.remove('active');
        void view.offsetWidth;
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });
  }

  function renderFatal(viewId, error) {
    const view = document.getElementById(viewId);
    if (!view) return;
    view.innerHTML = '<div class="max-w-3xl mx-auto px-4 py-16">' +
      emptyState('⚠', 'Đã xảy ra lỗi khi hiển thị trang', 'Dữ liệu có thể đã bị hỏng. Vui lòng tải lại trang hoặc nhấn "Khôi phục dữ liệu gốc" ở chân trang. (' + (error && error.message ? error.message : 'Unknown') + ')',
        '<button type="button" class="btn btn-gold" onclick="location.reload()">Tải lại trang</button>') +
      '</div>';
  }

  function handleRoute() {
    const startedAt = performance.now();
    const { name, params } = parseHash();
    const authed = S344Auth.isAuthenticated();
    renderAuthArea();
    closeMobileMenu();

    if (!name) {
      location.replace(authed ? '#salons' : '#login');
      return;
    }
    const route = ROUTES[name];
    if (!route) {
      showView('view-not-found');
      updateNav(null);
      return;
    }
    if (route.access === 'protected' && !authed) {
      S344DB.writeSession(SKEYS.RETURN_ROUTE, location.hash);
      UI.toast('warning', MSG.LOGIN_REQUIRED);
      location.replace('#login');
      return;
    }
    if (route.access === 'guest' && authed) {
      location.replace('#salons');
      return;
    }
    if (route.action) {
      route.action(params);
      return;
    }
    try {
      showView(route.viewId);
      route.render(params);
    } catch (error) {
      console.error('[S344] Lỗi hiển thị màn hình "' + name + '".', error);
      renderFatal(route.viewId, error);
    }
    updateNav(route.nav || null);
    document.title = (route.title ? route.title + ' · ' : '') + 'S344 Salon & Spa';
    window.scrollTo(0, 0);
    const elapsed = performance.now() - startedAt;
    if (elapsed > 1000) console.warn('[NFR-1] Màn hình "' + name + '" hiển thị chậm: ' + elapsed.toFixed(1) + 'ms');
  }

  function closeMobileMenu() {
    const menu = $('#mobile-menu');
    if (menu) menu.classList.add('hidden');
    const button = $('#mobile-menu-btn');
    if (button) button.setAttribute('aria-expanded', 'false');
  }

  /* ==================================================================
   * Gắn sự kiện tĩnh & Khởi động
   * ================================================================== */
  function bindStaticEvents() {
    document.addEventListener('click', event => {
      const logoutButton = event.target.closest('[data-action="logout"]');
      if (logoutButton) {
        S344Auth.logout();
        S344Auth.resetAuthForms();
        lastCreatedBookingId = null;
        UI.toast('success', 'Bạn đã đăng xuất khỏi hệ thống.');
        navigate('#login');
        return;
      }
      const bookButton = event.target.closest('[data-action="book-salon"]');
      if (bookButton) {
        navigate('#start-booking/' + encodeURIComponent(bookButton.getAttribute('data-salon')));
        return;
      }
      const scrollButton = event.target.closest('[data-scroll-to]');
      if (scrollButton) {
        const target = document.getElementById(scrollButton.getAttribute('data-scroll-to'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (event.target.closest('[data-action="reset-specialist-filter"]') || event.target.closest('#filter-reset')) {
        $('#filter-salon').value = '';
        $('#filter-specialty').value = '';
        renderSpecialistList();
      }
    });

    $('#booking-config-content').addEventListener('change', handleConfigChange);
    $('#booking-config-content').addEventListener('click', handleConfigClick);
    $('#booking-time-content').addEventListener('click', handleTimeClick);
    $('#booking-time-content').addEventListener('change', handleTimeChange);
    $('#my-bookings-content').addEventListener('click', handleMyBookingsClick);
    $('#filter-salon').addEventListener('change', renderSpecialistList);
    $('#filter-specialty').addEventListener('change', renderSpecialistList);
    handleFeedbackEvents();

    $('#reset-seed-btn').addEventListener('click', confirmResetSeed);

    const mobileButton = $('#mobile-menu-btn');
    if (mobileButton) {
      mobileButton.addEventListener('click', () => {
        const menu = $('#mobile-menu');
        const willOpen = menu.classList.contains('hidden');
        menu.classList.toggle('hidden', !willOpen);
        mobileButton.setAttribute('aria-expanded', String(willOpen));
      });
    }

    const modalRoot = $('#modal-root');
    modalRoot.addEventListener('click', event => {
      if (event.target.closest('[data-modal-close]') || event.target.classList.contains('modal-backdrop')) UI.closeModal();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && modalRoot.classList.contains('is-open')) UI.closeModal();
    });
  }

  function applyImageFallback(image) {
    if (image.dataset.fallbackApplied === '1') return;
    image.dataset.fallbackApplied = '1';
    image.src = FALLBACK_IMAGE;
  }

  function installGlobalErrorGuards() {
    window.addEventListener('error', event => {
      const target = event.target;
      if (target && target !== window && target.tagName) {
        if (target.tagName === 'IMG') applyImageFallback(target);
        return;
      }
      console.error('[S344] Lỗi không mong muốn.', event.error || event.message);
      UI.toast('error', 'Đã xảy ra lỗi không mong muốn. Hệ thống vẫn hoạt động – nếu lỗi lặp lại, hãy khôi phục dữ liệu gốc.');
    }, true);
    window.addEventListener('unhandledrejection', event => {
      console.error('[S344] Promise bị từ chối.', event.reason);
    });
  }

  function init() {
    installGlobalErrorGuards();
    try {
      const result = S344Seed.ensureSeeded();
      if (result.seeded) UI.toast('info', 'Đã nạp dữ liệu gốc (HITL-01) cho lần khởi chạy đầu tiên. Dùng tài khoản khachhang1 / 123456 để trải nghiệm.', 6500);
      else if (result.upgraded) UI.toast('info', 'Đã cập nhật dữ liệu gốc phiên bản mới (HITL-01) – tài khoản, lịch hẹn và phản hồi được giữ nguyên.', 6000);
      else if (result.healedKeys.length) UI.toast('warning', 'Đã tự phục hồi ' + result.healedKeys.length + ' bảng dữ liệu bị hỏng từ dữ liệu gốc.');
    } catch (error) {
      console.error('[S344] Không thể nạp dữ liệu gốc.', error);
      UI.toast('error', 'Không thể nạp dữ liệu gốc: ' + error.message);
    }
    if (!S344DB.isPersistent) {
      UI.toast('warning', 'Trình duyệt đang chặn LocalStorage – dữ liệu chỉ được lưu tạm thời cho tới khi đóng trang.', 7000);
    }

    S344Auth.initAuthUI({
      notify: (type, message) => UI.toast(type, message),
      openModal: config => UI.openModal(config),
      onLoginSuccess: session => {
        UI.toast('success', 'Đăng nhập thành công. Chào mừng ' + session.fullName + '!');
        const returnRoute = S344DB.readSession(SKEYS.RETURN_ROUTE, null);
        S344DB.removeSession(SKEYS.RETURN_ROUTE);
        const safeReturn = typeof returnRoute === 'string' && /^#[a-z-]+(\/[\w-]+)*$/i.test(returnRoute) && !/^#(login|register)/.test(returnRoute);
        navigate(safeReturn ? returnRoute : '#salons');
      },
      onRegisterSuccess: () => navigate('#login')
    });

    bindStaticEvents();
    renderFooter();
    window.addEventListener('hashchange', handleRoute);
    handleRoute();
  }

  global.S344App = Object.freeze({
    validateSchedule: validateSchedule,
    computeSlots: computeSlots,
    findSpecialistConflict: findSpecialistConflict,
    navigate: navigate
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
