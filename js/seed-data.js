/**
 * S344 Salon Management System (Mã dự án: S344-SALON)
 * File: js/seed-data.js
 *
 * Vai trò:
 *  1. S344DB  – Lớp truy cập dữ liệu an toàn trên LocalStorage / SessionStorage, mọi thao tác
 *               đọc/ghi đều bọc try-catch (NFR-3) và tự chuyển sang bộ nhớ tạm khi trình duyệt
 *               chặn Web Storage, đảm bảo ứng dụng không bao giờ bị lỗi trắng trang.
 *  2. S344Seed – Cơ chế HITL-01 (Master Data Seeding): tự động nạp dữ liệu gốc vào LocalStorage
 *               ngay lần đầu khởi chạy, tự phục hồi các bảng dữ liệu bị hỏng và hỗ trợ
 *               "Khôi phục dữ liệu gốc (Reset Seed Data)".
 *
 * Người quản trị dữ liệu gốc (HITL-01): Đỗ Bùi Gia Huy – Project Manager & Business Rep.
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------
   * Khóa lưu trữ (tương đương tên bảng trong CSDL quan hệ)
   * ------------------------------------------------------------------ */
  const STORAGE_KEYS = Object.freeze({
    USERS: 's344_users',
    SALONS: 's344_salons',
    SERVICES: 's344_services',
    SPECIALISTS: 's344_specialists',
    PRODUCTS: 's344_products',
    BOOKINGS: 's344_bookings',
    REVIEWS: 's344_reviews',
    TEAM: 's344_team',
    SEED_META: 's344_seed_meta'
  });

  const SESSION_KEYS = Object.freeze({
    CURRENT_SESSION: 's344_current_session',
    BOOKING_DRAFT: 's344_booking_draft',
    RETURN_ROUTE: 's344_return_route'
  });

  const SEED_VERSION = '2026.11-v2-danang';
  const HOTLINE = '1900 3440';

  /* ------------------------------------------------------------------
   * S344DB – Truy cập Web Storage an toàn (NFR-3)
   * ------------------------------------------------------------------ */
  const memoryFallback = { local: new Map(), session: new Map() };

  function resolveStorage(type) {
    try {
      const storage = type === 'session' ? global.sessionStorage : global.localStorage;
      if (!storage) return null;
      const probeKey = '__s344_probe__';
      storage.setItem(probeKey, '1');
      storage.removeItem(probeKey);
      return storage;
    } catch (error) {
      console.warn('[S344DB] Không thể truy cập ' + type + 'Storage, chuyển sang bộ nhớ tạm.', error);
      return null;
    }
  }

  const nativeStorage = {
    local: resolveStorage('local'),
    session: resolveStorage('session')
  };

  function deepClone(value) {
    if (value === undefined || value === null) return value;
    try {
      return JSON.parse(JSON.stringify(value));
    } catch (error) {
      return value;
    }
  }

  function rawGet(type, key) {
    const storage = nativeStorage[type];
    try {
      if (storage) return storage.getItem(key);
    } catch (error) {
      console.error('[S344DB] Lỗi đọc khóa "' + key + '".', error);
    }
    return memoryFallback[type].has(key) ? memoryFallback[type].get(key) : null;
  }

  function rawSet(type, key, value) {
    const storage = nativeStorage[type];
    if (storage) {
      try {
        storage.setItem(key, value);
        return true;
      } catch (error) {
        console.error('[S344DB] Lỗi ghi khóa "' + key + '" (có thể do đầy bộ nhớ).', error);
        return false;
      }
    }
    memoryFallback[type].set(key, value);
    return true;
  }

  function rawRemove(type, key) {
    const storage = nativeStorage[type];
    try {
      if (storage) storage.removeItem(key);
    } catch (error) {
      console.error('[S344DB] Lỗi xóa khóa "' + key + '".', error);
    }
    memoryFallback[type].delete(key);
  }

  function parseOrFallback(raw, fallback) {
    if (raw === null || raw === undefined) return deepClone(fallback);
    try {
      const parsed = JSON.parse(raw);
      if (parsed === null || parsed === undefined) return deepClone(fallback);
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return deepClone(fallback);
      const fallbackIsPlainObject = fallback !== null && typeof fallback === 'object' && !Array.isArray(fallback);
      if (fallbackIsPlainObject && (typeof parsed !== 'object' || Array.isArray(parsed))) return deepClone(fallback);
      return parsed;
    } catch (error) {
      console.error('[S344DB] Dữ liệu JSON bị hỏng, dùng giá trị mặc định.', error);
      return deepClone(fallback);
    }
  }

  function safeStringify(value) {
    try {
      return JSON.stringify(value);
    } catch (error) {
      console.error('[S344DB] Không thể tuần tự hóa dữ liệu.', error);
      return null;
    }
  }

  const S344DB = {
    isPersistent: Boolean(nativeStorage.local),
    read(key, fallback = null) {
      return parseOrFallback(rawGet('local', key), fallback);
    },
    write(key, value) {
      const serialized = safeStringify(value);
      if (serialized === null) return false;
      return rawSet('local', key, serialized);
    },
    remove(key) {
      rawRemove('local', key);
    },
    has(key) {
      return rawGet('local', key) !== null;
    },
    readSession(key, fallback = null) {
      return parseOrFallback(rawGet('session', key), fallback);
    },
    writeSession(key, value) {
      const serialized = safeStringify(value);
      if (serialized === null) return false;
      return rawSet('session', key, serialized);
    },
    removeSession(key) {
      rawRemove('session', key);
    }
  };

  /* ------------------------------------------------------------------
   * Tiện ích ngày giờ dùng cho dữ liệu mẫu (tính tương đối theo ngày chạy)
   * ------------------------------------------------------------------ */
  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function toISODate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function shiftDays(base, days) {
    const result = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    result.setDate(result.getDate() + days);
    return result;
  }

  function isoDateTime(base, days, hours, minutes) {
    const result = shiftDays(base, days);
    result.setHours(hours, minutes, 0, 0);
    return result.toISOString();
  }

  function minutesToTime(totalMinutes) {
    return pad2(Math.floor(totalMinutes / 60)) + ':' + pad2(totalMinutes % 60);
  }

  function unsplash(photoId, width) {
    return 'https://images.unsplash.com/' + photoId + '?auto=format&fit=crop&w=' + (width || 1200) + '&q=80';
  }

  /* ------------------------------------------------------------------
   * Dữ liệu gốc (Master Data)
   * ------------------------------------------------------------------ */
  function buildTeam() {
    return [
      {
        id: 'tm-01',
        name: 'Đỗ Bùi Gia Huy',
        role: 'Project Manager & Business Rep',
        duty: 'Quản trị dữ liệu gốc (HITL-01) & Kiểm duyệt phản hồi khách hàng (HITL-04)',
        hitl: ['HITL-01', 'HITL-04'],
        email: 'giahuy.pm@s344salon.vn',
        phone: '0903 344 001'
      },
      {
        id: 'tm-02',
        name: 'Phan Trường Giang',
        role: 'Project Sponsor & User Rep (Đại diện Salon)',
        duty: 'Xác minh tài khoản & cấp lại quyền truy cập (HITL-02); Điều phối lễ tân, đổi/hủy lịch, thanh toán tại quầy (HITL-03)',
        hitl: ['HITL-02', 'HITL-03'],
        email: 'truonggiang.salon@s344salon.vn',
        phone: '0903 344 002'
      },
      {
        id: 'tm-03',
        name: 'Trần Ngọc Huy',
        role: 'Technical Lead / Developer / QA',
        duty: 'Hỗ trợ kỹ thuật, cơ sở dữ liệu & cấp lại mật khẩu sau xác minh (HITL-02)',
        hitl: ['HITL-02'],
        email: 'ngochuy.tech@s344salon.vn',
        phone: '0903 344 003'
      },
      {
        id: 'tm-04',
        name: 'Huỳnh Minh Đức Mạnh',
        role: 'Business Analyst / UI-UX / DevOps',
        duty: 'Đặc tả nghiệp vụ, thiết kế trải nghiệm người dùng & vận hành triển khai',
        hitl: [],
        email: 'ducmanh.ba@s344salon.vn',
        phone: '0903 344 004'
      }
    ];
  }

  function buildSalons() {
    return [
      {
        id: 'salon-01',
        name: 'S344 Luxury Salon & Spa – Hải Châu',
        shortName: 'Chi nhánh Hải Châu',
        city: 'TP. Đà Nẵng',
        address: '88 Bạch Đằng, Phường Hải Châu, TP. Đà Nẵng',
        phone: '0236 3822 341',
        openTime: '08:00',
        closeTime: '22:00',
        coverImage: unsplash('photo-1600948836101-f9ffda59d250', 1600),
        description: 'Chi nhánh flagship của hệ thống S344 tọa lạc bên bờ sông Hàn, trung tâm Hải Châu – Đà Nẵng, mang phong cách hoàng gia với sắc vàng kim và trắng kem. Không gian kết hợp giữa salon tóc nghệ thuật và trung tâm chăm sóc da chuẩn y khoa, phục vụ khách hàng doanh nhân và giới yêu cái đẹp.',
        highlights: ['Bãi đỗ xe hầm miễn phí', 'Trà chiều cao cấp phục vụ miễn phí', 'Wi-Fi tốc độ cao', 'Thanh toán thẻ/QR tại quầy'],
        facilities: [
          {
            name: 'Sảnh chờ thượng lưu',
            description: 'Sảnh chờ rộng 120m² với sofa nhung, quầy trà thảo mộc và thư viện tạp chí thời trang.',
            image: unsplash('photo-1560066984-138dadb4c035', 900)
          },
          {
            name: 'Khu tạo mẫu tóc nghệ thuật',
            description: '12 ghế cắt tóc thủy lực nhập khẩu Ý, gương LED cảm ứng và hệ thống hút ẩm riêng.',
            image: unsplash('photo-1521590832167-7bcbfaa6381f', 900)
          },
          {
            name: 'Phòng chăm sóc da VIP',
            description: 'Phòng riêng tư trang bị máy soi da 3D, máy điện di tinh chất và giường điều chỉnh nhiệt.',
            image: unsplash('photo-1570172619644-dfd03ed5d881', 900)
          },
          {
            name: 'Quầy trưng bày mỹ phẩm',
            description: 'Không gian trải nghiệm thử sản phẩm chăm sóc sắc đẹp chính hãng với chuyên viên tư vấn.',
            image: unsplash('photo-1556228578-8c89e6adf883', 900)
          }
        ]
      },
      {
        id: 'salon-02',
        name: 'S344 Herbal Spa – Sơn Trà',
        shortName: 'Chi nhánh Sơn Trà',
        city: 'TP. Đà Nẵng',
        address: '25 Võ Nguyên Giáp, Phường Sơn Trà, TP. Đà Nẵng',
        phone: '0236 3944 342',
        openTime: '08:00',
        closeTime: '22:00',
        coverImage: unsplash('photo-1540555700478-4be289fbecef', 1600),
        description: 'Ốc đảo thư giãn hướng biển Mỹ Khê – Sơn Trà với kiến trúc nhiệt đới, sân vườn xanh mát và liệu trình spa thảo dược truyền thống Việt Nam kết hợp kỹ thuật trị liệu hiện đại.',
        highlights: ['Liệu trình thảo dược hữu cơ', 'Phòng trị liệu đôi cho cặp đôi', 'Không gian sân vườn yên tĩnh', 'Tư vấn mỹ phẩm cá nhân hóa'],
        facilities: [
          {
            name: 'Phòng trị liệu đá nóng',
            description: 'Liệu trình đá bazan núi lửa giúp lưu thông khí huyết, giảm căng cơ sâu.',
            image: unsplash('photo-1544161515-4ab6ce6db874', 900)
          },
          {
            name: 'Khu xông hơi thảo mộc',
            description: 'Phòng xông hơi ướt với 12 loại thảo mộc tươi được thay mới mỗi ngày.',
            image: unsplash('photo-1540555700478-4be289fbecef', 900)
          },
          {
            name: 'Phòng massage đôi',
            description: 'Phòng riêng cho cặp đôi với bồn ngâm cánh hoa và hệ thống âm thanh thư giãn.',
            image: unsplash('photo-1519823551278-64ac92734fb1', 900)
          },
          {
            name: 'Vườn thiền & trà thảo mộc',
            description: 'Khu vườn thiền ngoài trời phục vụ trà thảo mộc sau mỗi liệu trình.',
            image: unsplash('photo-1515377905703-c4788e51af15', 900)
          }
        ]
      },
      {
        id: 'salon-03',
        name: 'S344 Beauty Lounge – Ngũ Hành Sơn',
        shortName: 'Chi nhánh Ngũ Hành Sơn',
        city: 'TP. Đà Nẵng',
        address: '12 Trường Sa, Phường Ngũ Hành Sơn, TP. Đà Nẵng',
        phone: '0236 3966 343',
        openTime: '08:00',
        closeTime: '22:00',
        coverImage: unsplash('photo-1522337360788-8b13dee7a37e', 1600),
        description: 'Beauty Lounge mang hơi thở Đông Dương cổ điển dưới chân danh thắng Ngũ Hành Sơn, chuyên tạo mẫu tóc thời thượng, gội đầu dưỡng sinh và các liệu trình spa thư giãn dành cho người dân và du khách Đà Nẵng.',
        highlights: ['Kiến trúc Đông Dương cổ điển', 'Gội đầu dưỡng sinh bấm huyệt', 'Phục vụ đến 22:00 mỗi ngày', 'Gần danh thắng Ngũ Hành Sơn & biển Non Nước'],
        facilities: [
          {
            name: 'Salon tóc nghệ thuật',
            description: 'Khu vực tạo mẫu tóc với ánh sáng tự nhiên và sản phẩm hóa chất hữu cơ cao cấp.',
            image: unsplash('photo-1522337360788-8b13dee7a37e', 900)
          },
          {
            name: 'Khu gội đầu dưỡng sinh',
            description: 'Giường gội massage toàn thân kết hợp bấm huyệt vùng cổ vai gáy.',
            image: unsplash('photo-1562322140-8baeececf3df', 900)
          },
          {
            name: 'Phòng spa thư giãn',
            description: 'Phòng trị liệu ấm cúng với tinh dầu thiên nhiên và nhạc thiền.',
            image: unsplash('photo-1600334089648-b0d9d3028eb2', 900)
          }
        ]
      }
    ];
  }

  function buildServices() {
    return [
      {
        id: 'sv-01',
        name: 'Cắt & tạo kiểu tóc cao cấp',
        category: 'Tóc',
        description: 'Tư vấn kiểu tóc theo khuôn mặt, cắt tỉa và sấy tạo kiểu chuyên nghiệp.',
        price: 250000,
        duration: 30,
        salonIds: ['salon-01', 'salon-03']
      },
      {
        id: 'sv-02',
        name: 'Nhuộm tóc thảo dược Organic',
        category: 'Tóc',
        description: 'Nhuộm màu thời trang bằng thuốc nhuộm hữu cơ, kèm hấp phục hồi Keratin.',
        price: 850000,
        duration: 90,
        salonIds: ['salon-01', 'salon-03']
      },
      {
        id: 'sv-03',
        name: 'Chăm sóc da mặt chuyên sâu',
        category: 'Da',
        description: 'Làm sạch sâu, tẩy tế bào chết, đắp mặt nạ và điện di tinh chất dưỡng ẩm.',
        price: 550000,
        duration: 60,
        salonIds: ['salon-01', 'salon-02']
      },
      {
        id: 'sv-04',
        name: 'Trị liệu mụn & thải độc da',
        category: 'Da',
        description: 'Lấy nhân mụn chuẩn y khoa, chiếu ánh sáng sinh học và thải độc tố cho làn da.',
        price: 690000,
        duration: 75,
        salonIds: ['salon-01', 'salon-02']
      },
      {
        id: 'sv-05',
        name: 'Massage body đá nóng',
        category: 'Spa',
        description: 'Massage toàn thân bằng tinh dầu kết hợp đá bazan nóng giúp giảm căng cơ.',
        price: 780000,
        duration: 90,
        salonIds: ['salon-02', 'salon-03']
      },
      {
        id: 'sv-06',
        name: 'Gội đầu dưỡng sinh thảo mộc',
        category: 'Spa',
        description: 'Gội đầu bằng thảo mộc bồ kết, massage cổ vai gáy và bấm huyệt thư giãn.',
        price: 180000,
        duration: 45,
        salonIds: ['salon-01', 'salon-02', 'salon-03']
      },
      {
        id: 'sv-07',
        name: 'Tư vấn mỹ phẩm cá nhân hóa',
        category: 'Tư vấn mỹ phẩm',
        description: 'Soi da bằng máy 3D và xây dựng chu trình chăm sóc da phù hợp tại nhà.',
        price: 150000,
        duration: 30,
        salonIds: ['salon-02']
      },
      {
        id: 'sv-08',
        name: 'Xông hơi & ngâm chân thảo dược',
        category: 'Spa',
        description: 'Xông hơi thảo mộc toàn thân và ngâm chân muối khoáng, gừng sả.',
        price: 350000,
        duration: 60,
        salonIds: ['salon-02', 'salon-03']
      }
    ];
  }

  function buildSpecialists() {
    return [
      {
        id: 'sp-01',
        name: 'Nguyễn Thảo Vy',
        specialty: 'Tóc',
        title: 'Senior Hair Stylist',
        salonId: 'salon-01',
        avatar: unsplash('photo-1494790108377-be9c29b29330', 400),
        experienceYears: 9,
        bio: 'Từng tu nghiệp tại Vidal Sassoon Academy London, chuyên tạo mẫu tóc ngắn và nhuộm màu thời trang.',
        baseRating: 4.8,
        baseReviewCount: 24
      },
      {
        id: 'sp-02',
        name: 'Lê Minh Khang',
        specialty: 'Da',
        title: 'Chuyên viên Da liễu Thẩm mỹ',
        salonId: 'salon-01',
        avatar: unsplash('photo-1507003211169-0a1dd7228f2d', 400),
        experienceYears: 7,
        bio: 'Kỹ thuật viên chăm sóc da chuẩn y khoa, thế mạnh trị liệu mụn và phục hồi da nhạy cảm.',
        baseRating: 4.6,
        baseReviewCount: 18
      },
      {
        id: 'sp-03',
        name: 'Trần Bảo Ngọc',
        specialty: 'Spa',
        title: 'Spa Therapist trưởng',
        salonId: 'salon-02',
        avatar: unsplash('photo-1438761681033-6461ffad8d80', 400),
        experienceYears: 11,
        bio: 'Chuyên gia trị liệu đá nóng và massage Thụy Điển, chứng chỉ CIDESCO quốc tế.',
        baseRating: 4.9,
        baseReviewCount: 31
      },
      {
        id: 'sp-04',
        name: 'Phạm Quốc Anh',
        specialty: 'Tư vấn mỹ phẩm',
        title: 'Beauty Consultant',
        salonId: 'salon-02',
        avatar: unsplash('photo-1500648767791-00dcc994a43e', 400),
        experienceYears: 6,
        bio: 'Dược sĩ mỹ phẩm, tư vấn chu trình chăm sóc da cá nhân hóa dựa trên phân tích da 3D.',
        baseRating: 4.5,
        baseReviewCount: 12
      },
      {
        id: 'sp-05',
        name: 'Võ Hoàng Yến',
        specialty: 'Spa',
        title: 'Spa Therapist',
        salonId: 'salon-03',
        avatar: unsplash('photo-1544005313-94ddf0286df2', 400),
        experienceYears: 8,
        bio: 'Thành thạo các liệu pháp thảo dược cổ truyền, xông hơi và massage bấm huyệt dưỡng sinh.',
        baseRating: 4.7,
        baseReviewCount: 20
      },
      {
        id: 'sp-06',
        name: 'Đặng Gia Hân',
        specialty: 'Tóc',
        title: 'Hair Artist',
        salonId: 'salon-03',
        avatar: unsplash('photo-1534528741775-53994a69daeb', 400),
        experienceYears: 5,
        bio: 'Phong cách trẻ trung, chuyên uốn phồng Hàn Quốc và phục hồi tóc hư tổn.',
        baseRating: 4.4,
        baseReviewCount: 15
      }
    ];
  }

  function buildProducts() {
    return [
      {
        id: 'pd-01',
        name: 'Serum Dưỡng Da Vitamin C 30ml',
        category: 'Serum',
        description: 'Làm sáng da, mờ thâm nám và chống oxy hóa với 15% Vitamin C nguyên chất.',
        price: 450000,
        image: unsplash('photo-1620916566398-39f1143ab7be', 600)
      },
      {
        id: 'pd-02',
        name: 'Kem Dưỡng Ẩm Phục Hồi Ceramide',
        category: 'Kem dưỡng',
        description: 'Cấp ẩm 72 giờ, củng cố hàng rào bảo vệ da nhạy cảm.',
        price: 380000,
        image: unsplash('photo-1611930022073-b7a4ba5fcccd', 600)
      },
      {
        id: 'pd-03',
        name: 'Tinh Dầu Oải Hương Nguyên Chất',
        category: 'Tinh dầu',
        description: 'Tinh dầu Lavender Pháp giúp thư giãn, ngủ ngon và dưỡng da.',
        price: 290000,
        image: unsplash('photo-1608571423902-eed4a5ad8108', 600)
      },
      {
        id: 'pd-04',
        name: 'Dầu Gội Thảo Dược Bồ Kết',
        category: 'Dầu gội',
        description: 'Chiết xuất bồ kết, hà thủ ô và vỏ bưởi giúp giảm gãy rụng, tóc chắc khỏe.',
        price: 220000,
        image: unsplash('photo-1535585209827-a15fcdbc4c2d', 600)
      },
      {
        id: 'pd-05',
        name: 'Mặt Nạ Ngủ Collagen',
        category: 'Mặt nạ',
        description: 'Phục hồi và tái tạo da qua đêm với Collagen thủy phân và HA.',
        price: 320000,
        image: unsplash('photo-1571781926291-c477ebfd024b', 600)
      },
      {
        id: 'pd-06',
        name: 'Xịt Dưỡng Tóc Argan Oil',
        category: 'Dưỡng tóc',
        description: 'Dầu Argan Morocco giúp tóc suôn mượt, bảo vệ tóc khỏi nhiệt.',
        price: 260000,
        image: unsplash('photo-1598440947619-2c35fc9aa908', 600)
      }
    ];
  }

  function buildUsers(hashPassword, now) {
    return [
      {
        userId: 'khachhang1',
        fullName: 'Nguyễn Thị Lan Anh',
        phone: '0901234567',
        email: 'lananh.khachhang1@gmail.com',
        passwordHash: hashPassword('khachhang1', '123456'),
        role: 'customer',
        createdAt: isoDateTime(now, -30, 9, 0)
      },
      {
        userId: 'khachhang2',
        fullName: 'Trần Quốc Bảo',
        phone: '0912345678',
        email: 'quocbao.khachhang2@gmail.com',
        passwordHash: hashPassword('khachhang2', '123456'),
        role: 'customer',
        createdAt: isoDateTime(now, -25, 14, 30)
      }
    ];
  }

  function buildBookings(now, catalog) {
    const year = now.getFullYear();

    function compose(spec) {
      const user = catalog.users.find(u => u.userId === spec.userId);
      const salon = catalog.salons.find(s => s.id === spec.salonId);
      const specialist = catalog.specialists.find(s => s.id === spec.specialistId);
      const services = spec.serviceIds
        .map(id => catalog.services.find(s => s.id === id))
        .filter(Boolean)
        .map(s => ({ id: s.id, name: s.name, category: s.category, price: s.price, duration: s.duration }));
      const products = spec.productItems
        .map(item => {
          const product = catalog.products.find(p => p.id === item.productId);
          if (!product) return null;
          return {
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: item.quantity,
            subtotal: product.price * item.quantity
          };
        })
        .filter(Boolean);
      const totalDuration = services.reduce((sum, s) => sum + s.duration, 0);
      const serviceTotal = services.reduce((sum, s) => sum + s.price, 0);
      const productTotal = products.reduce((sum, p) => sum + p.subtotal, 0);
      const [hours, minutes] = spec.time.split(':').map(Number);

      return {
        id: 'BK-' + year + '-' + spec.code,
        userId: user.userId,
        customerName: user.fullName,
        customerPhone: user.phone,
        salonId: salon.id,
        salonName: salon.name,
        salonAddress: salon.address,
        services: services,
        specialistId: specialist.id,
        specialistName: specialist.name,
        products: products,
        totalDuration: totalDuration,
        serviceTotal: serviceTotal,
        productTotal: productTotal,
        totalAmount: serviceTotal + productTotal,
        date: toISODate(shiftDays(now, spec.dayOffset)),
        time: spec.time,
        endTime: minutesToTime(hours * 60 + minutes + totalDuration),
        status: 'confirmed',
        paymentMethod: 'Thanh toán tại quầy',
        note: spec.note || '',
        createdAt: isoDateTime(now, spec.createdOffset, spec.createdHour, 15)
      };
    }

    return [
      compose({
        code: '1001', userId: 'khachhang1', salonId: 'salon-01', specialistId: 'sp-01',
        serviceIds: ['sv-01', 'sv-06'], productItems: [{ productId: 'pd-04', quantity: 1 }],
        dayOffset: -6, time: '10:00', createdOffset: -9, createdHour: 20,
        note: 'Lịch hẹn mẫu đã hoàn thành – đã có đánh giá.'
      }),
      compose({
        code: '1002', userId: 'khachhang2', salonId: 'salon-01', specialistId: 'sp-02',
        serviceIds: ['sv-03'], productItems: [],
        dayOffset: -4, time: '14:00', createdOffset: -7, createdHour: 11,
        note: 'Lịch hẹn mẫu đã hoàn thành – đã có đánh giá.'
      }),
      compose({
        code: '1003', userId: 'khachhang2', salonId: 'salon-02', specialistId: 'sp-03',
        serviceIds: ['sv-05', 'sv-08'], productItems: [{ productId: 'pd-03', quantity: 2 }],
        dayOffset: -10, time: '16:00', createdOffset: -12, createdHour: 9,
        note: 'Lịch hẹn mẫu đã hoàn thành – đã có đánh giá.'
      }),
      compose({
        code: '1004', userId: 'khachhang2', salonId: 'salon-02', specialistId: 'sp-04',
        serviceIds: ['sv-07'], productItems: [{ productId: 'pd-02', quantity: 1 }],
        dayOffset: 2, time: '15:00', createdOffset: -1, createdHour: 16,
        note: 'Lịch hẹn mẫu sắp tới của khachhang2.'
      }),
      compose({
        code: '1005', userId: 'khachhang1', salonId: 'salon-01', specialistId: 'sp-01',
        serviceIds: ['sv-01', 'sv-06'], productItems: [{ productId: 'pd-01', quantity: 1 }],
        dayOffset: 1, time: '09:00', createdOffset: 0, createdHour: 0,
        note: 'Lịch hẹn mẫu ngày mai 09:00 với Chuyên viên Nguyễn Thảo Vy – dùng để kiểm thử trùng lịch HR-5 (E2).'
      })
    ];
  }

  function buildReviews(now, bookings) {
    function fromBooking(bookingCode, review) {
      const booking = bookings.find(b => b.id.endsWith('-' + bookingCode));
      return {
        id: review.id,
        bookingId: booking.id,
        userId: booking.userId,
        customerName: booking.customerName,
        salonId: booking.salonId,
        specialistId: booking.specialistId,
        specialistName: booking.specialistName,
        serviceNames: booking.services.map(s => s.name),
        rating: review.rating,
        comment: review.comment,
        createdAt: isoDateTime(now, review.dayOffset, 20, 0),
        isVisible: true,
        moderationStatus: 'approved',
        moderatedBy: 'Đỗ Bùi Gia Huy'
      };
    }

    return [
      fromBooking('1001', {
        id: 'RV-0001', rating: 5, dayOffset: -6,
        comment: 'Chị Thảo Vy tư vấn kiểu tóc rất có tâm, cắt nhanh gọn và gội đầu thư giãn tuyệt vời. Không gian sang trọng, trà chiều ngon!'
      }),
      fromBooking('1002', {
        id: 'RV-0002', rating: 4, dayOffset: -4,
        comment: 'Anh Khang làm da rất nhẹ nhàng, giải thích kỹ tình trạng da. Chỉ tiếc là phải chờ khoảng 10 phút vì quầy lễ tân đông khách.'
      }),
      fromBooking('1003', {
        id: 'RV-0003', rating: 5, dayOffset: -10,
        comment: 'Liệu trình đá nóng của chị Bảo Ngọc đỉnh thật sự, vai gáy nhẹ hẳn. Tinh dầu oải hương mua kèm thơm dịu, sẽ quay lại!'
      })
    ];
  }

  /* ------------------------------------------------------------------
   * S344Seed – HITL-01 Master Data Seeding
   * ------------------------------------------------------------------ */
  function resolveHashFunction() {
    const auth = global.S344Auth;
    if (!auth || typeof auth.hashPassword !== 'function') {
      throw new Error('S344Auth.hashPassword chưa sẵn sàng – kiểm tra thứ tự nạp js/auth.js.');
    }
    return auth.hashPassword;
  }

  function buildFullDataset() {
    const now = new Date();
    const hashPassword = resolveHashFunction();
    const catalog = {
      team: buildTeam(),
      salons: buildSalons(),
      services: buildServices(),
      specialists: buildSpecialists(),
      products: buildProducts(),
      users: buildUsers(hashPassword, now)
    };
    catalog.bookings = buildBookings(now, catalog);
    catalog.reviews = buildReviews(now, catalog.bookings);
    return catalog;
  }

  const KEY_TO_DATASET = [
    [STORAGE_KEYS.TEAM, 'team'],
    [STORAGE_KEYS.SALONS, 'salons'],
    [STORAGE_KEYS.SERVICES, 'services'],
    [STORAGE_KEYS.SPECIALISTS, 'specialists'],
    [STORAGE_KEYS.PRODUCTS, 'products'],
    [STORAGE_KEYS.USERS, 'users'],
    [STORAGE_KEYS.BOOKINGS, 'bookings'],
    [STORAGE_KEYS.REVIEWS, 'reviews']
  ];

  const MASTER_KEYS = [STORAGE_KEYS.TEAM, STORAGE_KEYS.SALONS, STORAGE_KEYS.SERVICES, STORAGE_KEYS.SPECIALISTS, STORAGE_KEYS.PRODUCTS];

  function writeMeta(reason) {
    S344DB.write(STORAGE_KEYS.SEED_META, {
      version: SEED_VERSION,
      seededAt: new Date().toISOString(),
      reason: reason,
      steward: 'Đỗ Bùi Gia Huy (HITL-01)'
    });
  }

  function seedAll(reason) {
    const dataset = buildFullDataset();
    let success = true;
    KEY_TO_DATASET.forEach(([key, field]) => {
      if (!S344DB.write(key, dataset[field])) success = false;
    });
    writeMeta(reason);
    return success;
  }

  /**
   * Gọi khi khởi động ứng dụng: nạp toàn bộ dữ liệu gốc ở lần chạy đầu tiên,
   * hoặc tự phục hồi các bảng bị mất/hỏng ở những lần chạy sau.
   */
  function ensureSeeded() {
    const meta = S344DB.read(STORAGE_KEYS.SEED_META, null);
    if (!meta || typeof meta !== 'object' || !meta.version) {
      const ok = seedAll('first-launch');
      return { seeded: true, healedKeys: [], persisted: ok };
    }

    if (meta.version !== SEED_VERSION) {
      upgradeMasterData();
      return { seeded: false, upgraded: true, healedKeys: [], persisted: true };
    }

    const healedKeys = [];
    let dataset = null;
    KEY_TO_DATASET.forEach(([key, field]) => {
      const current = S344DB.read(key, null);
      const isMaster = MASTER_KEYS.includes(key);
      const broken = !Array.isArray(current) || (isMaster && current.length === 0);
      if (broken) {
        if (!dataset) dataset = buildFullDataset();
        S344DB.write(key, dataset[field]);
        healedKeys.push(key);
      }
    });
    if (healedKeys.length) writeMeta('self-heal');
    return { seeded: false, healedKeys: healedKeys, persisted: true };
  }

  /**
   * Nâng cấp phiên bản dữ liệu gốc: cập nhật danh mục (chi nhánh, dịch vụ, chuyên viên, sản phẩm, đội dự án)
   * nhưng giữ nguyên tài khoản, lịch hẹn và phản hồi của khách; đồng bộ lại tên/địa chỉ chi nhánh trong lịch hẹn.
   */
  function upgradeMasterData() {
    const dataset = buildFullDataset();
    MASTER_KEYS.forEach(key => {
      const field = KEY_TO_DATASET.find(pair => pair[0] === key)[1];
      S344DB.write(key, dataset[field]);
    });
    const bookings = S344DB.read(STORAGE_KEYS.BOOKINGS, []);
    if (Array.isArray(bookings)) {
      const synced = bookings.map(booking => {
        const salon = booking && dataset.salons.find(s => s.id === booking.salonId);
        if (!salon) return booking;
        return Object.assign({}, booking, { salonName: salon.name, salonAddress: salon.address });
      });
      S344DB.write(STORAGE_KEYS.BOOKINGS, synced);
    }
    writeMeta('version-upgrade');
  }

  /** Khôi phục toàn bộ dữ liệu gốc (Reset Seed Data). */
  function resetSeedData() {
    Object.values(STORAGE_KEYS).forEach(key => S344DB.remove(key));
    Object.values(SESSION_KEYS).forEach(key => S344DB.removeSession(key));
    return seedAll('manual-reset');
  }

  function getSeedMeta() {
    return S344DB.read(STORAGE_KEYS.SEED_META, null);
  }

  global.S344DB = S344DB;
  global.S344Seed = Object.freeze({
    STORAGE_KEYS: STORAGE_KEYS,
    SESSION_KEYS: SESSION_KEYS,
    SEED_VERSION: SEED_VERSION,
    HOTLINE: HOTLINE,
    ensureSeeded: ensureSeeded,
    resetSeedData: resetSeedData,
    getSeedMeta: getSeedMeta
  });
})(window);

