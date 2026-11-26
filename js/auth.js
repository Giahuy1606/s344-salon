/**
 * S344 Salon Management System (Mã dự án: S344-SALON)
 * File: js/auth.js
 *
 * Phạm vi nghiệp vụ:
 *  - HR-1: Đăng ký tài khoản (kiểm tra định dạng, kiểm tra trùng lặp User ID / Email / SĐT).
 *  - HR-2: Đăng nhập / Đăng xuất, quản lý phiên trong SessionStorage (s344_current_session).
 *  - NFR-2: Băm mật khẩu SHA-256 (kèm salt theo User ID) trước khi lưu vào LocalStorage.
 *  - HITL-02: Modal hỗ trợ "Quên mật khẩu?" – xác minh qua Hotline/Quầy lễ tân.
 */
(function (global) {
  'use strict';

  const S344DB = global.S344DB;
  const KEYS = global.S344Seed.STORAGE_KEYS;
  const SESSION_KEYS = global.S344Seed.SESSION_KEYS;

  const PASSWORD_PEPPER = 'S344-SALON::secure::v1';
  const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

  const MESSAGES = Object.freeze({
    DUPLICATE: 'Tài khoản hoặc Số điện thoại này đã tồn tại trên hệ thống',
    REGISTER_SUCCESS: 'Đăng ký tài khoản thành công',
    LOGIN_FAILED: 'ID hoặc mật khẩu không đúng, vui lòng thử lại',
    LOGIN_EMPTY: 'Vui lòng nhập đầy đủ User ID và Mật khẩu',
    STORAGE_FAILED: 'Không thể lưu dữ liệu vào trình duyệt. Vui lòng kiểm tra bộ nhớ hoặc chế độ riêng tư.'
  });

  /* ------------------------------------------------------------------
   * SHA-256 thuần JavaScript (đồng bộ, hoạt động cả khi mở bằng file://)
   * ------------------------------------------------------------------ */
  const SHA256_CONSTANTS = (function buildConstants() {
    const initial = [];
    const rounds = [];
    const maxWord = Math.pow(2, 32);
    const isComposite = {};
    let primeCount = 0;
    for (let candidate = 2; primeCount < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let multiple = candidate * candidate; multiple < 400; multiple += candidate) {
          isComposite[multiple] = true;
        }
        if (primeCount < 8) initial.push((Math.pow(candidate, 1 / 2) * maxWord) | 0);
        rounds.push((Math.pow(candidate, 1 / 3) * maxWord) | 0);
        primeCount++;
      }
    }
    return { initial: initial, rounds: rounds };
  })();

  function utf8Bytes(text) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(text));
    }
    const encoded = unescape(encodeURIComponent(text));
    const bytes = [];
    for (let i = 0; i < encoded.length; i++) bytes.push(encoded.charCodeAt(i));
    return bytes;
  }

  function rotateRight(value, bits) {
    return (value >>> bits) | (value << (32 - bits));
  }

  function sha256(message) {
    const bytes = utf8Bytes(String(message));
    const bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const high = Math.floor(bitLength / 0x100000000);
    const low = bitLength >>> 0;
    for (let shift = 24; shift >= 0; shift -= 8) bytes.push((high >>> shift) & 0xff);
    for (let shift = 24; shift >= 0; shift -= 8) bytes.push((low >>> shift) & 0xff);

    const hash = SHA256_CONSTANTS.initial.slice();
    const k = SHA256_CONSTANTS.rounds;
    const w = new Array(64);

    for (let offset = 0; offset < bytes.length; offset += 64) {
      for (let i = 0; i < 16; i++) {
        const j = offset + i * 4;
        w[i] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3];
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotateRight(w[i - 15], 7) ^ rotateRight(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotateRight(w[i - 2], 17) ^ rotateRight(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }

      let a = hash[0], b = hash[1], c = hash[2], d = hash[3];
      let e = hash[4], f = hash[5], g = hash[6], h = hash[7];

      for (let i = 0; i < 64; i++) {
        const sigma1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
        const choice = (e & f) ^ (~e & g);
        const temp1 = (h + sigma1 + choice + k[i] + w[i]) | 0;
        const sigma0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
        const majority = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (sigma0 + majority) | 0;
        h = g;
        g = f;
        f = e;
        e = (d + temp1) | 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) | 0;
      }

      hash[0] = (hash[0] + a) | 0;
      hash[1] = (hash[1] + b) | 0;
      hash[2] = (hash[2] + c) | 0;
      hash[3] = (hash[3] + d) | 0;
      hash[4] = (hash[4] + e) | 0;
      hash[5] = (hash[5] + f) | 0;
      hash[6] = (hash[6] + g) | 0;
      hash[7] = (hash[7] + h) | 0;
    }

    return hash.map(word => (word >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /* ------------------------------------------------------------------
   * Chuẩn hóa & kiểm tra định dạng (HR-1)
   * ------------------------------------------------------------------ */
  function normalizeUserId(userId) {
    return String(userId || '').trim().toLowerCase();
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function normalizePhone(phone) {
    let digits = String(phone || '').replace(/[^\d+]/g, '');
    if (digits.startsWith('+84')) digits = '0' + digits.slice(3);
    else if (digits.startsWith('84') && digits.length === 11) digits = '0' + digits.slice(2);
    return digits.replace(/\D/g, '');
  }

  function hashPassword(userId, password) {
    return sha256(PASSWORD_PEPPER + '::' + normalizeUserId(userId) + '::' + String(password));
  }

  const PATTERNS = Object.freeze({
    fullName: /^[\p{L}][\p{L}\s'.-]{1,59}$/u,
    phone: /^0(3|5|7|8|9)\d{8}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    userId: /^[a-zA-Z0-9_]{4,20}$/
  });

  function validateRegistration(input) {
    const errors = {};
    const fullName = String(input.fullName || '').trim().replace(/\s+/g, ' ');
    const phone = normalizePhone(input.phone);
    const email = normalizeEmail(input.email);
    const userId = String(input.userId || '').trim();
    const password = String(input.password || '');
    const confirmPassword = String(input.confirmPassword || '');

    if (!fullName) errors.fullName = 'Vui lòng nhập Họ và tên.';
    else if (!PATTERNS.fullName.test(fullName)) errors.fullName = 'Họ và tên chỉ gồm chữ cái và khoảng trắng (2–60 ký tự).';

    if (!String(input.phone || '').trim()) errors.phone = 'Vui lòng nhập Số điện thoại.';
    else if (!PATTERNS.phone.test(phone)) errors.phone = 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03/05/07/08/09).';

    if (!email) errors.email = 'Vui lòng nhập Email.';
    else if (!PATTERNS.email.test(email)) errors.email = 'Email không đúng định dạng (ví dụ: ten@gmail.com).';

    if (!userId) errors.userId = 'Vui lòng nhập Tên đăng nhập (User ID).';
    else if (!PATTERNS.userId.test(userId)) errors.userId = 'User ID gồm 4–20 ký tự chữ không dấu, số hoặc dấu gạch dưới.';

    if (!password) errors.password = 'Vui lòng nhập Mật khẩu.';
    else if (password.length < 6) errors.password = 'Mật khẩu phải có tối thiểu 6 ký tự.';
    else if (password.length > 64) errors.password = 'Mật khẩu tối đa 64 ký tự.';

    if (!confirmPassword) errors.confirmPassword = 'Vui lòng nhập lại Mật khẩu để xác nhận.';
    else if (password !== confirmPassword) errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      clean: { fullName: fullName, phone: phone, email: email, userId: userId, password: password }
    };
  }

  function getUsers() {
    return S344DB.read(KEYS.USERS, []).filter(user => user && typeof user === 'object' && user.userId);
  }

  function findDuplicates(clean) {
    const users = getUsers();
    const fields = [];
    if (users.some(u => normalizeUserId(u.userId) === normalizeUserId(clean.userId))) fields.push('userId');
    if (users.some(u => normalizeEmail(u.email) === clean.email)) fields.push('email');
    if (users.some(u => normalizePhone(u.phone) === clean.phone)) fields.push('phone');
    return fields;
  }

  /* ------------------------------------------------------------------
   * Nghiệp vụ HR-1 / HR-2
   * ------------------------------------------------------------------ */
  function register(input) {
    try {
      const validation = validateRegistration(input);
      if (!validation.valid) {
        return { ok: false, type: 'validation', errors: validation.errors, message: 'Vui lòng kiểm tra lại các trường thông tin được đánh dấu.' };
      }
      const duplicates = findDuplicates(validation.clean);
      if (duplicates.length) {
        const fieldMessages = {
          userId: 'Tên đăng nhập này đã được sử dụng.',
          email: 'Email này đã được đăng ký.',
          phone: 'Số điện thoại này đã được đăng ký.'
        };
        const errors = {};
        duplicates.forEach(field => { errors[field] = fieldMessages[field]; });
        return { ok: false, type: 'duplicate', errors: errors, message: MESSAGES.DUPLICATE };
      }
      const clean = validation.clean;
      const users = getUsers();
      users.push({
        userId: clean.userId,
        fullName: clean.fullName,
        phone: clean.phone,
        email: clean.email,
        passwordHash: hashPassword(clean.userId, clean.password),
        role: 'customer',
        createdAt: new Date().toISOString()
      });
      if (!S344DB.write(KEYS.USERS, users)) {
        return { ok: false, type: 'storage', errors: {}, message: MESSAGES.STORAGE_FAILED };
      }
      return { ok: true, userId: clean.userId, message: MESSAGES.REGISTER_SUCCESS };
    } catch (error) {
      console.error('[S344Auth] Lỗi đăng ký.', error);
      return { ok: false, type: 'exception', errors: {}, message: 'Đã xảy ra lỗi khi đăng ký, vui lòng thử lại.' };
    }
  }

  function createSessionId() {
    try {
      if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
        const buffer = new Uint32Array(4);
        global.crypto.getRandomValues(buffer);
        return Array.from(buffer, n => n.toString(16).padStart(8, '0')).join('');
      }
    } catch (error) {
      console.warn('[S344Auth] crypto.getRandomValues không khả dụng.', error);
    }
    return sha256(Date.now() + '::' + Math.random());
  }

  function login(userIdInput, passwordInput) {
    try {
      const userId = String(userIdInput || '').trim();
      const password = String(passwordInput || '');
      if (!userId || !password) return { ok: false, message: MESSAGES.LOGIN_EMPTY };

      const user = getUsers().find(u => normalizeUserId(u.userId) === normalizeUserId(userId));
      if (!user || user.passwordHash !== hashPassword(user.userId, password)) {
        return { ok: false, message: MESSAGES.LOGIN_FAILED };
      }
      const now = Date.now();
      const session = {
        sessionId: createSessionId(),
        userId: user.userId,
        fullName: user.fullName,
        loginAt: new Date(now).toISOString(),
        expiresAt: new Date(now + SESSION_TTL_MS).toISOString()
      };
      if (!S344DB.writeSession(SESSION_KEYS.CURRENT_SESSION, session)) {
        return { ok: false, message: MESSAGES.STORAGE_FAILED };
      }
      return { ok: true, session: session };
    } catch (error) {
      console.error('[S344Auth] Lỗi đăng nhập.', error);
      return { ok: false, message: 'Đã xảy ra lỗi khi đăng nhập, vui lòng thử lại.' };
    }
  }

  function logout() {
    S344DB.removeSession(SESSION_KEYS.CURRENT_SESSION);
    S344DB.removeSession(SESSION_KEYS.BOOKING_DRAFT);
    S344DB.removeSession(SESSION_KEYS.RETURN_ROUTE);
  }

  /** Kiểm tra phiên chặt chẽ (NFR-2): cấu trúc, hạn sử dụng và sự tồn tại của tài khoản. */
  function getCurrentSession() {
    const session = S344DB.readSession(SESSION_KEYS.CURRENT_SESSION, null);
    if (!session || typeof session !== 'object' || !session.userId || !session.sessionId) {
      if (session) S344DB.removeSession(SESSION_KEYS.CURRENT_SESSION);
      return null;
    }
    const expiresAt = Date.parse(session.expiresAt);
    if (!expiresAt || expiresAt < Date.now()) {
      logout();
      return null;
    }
    const userExists = getUsers().some(u => u.userId === session.userId);
    if (!userExists) {
      logout();
      return null;
    }
    return session;
  }

  function isAuthenticated() {
    return getCurrentSession() !== null;
  }

  function getCurrentUser() {
    const session = getCurrentSession();
    if (!session) return null;
    const user = getUsers().find(u => u.userId === session.userId);
    if (!user) return null;
    return { userId: user.userId, fullName: user.fullName, phone: user.phone, email: user.email, createdAt: user.createdAt };
  }

  /* ------------------------------------------------------------------
   * Giao diện Đăng nhập / Đăng ký / Quên mật khẩu (HITL-02)
   * ------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function showFormAlert(element, type, message) {
    if (!element) return;
    if (!message) {
      element.className = 'hidden';
      element.innerHTML = '';
      return;
    }
    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : 'i';
    element.className = 'alert alert-' + type;
    element.innerHTML = '<span class="alert-icon">' + icon + '</span><span>' + escapeHtml(message) + '</span>';
    if (type === 'error') {
      element.classList.remove('shake');
      void element.offsetWidth;
      element.classList.add('shake');
    }
  }

  function setFieldError(form, field, message) {
    const input = form.querySelector('[name="' + field + '"]');
    const holder = form.querySelector('[data-error-for="' + field + '"]');
    if (input) input.classList.toggle('is-invalid', Boolean(message));
    if (holder) holder.textContent = message || '';
  }

  function clearFieldErrors(form) {
    form.querySelectorAll('[data-error-for]').forEach(el => { el.textContent = ''; });
    form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
  }

  function buildForgotPasswordBody() {
    const team = S344DB.read(KEYS.TEAM, []);
    const salons = S344DB.read(KEYS.SALONS, []);
    const giang = team.find(m => m.id === 'tm-02') || { name: 'Phan Trường Giang', phone: '0903 344 002', email: '' };
    const huy = team.find(m => m.id === 'tm-03') || { name: 'Trần Ngọc Huy', phone: '0903 344 003', email: '' };
    const branchRows = salons.map(s =>
      '<li class="flex justify-between gap-3 py-1.5 border-b border-dashed border-gold/20 last:border-0">' +
      '<span>' + escapeHtml(s.shortName || s.name) + '</span>' +
      '<span class="font-semibold text-charcoal">' + escapeHtml(s.phone) + '</span></li>'
    ).join('');

    return (
      '<div class="space-y-4 text-sm leading-relaxed text-charcoal-soft">' +
      '<p>Vì lý do bảo mật (NFR-2), mật khẩu được mã hóa một chiều nên hệ thống <strong>không thể gửi lại mật khẩu cũ</strong>. ' +
      'Vui lòng thực hiện quy trình xác minh có sự tham gia của con người (<strong>HITL-02</strong>):</p>' +
      '<ol class="list-decimal pl-5 space-y-1.5">' +
      '<li>Gọi <strong>Hotline ' + escapeHtml(global.S344Seed.HOTLINE) + '</strong> hoặc đến trực tiếp <strong>Quầy lễ tân</strong> của chi nhánh gần nhất.</li>' +
      '<li>Cung cấp <strong>User ID</strong>, <strong>Số điện thoại</strong> và <strong>Email</strong> đã đăng ký để đối chiếu.</li>' +
      '<li>Đại diện Salon xác minh danh tính, sau đó Tech Lead cấp lại quyền truy cập và mật khẩu tạm thời.</li>' +
      '</ol>' +
      '<div class="grid sm:grid-cols-2 gap-3">' +
      '<div class="rounded-xl border border-gold/30 bg-cream p-4">' +
      '<p class="text-xs uppercase tracking-widest text-gold-dark font-semibold">Đại diện Salon · Xác minh</p>' +
      '<p class="font-display text-lg text-charcoal mt-1">' + escapeHtml(giang.name) + '</p>' +
      '<p>☎ ' + escapeHtml(giang.phone) + '</p>' +
      (giang.email ? '<p class="break-all">✉ ' + escapeHtml(giang.email) + '</p>' : '') +
      '</div>' +
      '<div class="rounded-xl border border-gold/30 bg-cream p-4">' +
      '<p class="text-xs uppercase tracking-widest text-gold-dark font-semibold">Tech Lead · Cấp lại quyền</p>' +
      '<p class="font-display text-lg text-charcoal mt-1">' + escapeHtml(huy.name) + '</p>' +
      '<p>☎ ' + escapeHtml(huy.phone) + '</p>' +
      (huy.email ? '<p class="break-all">✉ ' + escapeHtml(huy.email) + '</p>' : '') +
      '</div>' +
      '</div>' +
      (branchRows
        ? '<div><p class="font-semibold text-charcoal mb-1">Điện thoại Quầy lễ tân các chi nhánh</p><ul>' + branchRows + '</ul></div>'
        : '') +
      '<p class="text-xs text-charcoal-soft/80">Thời gian hỗ trợ: 08:00 – 22:00 hằng ngày.</p>' +
      '</div>'
    );
  }

  function bindPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach(button => {
      button.addEventListener('click', () => {
        const input = document.getElementById(button.getAttribute('data-toggle-password'));
        if (!input) return;
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        button.textContent = reveal ? 'Ẩn' : 'Hiện';
        button.setAttribute('aria-pressed', String(reveal));
      });
    });
  }

  /**
   * Gắn sự kiện cho biểu mẫu Đăng nhập, Đăng ký và nút Quên mật khẩu.
   * options: { notify(type, message), openModal(config), onLoginSuccess(session), onRegisterSuccess(userId) }
   */
  function initAuthUI(options) {
    const opts = options || {};
    const notify = typeof opts.notify === 'function' ? opts.notify : function () {};

    const loginForm = document.getElementById('login-form');
    const loginAlert = document.getElementById('login-alert');
    const loginUserId = document.getElementById('login-userid');
    const loginPassword = document.getElementById('login-password');
    const registerForm = document.getElementById('register-form');
    const registerAlert = document.getElementById('register-alert');
    const forgotButton = document.getElementById('forgot-password-btn');

    bindPasswordToggles();

    if (loginForm) {
      loginForm.addEventListener('submit', event => {
        event.preventDefault();
        const result = login(loginUserId.value, loginPassword.value);
        if (!result.ok) {
          loginPassword.value = '';
          showFormAlert(loginAlert, 'error', result.message);
          loginPassword.focus();
          return;
        }
        showFormAlert(loginAlert, null, '');
        loginPassword.value = '';
        if (typeof opts.onLoginSuccess === 'function') opts.onLoginSuccess(result.session);
      });

      loginForm.querySelectorAll('[data-demo-user]').forEach(button => {
        button.addEventListener('click', () => {
          loginUserId.value = button.getAttribute('data-demo-user');
          loginPassword.value = '123456';
          showFormAlert(loginAlert, 'info', 'Đã điền sẵn tài khoản mẫu "' + button.getAttribute('data-demo-user') + '". Nhấn Đăng nhập để tiếp tục.');
        });
      });
    }

    if (forgotButton) {
      forgotButton.addEventListener('click', () => {
        if (typeof opts.openModal === 'function') {
          opts.openModal({
            title: 'Hỗ trợ quên mật khẩu (HITL-02)',
            body: buildForgotPasswordBody(),
            actions: [{ label: 'Tôi đã hiểu', variant: 'gold' }]
          });
        }
      });
    }

    if (registerForm) {
      registerForm.addEventListener('input', event => {
        const field = event.target && event.target.getAttribute('name');
        if (field) setFieldError(registerForm, field, '');
      });

      registerForm.addEventListener('submit', event => {
        event.preventDefault();
        clearFieldErrors(registerForm);
        const formData = new FormData(registerForm);
        const payload = {
          fullName: formData.get('fullName'),
          phone: formData.get('phone'),
          email: formData.get('email'),
          userId: formData.get('userId'),
          password: formData.get('password'),
          confirmPassword: formData.get('confirmPassword')
        };
        const result = register(payload);
        if (!result.ok) {
          Object.keys(result.errors || {}).forEach(field => setFieldError(registerForm, field, result.errors[field]));
          showFormAlert(registerAlert, 'error', result.message);
          const firstInvalid = registerForm.querySelector('.is-invalid');
          if (firstInvalid) firstInvalid.focus();
          return;
        }
        registerForm.reset();
        showFormAlert(registerAlert, null, '');
        notify('success', result.message);
        if (loginUserId) loginUserId.value = result.userId;
        if (loginPassword) loginPassword.value = '';
        showFormAlert(loginAlert, 'success', result.message + '. Vui lòng đăng nhập bằng tài khoản vừa tạo.');
        if (typeof opts.onRegisterSuccess === 'function') opts.onRegisterSuccess(result.userId);
      });
    }
  }

  function resetAuthForms() {
    const loginPassword = document.getElementById('login-password');
    if (loginPassword) loginPassword.value = '';
    showFormAlert(document.getElementById('login-alert'), null, '');
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
      registerForm.reset();
      clearFieldErrors(registerForm);
    }
    showFormAlert(document.getElementById('register-alert'), null, '');
  }

  global.S344Crypto = Object.freeze({ sha256: sha256 });
  global.S344Auth = Object.freeze({
    MESSAGES: MESSAGES,
    hashPassword: hashPassword,
    normalizePhone: normalizePhone,
    validateRegistration: validateRegistration,
    register: register,
    login: login,
    logout: logout,
    getCurrentSession: getCurrentSession,
    getCurrentUser: getCurrentUser,
    isAuthenticated: isAuthenticated,
    initAuthUI: initAuthUI,
    resetAuthForms: resetAuthForms
  });
})(window);

