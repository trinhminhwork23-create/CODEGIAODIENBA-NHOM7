/**
 * AUTO 99 — MOCK DATA (LUXURY EDITION)
 * Vehicles, Users, Audit Log with exact requirements
 */

// ===== USERS =====
const USERS = {
  admin:   { id: 'admin',   name: 'Anh Thành Đạt', role: 'admin',   roleLabel: 'Ban Giám đốc',    avatar: 'TĐ' },
  thumua:  { id: 'thumua',  name: 'Anh Ngọc',      role: 'thumua',  roleLabel: 'Bộ phận Thu mua', avatar: 'AN' },
  kythuat: { id: 'kythuat', name: 'Anh Nguyên',    role: 'kythuat', roleLabel: 'Bộ phận Kỹ thuật',avatar: 'AN' },
  ketoan:  { id: 'ketoan',  name: 'Anh Thịnh',     role: 'ketoan',  roleLabel: 'Bộ phận Kế toán', avatar: 'AT' },
  sales:   { id: 'sales',   name: 'Chị Ngân',      role: 'sales',   roleLabel: 'Bộ phận Sales',   avatar: 'CN' },
};

// ===== VEHICLE STATUS CONFIG =====
const STATUS_CONFIG = {
  pending:   { key: 'pending',   label: 'Chờ tân trang',  badgeClass: 'badge-pending' },
  restoring: { key: 'restoring', label: 'Đang Spa',        badgeClass: 'badge-restoring' },
  available: { key: 'available', label: 'Sẵn sàng bán',   badgeClass: 'badge-available' },
  booking:   { key: 'booking',   label: 'Đang giữ chỗ',   badgeClass: 'badge-booking' },
  deposited: { key: 'deposited', label: 'Đã nhận cọc',     badgeClass: 'badge-deposited' },
  sold:      { key: 'sold',      label: 'Đã bán',          badgeClass: 'badge-sold' },
};

// ===== LOCATIONS =====
const LOCATIONS = ['Showroom 1 - Đống Đa', 'Showroom 2 - Thanh Xuân', 'Bãi xe 1 - Hà Đông', 'Bãi xe 2 - Hà Đông'];

// ===== VEHICLES =====
const VEHICLES = [
  {
    id: 'VH001',
    make: 'Mercedes-Benz', model: 'C300 AMG', year: 2020,
    vin: 'WDD2050421F123456', plate: '51G-123.45',
    color: 'Trắng / Nội thất Đỏ',
    km: 28500,
    status: 'available',
    location: LOCATIONS[0],
    purchasePrice: 980000000,
    spaFees: 18500000,
    coldPenalty: 0,
    legalStatus: 'Hợp lệ, chính chủ',
    penaltyStatus: true,
    registrationExpiry: '2026-04-01', // Đã hết hạn (quá hạn)
    notes: 'Xe thu từ khách VIP, biển số phong thủy đẹp. Cần sơn dặm lại cản trước.',
    attachments: 'HoSo_Goc_C300.pdf',
    daysOnLot: 52,   // AGING ALERT
    addedDate: '2026-03-27',
    imageUrl: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&q=80&w=800',
    spaHistory: [
      { name: 'Vệ sinh tổng thể + khử mùi', cost: 3500000, date: '2026-03-28', tech: 'Anh Nguyên' },
      { name: 'Đánh bóng sơn 3 bước Ceramic', cost: 8500000, date: '2026-03-30', tech: 'Anh Nguyên' }
    ],
  },
  {
    id: 'VH002',
    make: 'BMW', model: '320i Sport Line', year: 2020,
    vin: 'WBA5R1C55JA123789', plate: '51F-456.78',
    color: 'Xanh Phytonic',
    km: 15200,
    status: 'booking',
    location: LOCATIONS[0],
    purchasePrice: 1350000000,
    spaFees: 22000000,
    coldPenalty: 0,
    legalStatus: 'Hợp lệ, chính chủ',
    penaltyStatus: false,
    registrationExpiry: '2026-06-15', // Sắp hết hạn < 30 days
    daysOnLot: 12,
    addedDate: '2026-05-13',
    imageUrl: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=800',
    bookingDeadline: Date.now() + (38 * 3600 + 24 * 60) * 1000, // ~38h24m remaining
    bookingCustomer: 'Nguyễn Quốc Bảo',
    bookingPhone: '0901-234-567',
    bookingDeposit: 50000000,
    salesRep: 'Chị Ngân',
    spaHistory: [
      { name: 'Đánh bóng ngoại thất', cost: 7200000, date: '2026-05-15', tech: 'Anh Nguyên' }
    ],
  },
  {
    id: 'VH003',
    make: 'Lexus', model: 'RX350', year: 2019,
    vin: 'JTHB21B1XK2123456', plate: '30A-789.01',
    color: 'Vàng Cát / Nội thất Nâu',
    km: 42100,
    status: 'deposited',
    location: LOCATIONS[0],
    purchasePrice: 2850000000,
    spaFees: 31000000,
    coldPenalty: 5000000,
    legalStatus: 'Ủy quyền',
    penaltyStatus: true,
    registrationExpiry: '2026-12-05',
    daysOnLot: 8,
    addedDate: '2026-05-17',
    imageUrl: 'images/lexus_rx350.png',
    bookingDeadline: null,
    bookingCustomer: 'Trần Thị Lan',
    bookingPhone: '0912-345-678',
    bookingDeposit: 100000000,
    depositDate: '2026-05-22',
    salesRep: 'Chị Ngân',
    spaHistory: [
      { name: 'Phục hồi da ghế nội thất', cost: 12000000, date: '2026-05-19', tech: 'Anh Nguyên' }
    ],
  },
  {
    id: 'VH004',
    make: 'Mercedes-Benz', model: 'GLC 300 4Matic', year: 2021,
    vin: 'WDC2539521F123456', plate: '51K-234.56',
    color: 'Đen / Nội thất Kem',
    km: 33800,
    status: 'available',
    location: LOCATIONS[1],
    purchasePrice: 1920000000,
    spaFees: 19500000,
    coldPenalty: 0,
    legalStatus: 'Hợp lệ',
    penaltyStatus: false,
    registrationExpiry: '2026-11-20',
    daysOnLot: 15,
    addedDate: '2026-05-10',
    imageUrl: 'images/mercedes_glc300.png',
    spaHistory: [
      { name: 'Đánh bóng + phủ Nano', cost: 9800000, date: '2026-05-12', tech: 'Anh Nguyên' }
    ],
  },
  {
    id: 'VH005',
    make: 'Porsche', model: 'Panamera', year: 2022,
    vin: 'WP1ZZZ92ZMLA12345', plate: '51P-111.11',
    color: 'Trắng Carrara',
    km: 18900,
    status: 'restoring',
    location: LOCATIONS[2],
    purchasePrice: 4200000000,
    spaFees: 12000000,
    coldPenalty: 0,
    legalStatus: 'Hợp lệ',
    penaltyStatus: false,
    registrationExpiry: '2026-09-10',
    daysOnLot: 5,
    addedDate: '2026-05-20',
    imageUrl: 'images/porsche_panamera.png',
    spaHistory: [
      { name: 'Kiểm tra kỹ thuật tổng quát', cost: 5000000, date: '2026-05-21', tech: 'Anh Nguyên' }
    ],
  },
  {
    id: 'VH006',
    make: 'Audi', model: 'Q7 45 TFSI', year: 2023,
    vin: 'WAUZZZ4G5JN123456', plate: '51B-890.12',
    color: 'Đen Mythos',
    km: 9500,
    status: 'pending',
    location: LOCATIONS[2],
    purchasePrice: 2780000000,
    spaFees: 0,
    coldPenalty: 0,
    legalStatus: 'Hợp lệ, có thể sang tên',
    penaltyStatus: false,
    registrationExpiry: '2027-02-15',
    daysOnLot: 2,
    addedDate: '2026-05-23',
    imageUrl: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&q=80&w=800',
    spaHistory: [],
  }
];

// ===== AUDIT LOG =====
const AUDIT_LOG = [
  { id: 'AL001', time: '2026-05-25 06:02:14', user: 'Chị Ngân',     role: 'sales',   action: 'booking',  detail: 'Khóa xe BMW 320i (VH002) cho KH Nguyễn Quốc Bảo — cọc 50tr', actionType: 'action-booking', vehicleImpact: 'BMW 320i (VH002)', oldValue: 'Sẵn sàng bán', newValue: 'Đang giữ chỗ' },
  { id: 'AL002', time: '2026-05-24 17:45:30', user: 'System',       role: 'system',  action: 'unlock',   detail: 'Từ: Đang giữ chỗ -> Thành: Sẵn sàng bán (Lý do: Quá hạn booking 48h)', actionType: 'action-unlock', system: true, vehicleImpact: 'BMW 320i (VH002)', oldValue: 'Đang giữ chỗ', newValue: 'Sẵn sàng bán' },
  { id: 'AL003', time: '2026-05-24 15:22:08', user: 'Anh Nguyên',   role: 'kythuat', action: 'update',   detail: 'Cập nhật phí Spa VH005 Porsche Panamera: +5,000,000đ', actionType: 'action-update', vehicleImpact: 'Porsche Panamera (VH005)', oldValue: 'Phí Spa: 7.000.000đ', newValue: 'Phí Spa: 12.000.000đ' },
  { id: 'AL004', time: '2026-05-23 16:30:22', user: 'Anh Thịnh',    role: 'ketoan',  action: 'deposit',  detail: 'Xác nhận nhận cọc Lexus RX350 (VH003) — 100,000,000đ', actionType: 'action-deposit', vehicleImpact: 'Lexus RX350 (VH003)', oldValue: 'Đang giữ chỗ', newValue: 'Đã nhận cọc' },
  { id: 'AL005', time: '2026-05-23 09:05:33', user: 'Anh Ngọc',     role: 'thumua',  action: 'create',   detail: 'Thêm xe mới: Audi Q7 (VH006) — Giá nhập 2.78 tỷ', actionType: 'action-create', vehicleImpact: 'Audi Q7 (VH006)', oldValue: '-', newValue: 'Chờ tân trang' },
];

// ===== HELPER FUNCTIONS =====
function formatCurrency(value) {
  if (value >= 1_000_000_000) {
    return (value / 1_000_000_000).toFixed(2).replace('.', ',') + ' tỷ';
  }
  if (value >= 1_000_000) {
    return (value / 1_000_000).toFixed(0) + ' triệu';
  }
  return value.toLocaleString('vi-VN') + 'đ';
}

function formatCurrencyFull(value) {
  return value.toLocaleString('vi-VN') + 'đ';
}

function getTotalCost(vehicle) {
  return vehicle.purchasePrice + vehicle.spaFees + vehicle.coldPenalty;
}

function getStatusConfig(statusKey) {
  return STATUS_CONFIG[statusKey] || STATUS_CONFIG.pending;
}

function isAgingAlert(vehicle) {
  return vehicle.status === 'available' && vehicle.daysOnLot > 45;
}

function addAuditLog(action, actionType, detail, user = null, role = null, system = false, vehicleImpact = '-', oldValue = '-', newValue = '-') {
  const now = new Date();
  const time = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
  const id = 'AL' + String(AUDIT_LOG.length + 1).padStart(3, '0');
  
  if (system) {
    user = 'System';
    role = 'system';
  }
  
  AUDIT_LOG.unshift({
    id, time, user, role, action, detail, actionType, system, vehicleImpact, oldValue, newValue
  });
}
