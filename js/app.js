/**
 * AUTO 99 — MAIN APPLICATION
 * Auth, routing, render logic for all pages
 */

// ===========================
// STATE
// ===========================
let appState = {
  currentUser: null,
  currentPage: 'dashboard',
  vehicleView: 'card',   // 'card' | 'table'
  filterStatus: 'all',
  filterLocation: 'all',
  filterMake: 'all',
  filterSearch: '',
  activeVehicle: null,
  activeTab: 'info',
  countdownIntervals: {},
};

// ===========================
// DROPDOWN / MODAL HELPERS
// ===========================
function closeAllDropdowns() {
  document.getElementById('notif-panel')?.classList.remove('open');
  document.getElementById('user-dropdown')?.classList.remove('open');
}

function toggleNotif() {
  const panel = document.getElementById('notif-panel');
  const userDd = document.getElementById('user-dropdown');
  userDd?.classList.remove('open');
  panel?.classList.toggle('open');
}

function toggleUserMenu() {
  const dd    = document.getElementById('user-dropdown');
  const notif = document.getElementById('notif-panel');
  notif?.classList.remove('open');
  dd?.classList.toggle('open');
}

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// Close dropdowns when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('.topbar-btn-wrap') && !e.target.closest('#notif-btn')) {
    document.getElementById('notif-panel')?.classList.remove('open');
  }
  if (!e.target.closest('.user-menu-wrap')) {
    document.getElementById('user-dropdown')?.classList.remove('open');
  }
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

// ===========================
// TOAST MESSAGES
// ===========================
function showToast(type, message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${type === 'success' ? '✅' : '⚠️'}</div>
    <div class="toast-msg">${message}</div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ===========================
// MODAL SUBMISSIONS
// ===========================
function submitBooking() {
  const name = document.getElementById('booking-name').value.trim();
  const phone = document.getElementById('booking-phone').value.trim();
  const notes = document.getElementById('booking-notes').value.trim();
  
  if (!name || !phone) {
    showToast('error', 'Vui lòng nhập đầy đủ thông tin khách hàng.');
    return;
  }
  if (!/^\d{10,15}$/.test(phone)) {
    showToast('error', 'Số điện thoại không hợp lệ.');
    return;
  }
  
  const v = appState.activeVehicle;
  if (!v || v.status !== 'available') {
    showToast('error', 'Xe không ở trạng thái Sẵn sàng bán.');
    return;
  }

  // Update vehicle
  v.status = 'booking';
  v.bookingCustomer = name;
  v.bookingPhone = phone;
  v.bookingNotes = notes;
  v.bookingDeposit = 0;
  v.bookingDeadline = Date.now() + 48 * 3600 * 1000;
  v.salesRep = appState.currentUser.name;

  // Clear inputs
  document.getElementById('booking-name').value = '';
  document.getElementById('booking-phone').value = '';
  document.getElementById('booking-notes').value = '';

  addAuditLog('booking', 'action-booking', `Khóa xe (Booking) cho KH ${name}`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, 'Sẵn sàng bán', 'Đang giữ chỗ');
  
  showToast('success', 'Khóa xe thành công. Xe sẽ được giữ chỗ trong 48 giờ.');
  closeModal('modal-booking');
  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
  renderSlideover(v); // Update detail view
}

function submitDeposit() {
  const name = document.getElementById('deposit-name').value.trim();
  const phone = document.getElementById('deposit-phone').value.trim();
  const sales = document.getElementById('deposit-sales').value;
  const date = document.getElementById('deposit-date').value;
  const amountStr = document.getElementById('deposit-amount').value.trim();
  const method = document.getElementById('deposit-method').value;
  const tx = document.getElementById('deposit-tx').value.trim();
  const notes = document.getElementById('deposit-notes').value.trim();
  
  if (!name || !phone || !sales || !date || !amountStr || !method) {
    showToast('error', 'Vui lòng nhập đầy đủ thông tin phiếu thu');
    return;
  }

  const cleanPhone = phone.replace(/\s+/g, '');
  if (!/^\+?\d{1,15}$/.test(cleanPhone)) {
    showToast('error', 'Số điện thoại không hợp lệ');
    return;
  }

  const amount = Number(amountStr);
  if (!amountStr || isNaN(amount) || amount <= 0) {
    showToast('error', 'Vui lòng nhập số tiền cọc lớn hơn 0');
    return;
  }

  const dateObj = new Date(date);
  const today = new Date();
  today.setHours(0,0,0,0);
  dateObj.setHours(0,0,0,0);
  if (dateObj > today) {
    showToast('error', 'Không thể chọn ngày nhận cọc lớn hơn ngày hiện tại');
    return;
  }

  if (method === 'Chuyển khoản' && !tx) {
    showToast('error', 'Vui lòng nhập mã giao dịch hoặc số chứng từ');
    return;
  }

  const v = appState.activeVehicle;
  if (!v || (v.status !== 'available' && v.status !== 'booking')) {
    showToast('error', 'Không thể xác nhận cọc cho xe ở trạng thái hiện tại.');
    return;
  }

  const prevStatus = v.status;
  // Update vehicle
  v.status = 'deposited';
  v.bookingCustomer = name;
  v.bookingPhone = phone;
  v.salesRep = sales;
  v.bookingDeposit = amount;
  v.depositDate = date;
  v.bookingNotes = notes;
  v.bookingDeadline = null; // Stop timer

  addAuditLog('deposit', 'action-deposit', `Xác nhận nhận cọc — ${formatCurrencyFull(amount)}`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, prevStatus === 'booking' ? 'Đang giữ chỗ' : 'Sẵn sàng bán', 'Đã nhận cọc');
  
  showToast('success', 'Xác nhận cọc thành công.');
  closeModal('modal-deposit');

  // Clear inputs
  document.getElementById('deposit-name').value = '';
  document.getElementById('deposit-phone').value = '';
  document.getElementById('deposit-sales').value = '';
  document.getElementById('deposit-date').value = '';
  document.getElementById('deposit-amount').value = '';
  document.getElementById('deposit-method').value = 'Tiền mặt';
  document.getElementById('deposit-tx').value = '';
  document.getElementById('deposit-tx-wrapper').style.display = 'none';
  document.getElementById('deposit-notes').value = '';

  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
  if (appState.currentPage === 'deposit') renderDeposit();
  renderSlideover(v);
}

function startSpa() {
  const v = appState.activeVehicle;
  if (!v || v.status !== 'pending') {
    showToast('error', 'Không thể bắt đầu spa. Xe không còn ở trạng thái Chờ tân trang.');
    return;
  }
  v.status = 'restoring';
  addAuditLog('update', 'action-update', 'Chuyển trạng thái sang Đang Spa', appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, 'Chờ tân trang', 'Đang Spa');
  showToast('success', 'Bắt đầu Spa thành công.');
  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
  renderSlideover(v);
}

function submitSpaCost() {
  const name = document.getElementById('spa-cost-name').value.trim();
  const amountStr = document.getElementById('spa-cost-amount').value.trim();
  const date = document.getElementById('spa-cost-date').value;

  if (!name) {
    showToast('error', 'Vui lòng nhập tên hạng mục chi phí.');
    return;
  }
  const amount = Number(amountStr);
  if (!amountStr || isNaN(amount) || amount <= 0) {
    showToast('error', 'Vui lòng nhập số tiền phải lớn hơn 0.');
    return;
  }
  if (!date) {
    showToast('error', 'Vui lòng chọn ngày thực hiện.');
    return;
  }
  const dateObj = new Date(date);
  const today = new Date();
  today.setHours(0,0,0,0);
  dateObj.setHours(0,0,0,0);
  if (dateObj > today) {
    showToast('error', 'Không thể chọn ngày thực hiện lớn hơn ngày hiện tại .');
    return;
  }

  const v = appState.activeVehicle;
  if (!v || v.status !== 'restoring') {
    showToast('error', 'Xe không ở trạng thái Đang Spa.');
    return;
  }

  const oldSpaFees = v.spaFees;
  v.spaHistory.push({ name, cost: amount, date, tech: appState.currentUser.name });
  v.spaFees += amount;
  
  addAuditLog('update', 'action-update', `Thêm chi phí Spa: ${name} — ${formatCurrencyFull(amount)}`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, `Phí Spa cũ: ${formatCurrencyFull(oldSpaFees)}`, `Phí Spa mới: ${formatCurrencyFull(v.spaFees)}`);
  
  showToast('success', 'Thêm chi phí thành công.');
  closeModal('modal-add-spa-cost');
  if (appState.currentPage === 'spa') renderSpa();
  renderSlideover(v);
}

function submitSpa() {
  const loc = document.getElementById('spa-location').value;
  if (!loc) {
    showToast('error', 'Vui lòng chọn vị trí bãi đỗ.');
    return;
  }
  const v = appState.activeVehicle;
  if (!v || v.status !== 'restoring') {
    showToast('error', 'Không thể hoàn tất. Xe không còn ở trạng thái Đang Spa.');
    return;
  }
  
  const oldLoc = v.location;
  v.status = 'available';
  v.location = loc;
  v.daysOnLot = 0; // Ghi nhận mốc thời gian bắt đầu Sẵn sàng bán
  v.addedDate = new Date().toISOString().split('T')[0]; // Reset date to today for aging

  addAuditLog('update', 'action-update', `Hoàn tất Spa. Cập nhật vị trí: ${loc}`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, `Đang Spa (${oldLoc})`, `Sẵn sàng bán (${loc})`);
  
  showToast('success', 'Hoàn tất tân trang thành công. Xe đã sẵn sàng bán.');
  closeModal('modal-spa');
  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
  renderSlideover(v);
}

function submitUnlock() {
  const v = appState.activeVehicle;
  if (!v || v.status !== 'booking') {
    showToast('error', 'Không thể mở khóa xe ở trạng thái hiện tại.');
    return;
  }

  v.status = 'available';
  v.bookingDeadline = null;
  v.bookingCustomer = null;
  v.bookingPhone = null;
  v.salesRep = null;
  
  addAuditLog('unlock', 'action-unlock', `Từ: Đang giữ chỗ -> Thành: Sẵn sàng bán (Lý do: Mở khóa cưỡng chế)`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, 'Đang giữ chỗ', 'Sẵn sàng bán');

  showToast('success', 'Mở khóa thành công.');
  closeModal('modal-unlock');
  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
  renderSlideover(v);
}

function getCarImageByMake(make) {
  const images = {
    'Mercedes-Benz': 'images/mercedes_glc300.png',
    'BMW': 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=800',
    'Audi': 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&q=80&w=800',
    'Lexus': 'images/lexus_rx350.png',
    'Toyota': 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&q=80&w=800',
    'Honda': 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=800',
    'Porsche': 'images/porsche_panamera.png',
    'Range Rover': 'https://images.unsplash.com/photo-1608508821067-a19dbe17c24a?auto=format&fit=crop&q=80&w=800',
    'Volvo': 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=800',
    'Mazda': 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&q=80&w=800',
    'Kia': 'https://images.unsplash.com/photo-1629897048514-3dd7414fe72a?auto=format&fit=crop&q=80&w=800',
    'Hyundai': 'https://images.unsplash.com/photo-1616788494707-ec28f08d05a1?auto=format&fit=crop&q=80&w=800',
  };
  return images[make] || 'images/lexus_rx350.png';
}

function submitVehicleForm() {
  const banner = document.getElementById('form-error-banner');
  const textEl = document.getElementById('form-error-text');

  function showError(msg) {
    if (banner && textEl) {
      textEl.textContent = msg;
      banner.style.display = 'flex';
    }
  }

  // 1. Thu thập dữ liệu
  const vin = document.getElementById('fv-vin').value.trim();
  const plate = document.getElementById('fv-plate').value.trim();
  const makeInput = document.getElementById('fv-make').value.trim();
  const model = document.getElementById('fv-model').value.trim();
  const yearStr = document.getElementById('fv-year').value.trim();
  const color = document.getElementById('fv-color').value.trim();
  const kmStr = document.getElementById('fv-km').value.trim();
  const legal = document.getElementById('fv-legal').value.trim();
  const penalty = document.getElementById('fv-penalty').value.trim();
  const registration = document.getElementById('fv-registration').value.trim();
  const priceStr = document.getElementById('fv-price').value.trim();
  const location = document.getElementById('fv-location').value.trim();
  const notes = document.getElementById('fv-notes').value.trim();

  // 2. Validate
  // Luật 1: Kiểm tra trường bắt buộc
  if (!vin || !makeInput || !model || !yearStr || !color || !kmStr || !legal || !penalty || !registration || !priceStr) {
    showError("Vui lòng nhập đầy đủ thông tin");
    return;
  }

  // 2b. Smart Auto-correction and standardization for brand name
  const brandCorrections = {
    'mercedes': 'Mercedes-Benz',
    'mercedes benz': 'Mercedes-Benz',
    'mec': 'Mercedes-Benz',
    'mẹc': 'Mercedes-Benz',
    'bmv': 'BMW',
    'huyndai': 'Hyundai',
    'toyta': 'Toyota',
    'toyot': 'Toyota',
    'lexu': 'Lexus',
    'vinfast': 'VinFast',
    'range rover': 'Land Rover',
    'landrover': 'Land Rover',
  };
  let cleanMake = makeInput;
  const lowerMake = makeInput.toLowerCase();
  if (brandCorrections[lowerMake]) {
    cleanMake = brandCorrections[lowerMake];
  } else {
    cleanMake = makeInput.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }

  // Luật 2: Kiểm tra trùng lặp VIN (trừ bản thân xe đang sửa)
  const activeV = appState.activeVehicle;
  const isDuplicateVin = VEHICLES.some(v => v.vin.toLowerCase() === vin.toLowerCase() && (!appState.editMode || v.id !== activeV.id));
  if (isDuplicateVin) {
    showError("Không thể lưu do số khung đã tồn tại trên một hồ sơ xe khác");
    return;
  }

  // Luật 3: Kiểm tra Năm sản xuất > năm hiện tại
  const yearVal = parseInt(yearStr);
  const currentYear = new Date().getFullYear();
  if (isNaN(yearVal) || yearVal > currentYear) {
    showError("Vui lòng nhập Năm sản xuất hợp lệ");
    return;
  }

  // Luật 4: Kiểm tra Giá nhập < 0
  const priceVal = parseFloat(priceStr);
  if (isNaN(priceVal) || priceVal < 0) {
    showError("Vui lòng nhập Giá nhập lớn hơn hoặc bằng 0");
    return;
  }

  // Luật 5: Kiểm tra Số ODO thực tế < 0
  const kmVal = parseFloat(kmStr);
  if (isNaN(kmVal) || kmVal < 0) {
    showError("Vui lòng nhập Số ODO thực tế lớn hơn hoặc bằng 0");
    return;
  }

  if (banner) banner.style.display = 'none';

  if (appState.editMode && activeV) {
    // EDIT MODE (US 2.1.4)
    const oldVals = `${activeV.make} ${activeV.model} (${activeV.id}) - VIN: ${activeV.vin}, BKS: ${activeV.plate}, Giá: ${formatCurrency(activeV.purchasePrice)}, ODO: ${activeV.km}km`;
    const newVals = `${cleanMake} ${model} (${activeV.id}) - VIN: ${vin}, BKS: ${plate || 'Chưa có'}, Giá: ${formatCurrency(priceVal)}, ODO: ${kmVal}km`;

    activeV.vin = vin;
    activeV.plate = plate || 'Chưa có';
    activeV.make = cleanMake;
    activeV.model = model;
    activeV.year = yearVal;
    activeV.color = color;
    activeV.km = kmVal;
    activeV.legalStatus = legal;
    activeV.penaltyStatus = penalty === 'true';
    activeV.registrationExpiry = registration;
    activeV.purchasePrice = priceVal;
    activeV.location = location || LOCATIONS[0];
    activeV.notes = notes || '';
    activeV.imageUrl = getCarImageByMake(cleanMake);

    addAuditLog('update', 'action-update', `Cập nhật hồ sơ xe ${activeV.make} ${activeV.model} (${activeV.id})`, appState.currentUser.name, appState.currentUser.role, false, `${activeV.make} ${activeV.model} (${activeV.id})`, oldVals, newVals);

    showToast('success', 'Cập nhật hồ sơ thành công');
    appState.editMode = false;
  } else {
    // CREATE MODE (US 2.1.1)
    let nextNum = VEHICLES.length + 1;
    let newId = 'VH' + String(nextNum).padStart(3, '0');
    while (VEHICLES.some(v => v.id === newId)) {
      nextNum++;
      newId = 'VH' + String(nextNum).padStart(3, '0');
    }

    const newVehicle = {
      id: newId,
      make: cleanMake,
      model: model,
      year: yearVal,
      color: color,
      km: kmVal,
      vin: vin,
      plate: plate || 'Chưa có',
      status: 'pending',
      location: location || LOCATIONS[0],
      purchasePrice: priceVal,
      spaFees: 0,
      coldPenalty: 0,
      legalStatus: legal,
      penaltyStatus: penalty === 'true',
      registrationExpiry: registration,
      notes: notes || '',
      attachments: null,
      daysOnLot: 0,
      addedDate: new Date().toISOString().split('T')[0],
      imageUrl: getCarImageByMake(cleanMake),
      spaHistory: []
    };

    VEHICLES.push(newVehicle);
    appState.activeVehicle = newVehicle;

    addAuditLog('create', 'action-create', `Thêm xe mới: ${cleanMake} ${model} (${newId}) — Giá nhập ${formatCurrency(priceVal)}`, appState.currentUser.name, appState.currentUser.role, false, `${cleanMake} ${model} (${newId})`, '-', 'Chờ tân trang');

    showToast('success', 'Tạo hồ sơ thành công');
  }

  // Reset form
  document.getElementById('fv-vin').value = '';
  document.getElementById('fv-plate').value = '';
  document.getElementById('fv-make').value = '';
  document.getElementById('fv-model').value = '';
  document.getElementById('fv-year').value = '';
  document.getElementById('fv-color').value = '';
  document.getElementById('fv-km').value = '';
  document.getElementById('fv-legal').value = '';
  document.getElementById('fv-penalty').value = '';
  document.getElementById('fv-registration').value = '';
  document.getElementById('fv-price').value = '';
  document.getElementById('fv-location').value = '';
  document.getElementById('fv-notes').value = '';

  // Đóng modal
  closeModal('modal-add-vehicle');

  // Load lại danh sách xe & Dashboard & Slideover
  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
  if (appState.activeVehicle) renderSlideover(appState.activeVehicle);
}

// ===========================
// AUTH
// ===========================
function login(userId) {
  const user = USERS[userId];
  if (!user) return false;
  appState.currentUser = user;
  return true;
}

function doLogout() {
  closeAllDropdowns();
  appState.currentUser = null;
  appState.currentPage = 'dashboard';
  appState.filterStatus = 'all';
  appState.filterLocation = 'all';
  appState.filterMake = 'all';
  appState.filterSearch = '';
  // Reset login form
  document.getElementById('login-user').value = '';
  document.getElementById('login-pass').value = '';
  document.getElementById('login-error').style.display = 'none';
  showScreen('login');
}

// ===========================
// SCREEN ROUTING
// ===========================
function showScreen(screen) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('screen-' + screen);
  if (target) target.classList.add('active');
}

function showPage(pageId) {
  const navMap = {
    dashboard: 'viewDashboard',
    vehicles:  'viewVehicles',
    spa:       'viewSpaMenu',
    deposit:   'viewDepositMenu',
    audit:     'viewAudit'
  };
  const requiredPerm = navMap[pageId];
  if (requiredPerm && !can(requiredPerm)) {
    showToast('danger', 'Không thể truy cập do bạn không có quyền thực hiện chức năng này');
    return;
  }

  appState.currentPage = pageId;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');

  // Update sidebar active state
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navItem = document.querySelector(`.nav-item[data-page="${pageId}"]`);
  if (navItem) navItem.classList.add('active');

  // Update topbar title
  const titles = {
    dashboard: { title: 'Tổng quan', sub: 'Bảng điều khiển - AUTO 99' },
    vehicles:  { title: 'Danh sách xe', sub: 'Quản lý kho xe hiện tại' },
    spa:       { title: 'Chi phí Spa & Tân trang', sub: 'Quản lý chi phí kỹ thuật' },
    deposit:   { title: 'Quản lý Cọc & Giữ chỗ', sub: 'Giao dịch đặt cọc và giữ chỗ' },
    audit:     { title: 'Nhật ký & Báo cáo', sub: 'Lịch sử thao tác người dùng' },
  };
  const t = titles[pageId] || { title: '', sub: '' };
  document.getElementById('topbar-title').textContent = t.title;
  document.getElementById('topbar-sub').textContent = t.sub;

  // Render page content
  renderPage(pageId);
}

function renderPage(pageId) {
  switch(pageId) {
    case 'dashboard': renderDashboard(); break;
    case 'vehicles':  renderVehicles(); break;
    case 'spa':       renderSpa(); break;
    case 'deposit':   renderDeposit(); break;
    case 'audit':     renderAudit(); break;
  }
}

// ===========================
// ROLE PERMISSION HELPERS
// ===========================
function can(action) {
  const role = appState.currentUser?.role;
  const perms = {
    viewDashboard:    ['admin', 'ketoan', 'kythuat', 'sales', 'thumua'],
    viewVehicles:     ['admin', 'thumua', 'kythuat', 'sales', 'ketoan'],
    viewSpaMenu:      ['admin', 'kythuat', 'ketoan'],
    viewDepositMenu:  ['admin', 'ketoan'],
    viewAudit:        ['admin', 'ketoan'],

    addVehicle:       ['admin', 'thumua'],
    startSpa:         ['admin', 'kythuat'],
    updateSpa:        ['admin', 'kythuat', 'ketoan'],
    moveLocation:     ['admin', 'kythuat'],
    bookVehicle:      ['admin', 'sales'],
    viewCost:         ['admin', 'thumua', 'ketoan'],
    confirmDeposit:   ['admin', 'ketoan'],
    updateCost:       ['admin', 'ketoan'],
    forceUnlock:      ['admin'],
  };
  return (perms[action] || []).includes(role);
}

// ===========================
// DASHBOARD
// ===========================
function renderDashboard() {
  const stats = {
    total:     VEHICLES.filter(v => v.status !== 'disabled').length,
    available: VEHICLES.filter(v => v.status === 'available').length,
    booking:   VEHICLES.filter(v => v.status === 'booking').length,
    deposited: VEHICLES.filter(v => v.status === 'deposited').length,
    pending:   VEHICLES.filter(v => v.status === 'pending').length,
    restoring: VEHICLES.filter(v => v.status === 'restoring').length,
    sold:      VEHICLES.filter(v => v.status === 'sold').length,
    aging:     VEHICLES.filter(v => isAgingAlert(v)).length,
  };

  const inventoryValue = VEHICLES
    .filter(v => ['available','booking','deposited','pending','restoring'].includes(v.status))
    .reduce((sum, v) => sum + getTotalCost(v), 0);

  const nowDashboard = new Date();
  let regWarning = 0, regExpired = 0, penaltyCount = 0;
  VEHICLES.forEach(v => {
    if (v.status === 'disabled') return;
    if (v.penaltyStatus) penaltyCount++;
    if (v.registrationExpiry) {
      const diff = new Date(v.registrationExpiry) - nowDashboard;
      if (diff <= 0) regExpired++;
      else if (diff < 30 * 24 * 3600 * 1000) regWarning++;
    }
  });

  const page = document.getElementById('page-dashboard');
  page.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Tổng quan</h1>
        <p>Dữ liệu cập nhật lần cuối: ${new Date().toLocaleString('vi-VN')}</p>
      </div>
      ${can('addVehicle') ? `<button class="btn btn-primary" onclick="openCreateVehicle()">+ Thêm xe mới</button>` : ''}
    </div>

    <!-- KPI Cards -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon">🚗</div>
        <div class="kpi-value">${stats.total}</div>
        <div class="kpi-label">Tổng xe trong hệ thống</div>
        <div class="kpi-change up">↑ 3 xe mới tuần này</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon">✅</div>
        <div class="kpi-value">${stats.available}</div>
        <div class="kpi-label">Xe sẵn sàng bán</div>
        <div class="kpi-change ${stats.aging > 0 ? 'down' : 'up'}">${stats.aging > 0 ? `⚠ ${stats.aging} xe tồn kho lâu` : '✓ Không có cảnh báo'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon">🔒</div>
        <div class="kpi-value">${stats.booking + stats.deposited}</div>
        <div class="kpi-label">Đang Booking / Đã cọc</div>
        <div class="kpi-change up">↑ ${stats.deposited} đã nhận cọc</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon">💰</div>
        <div class="kpi-value">${formatCurrency(inventoryValue)}</div>
        <div class="kpi-label">Tổng giá vốn (Kho)</div>
        <div class="kpi-change up">↑ ${stats.available + stats.booking + stats.deposited + stats.pending + stats.restoring} xe trong kho</div>
      </div>
    </div>

    <!-- Alerts -->
    <div class="dash-grid" style="margin-bottom:16px; grid-template-columns: 1fr 1fr; gap:16px;">
      <!-- Aging Alert -->
      <div class="card" style="border-color:${stats.aging > 0 ? 'var(--alert-red-border)' : 'var(--border)'}">
        <div class="card-header" style="${stats.aging > 0 ? 'background:#fff9f9;' : ''}">
          <div>
            <h3 style="color:${stats.aging > 0 ? 'var(--alert-red)' : 'var(--text-primary)'}">
              ${stats.aging > 0 ? '⚠ Cảnh báo tồn kho lâu' : '✓ Kiểm soát tồn kho'}
            </h3>
            <p>Xe trạng thái "Sẵn sàng bán" quá 45 ngày</p>
          </div>
          <span style="font-size:24px;font-weight:800;color:var(--alert-red)">${stats.aging}</span>
        </div>
        <div class="card-body" style="padding:0;">
          ${VEHICLES.filter(v => isAgingAlert(v)).map(v => `
            <div class="flex-between" style="padding:12px 20px;border-bottom:1px solid var(--bg-muted);cursor:pointer;" onclick="openVehicle('${v.id}')">
              <div>
                <div style="font-size:13.5px;font-weight:700;color:var(--text-primary)">${v.make} ${v.model}</div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">${v.plate} · ${v.location}</div>
              </div>
              <div style="text-align:right;">
                <span class="tag-aging">⚠ ${v.daysOnLot} ngày</span>
              </div>
            </div>
          `).join('')}
          ${stats.aging === 0 ? '<div class="empty-state" style="padding:30px 20px;"><div style="font-size:32px;">✅</div><p style="margin-top:8px;font-size:13px;color:var(--text-muted)">Không có xe nào tồn kho quá 45 ngày</p></div>' : ''}
        </div>
      </div>

      <!-- Registration & Penalty Alert -->
      <div class="card" style="border-color:${(regExpired > 0 || regWarning > 0 || penaltyCount > 0) ? 'var(--alert-red-border)' : 'var(--border)'}">
        <div class="card-header" style="${(regExpired > 0 || regWarning > 0 || penaltyCount > 0) ? 'background:#fff9f9;' : ''}">
          <div>
            <h3 style="color:${(regExpired > 0 || penaltyCount > 0) ? 'var(--alert-red)' : (regWarning > 0 ? '#92400E' : 'var(--text-primary)')}">
              ${(regExpired > 0 || regWarning > 0 || penaltyCount > 0) ? '⚠ Đăng kiểm & Phạt nguội' : '✓ Pháp lý an toàn'}
            </h3>
            <p>Tổng hợp xe có vấn đề pháp lý</p>
          </div>
          <span style="font-size:24px;font-weight:800;color:var(--alert-red)">${regExpired + regWarning + penaltyCount}</span>
        </div>
        <div class="card-body" style="padding:20px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:12px; padding-bottom:12px; border-bottom:1px dashed var(--border)">
            <span style="font-weight:500;color:var(--text-secondary)">🚗 Sắp hết hạn đăng kiểm (< 30 ngày)</span>
            <strong style="color:#92400E;font-size:14px;">${regWarning} xe</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:12px; padding-bottom:12px; border-bottom:1px dashed var(--border)">
            <span style="font-weight:500;color:var(--text-secondary)">🚨 Đã quá hạn đăng kiểm</span>
            <strong style="color:var(--alert-red);font-size:14px;">${regExpired} xe</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="font-weight:500;color:var(--text-secondary)">👮 Phạt nguội chưa xử lý</span>
            <strong style="color:var(--alert-red);font-size:14px;">${penaltyCount} xe</strong>
          </div>
          ${(regExpired === 0 && regWarning === 0 && penaltyCount === 0) ? '<div class="empty-state" style="padding:10px;"><div style="font-size:24px;">✅</div><p style="margin-top:8px;font-size:12px;color:var(--text-muted)">Không có xe nào gặp vấn đề</p></div>' : ''}
        </div>
      </div>
    </div>

    <!-- Recent Vehicles -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3>Xe nhập gần đây</h3>
          <p>5 xe được thêm vào hệ thống gần nhất</p>
        </div>
        <button class="btn btn-outline btn-sm" onclick="showPage('vehicles')">Xem tất cả →</button>
      </div>
      <div style="overflow-x:auto;">
        <table class="quick-table">
          <thead>
            <tr>
              <th>MÃ XE</th>
              <th>THƯƠNG HIỆU & MODEL</th>
              <th>BIỂN SỐ</th>
              <th>TRẠNG THÁI</th>
              <th>VỊ TRÍ</th>
              <th>NGÀY NHẬP</th>
            </tr>
          </thead>
          <tbody>
            ${[...VEHICLES].filter(v => v.status !== 'disabled').sort((a,b) => new Date(b.addedDate) - new Date(a.addedDate)).slice(0,5).map(v => `
              <tr onclick="openVehicle('${v.id}')">
                <td><span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--navy)">${v.id}</span></td>
                <td><span style="font-weight:600">${v.make}</span> <span style="color:var(--text-muted)">${v.model}</span></td>
                <td style="font-family:monospace;font-size:12px">${v.plate}</td>
                <td>${renderBadge(v.status)}</td>
                <td style="font-size:12px;color:var(--text-muted)">${v.location.split(' - ')[0]}</td>
                <td style="font-size:12px;color:var(--text-muted)">${v.addedDate}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderChartRow(label, count, total, color) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return `
    <div class="chart-row">
      <span class="chart-label">${label}</span>
      <div class="chart-bar-wrap">
        <div class="chart-bar" style="width:${pct}%;background:${color};min-width:${count > 0 ? 28 : 0}px">
          ${count > 0 ? `<span class="chart-bar-val">${pct}%</span>` : ''}
        </div>
      </div>
      <span class="chart-count">${count}</span>
    </div>
  `;
}

// ===========================
// VEHICLE LIST
// ===========================
function renderVehicles() {
  const page = document.getElementById('page-vehicles');
  page.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Danh sách xe</h1>
        <p>Quản lý toàn bộ kho xe tại tất cả vị trí</p>
      </div>
      <div class="flex-gap-8">
        ${can('addVehicle') ? `<button class="btn btn-primary" onclick="openCreateVehicle()">+ Thêm xe mới</button>` : ''}
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="filter-bar">
      <div class="filter-group">
        <span class="filter-label">Trạng thái:</span>
        <select class="filter-select" id="filter-status" onchange="applyFilters()">
          <option value="all">Tất cả trạng thái</option>
          <option value="pending">Chờ tân trang</option>
          <option value="restoring">Đang Spa</option>
          <option value="available">Sẵn sàng bán</option>
          <option value="booking">Đang giữ chỗ</option>
          <option value="deposited">Đã nhận cọc</option>
          <option value="sold">Đã bán</option>
        </select>
      </div>
      <div class="filter-group">
        <span class="filter-label">Hãng xe:</span>
        <select class="filter-select" id="filter-make" onchange="applyFilters()">
          <option value="all">Tất cả hãng xe</option>
          <option value="Mercedes-Benz">Mercedes-Benz</option>
          <option value="BMW">BMW</option>
          <option value="Audi">Audi</option>
          <option value="Lexus">Lexus</option>
          <option value="Toyota">Toyota</option>
          <option value="Honda">Honda</option>
          <option value="Porsche">Porsche</option>
          <option value="Range Rover">Range Rover</option>
          <option value="Volvo">Volvo</option>
          <option value="Mazda">Mazda</option>
          <option value="Kia">Kia</option>
          <option value="Hyundai">Hyundai</option>
        </select>
      </div>
      <div class="filter-group">
        <span class="filter-label">Vị trí:</span>
        <select class="filter-select" id="filter-location" onchange="applyFilters()">
          <option value="all">Tất cả vị trí</option>
          ${LOCATIONS.map(l => `<option value="${l}">${l.split(' - ')[0]}</option>`).join('')}
        </select>
      </div>
      <div class="view-toggle" style="margin-left:auto;">
        <div class="view-btn ${appState.vehicleView === 'card' ? 'active' : ''}" onclick="setVehicleView('card')" title="Card view">⊞</div>
        <div class="view-btn ${appState.vehicleView === 'table' ? 'active' : ''}" onclick="setVehicleView('table')" title="Table view">☰</div>
      </div>
      <div class="search-input-wrap" style="margin-left:0; display:flex; gap:6px; align-items:center;">
        <div style="position:relative;">
          <span class="search-icon" style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--text-muted); font-size:13px; pointer-events:none;">🔍</span>
          <input type="text" class="search-input" id="filter-search" placeholder="Tìm VIN, biển số, model..." onkeydown="if(event.key === 'Enter') applyFilters()" value="${appState.filterSearch}" style="padding-left:32px; height:34px; width:200px;">
        </div>
        <button class="btn btn-primary" onclick="applyFilters()" style="height:34px; padding:0 12px; font-size:12.5px; border-radius:var(--radius-sm); white-space:nowrap; cursor:pointer;">Tìm kiếm</button>
      </div>
    </div>

    <div id="vehicle-list-content"></div>
  `;

  // Restore filter states
  document.getElementById('filter-status').value = appState.filterStatus;
  document.getElementById('filter-location').value = appState.filterLocation;
  if (document.getElementById('filter-make')) document.getElementById('filter-make').value = appState.filterMake;

  applyFilters();
}

function applyFilters() {
  appState.filterStatus   = document.getElementById('filter-status')?.value || 'all';
  appState.filterLocation = document.getElementById('filter-location')?.value || 'all';
  appState.filterMake     = document.getElementById('filter-make')?.value || 'all';
  appState.filterSearch   = document.getElementById('filter-search')?.value?.toLowerCase() || '';

  let filtered = VEHICLES.filter(v => {
    if (v.status === 'disabled') return false;
    if (appState.filterStatus !== 'all' && v.status !== appState.filterStatus) return false;
    if (appState.filterLocation !== 'all' && v.location !== appState.filterLocation) return false;
    if (appState.filterMake !== 'all' && v.make !== appState.filterMake) return false;
    if (appState.filterSearch) {
      const q = appState.filterSearch;
      if (!v.vin.toLowerCase().includes(q) && !v.plate.toLowerCase().includes(q) &&
          !v.model.toLowerCase().includes(q) && !v.make.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const container = document.getElementById('vehicle-list-content');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🚫</div>
        <h3>Không tìm thấy xe phù hợp với tiêu chí tìm kiếm.</h3>
        <p>Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
      </div>`;
    return;
  }

  if (appState.vehicleView === 'card') {
    container.innerHTML = `<div class="vehicle-grid">${filtered.map(v => renderVehicleCard(v)).join('')}</div>`;
  } else {
    container.innerHTML = renderVehicleTable(filtered);
  }
}

function setVehicleView(view) {
  appState.vehicleView = view;
  renderVehicles();
}

function renderBadge(status) {
  const cfg = getStatusConfig(status);
  return `<span class="badge ${cfg.badgeClass}"><span class="badge-dot"></span>${cfg.label}</span>`;
}

function renderVehicleCard(v) {
  const aging = isAgingAlert(v);
  const canSeePrice = can('viewCost');

  return `
    <div class="vehicle-card ${aging ? 'aging' : ''}" onclick="openVehicle('${v.id}')">
      <div class="vehicle-card-image" style="background-image: url('${v.imageUrl}'); background-size: cover; background-position: center;">
        <div class="vehicle-card-image-overlay"></div>
        ${renderBadge(v.status)}
        ${appState.currentUser?.role === 'admin' ? `
          <button class="btn btn-outline" style="position:absolute;top:10px;left:10px;z-index:2;color:var(--alert-red);border-color:var(--alert-red-border);padding:2px 6px;font-size:10px;height:auto;cursor:pointer;background:#fff;" onclick="event.stopPropagation(); openDisableVehicleFromRow('${v.id}')">🚫 Vô hiệu hóa</button>
        ` : ''}
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
          ${aging ? '<span class="tag-aging">⚠ Tồn kho lâu</span>' : ''}
          ${v.registrationExpiry && (new Date(v.registrationExpiry) - new Date()) < 30 * 24 * 3600 * 1000 ? (new Date(v.registrationExpiry) < new Date() ? '<span class="tag-aging" style="background:#FEF2F2;color:#991B1B;border-color:#FCA5A5;">⚠ Hết hạn Đăng kiểm</span>' : '<span class="tag-aging" style="background:#FFFBEB;color:#92400E;border-color:#FDE68A;">⚠ Sắp hết Đăng kiểm</span>') : ''}
          ${v.penaltyStatus ? '<span class="tag-aging" style="background:#FEF2F2;color:#991B1B;border-color:#FCA5A5;">⚠ Có Phạt nguội</span>' : ''}
          <span class="car-vin-label">${v.plate}</span>
        </div>
      </div>
      <div class="vehicle-card-body">
        <div class="vehicle-card-make">${v.make}</div>
        <div class="vehicle-card-name">${v.model} ${v.year}</div>
        <div class="vehicle-card-meta">
          <span class="meta-chip">📍 ${v.location.split(' - ')[0]}</span>
          <span class="meta-chip">⚡ ${v.km.toLocaleString('vi-VN')} km</span>
          <span class="meta-chip">🎨 ${v.color}</span>
        </div>
        <div class="vehicle-card-footer">
          <div>
            <div class="vehicle-price">
              ${canSeePrice ? `Giá vốn: ${formatCurrencyFull(getTotalCost(v))}` : '—'}
            </div>
          </div>
          <div class="vehicle-lot-days ${aging ? 'aging' : ''}">
            ${aging ? `⚠ ${v.daysOnLot} ngày` : `${v.daysOnLot} ngày`}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderVehicleTable(vehicles) {
  const canSeePrice = can('viewCost');
  const isAdmin = appState.currentUser?.role === 'admin';

  return `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>MÃ XE</th>
            <th>HÃNG XE</th>
            <th>DÒNG XE</th>
            <th>BIỂN SỐ / SỐ KHUNG</th>
            <th>TRẠNG THÁI</th>
            <th>VỊ TRÍ HIỆN TẠI</th>
            <th>SỐ ODO THỰC TẾ</th>
            ${canSeePrice ? '<th>GIÁ VỐN</th>' : ''}
            <th>TỒN KHO</th>
            ${isAdmin ? '<th>THAO TÁC</th>' : ''}
          </tr>
        </thead>
        <tbody>
          ${vehicles.map(v => {
            const aging = isAgingAlert(v);
            return `
              <tr class="${aging ? 'aging' : ''}" onclick="openVehicle('${v.id}')">
                <td><span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--navy)">${v.id}</span></td>
                <td>
                  <div style="font-weight:600;color:var(--text-primary)">${v.make}</div>
                </td>
                <td>
                  <div style="font-weight:600;color:var(--text-primary)">${v.model}</div>
                  <div style="font-size:11.5px;color:var(--text-muted)">${v.year} · ${v.color}</div>
                </td>
                <td>
                  <div style="font-family:monospace;font-size:12px;font-weight:600">${v.plate}</div>
                  <div style="font-size:10.5px;color:var(--text-muted);font-family:monospace">${v.vin.slice(0,10)}...</div>
                </td>
                <td>
                  ${renderBadge(v.status)}
                  ${aging ? '<br><span class="tag-aging" style="margin-top:4px;">⚠ Tồn kho lâu</span>' : ''}
                  ${v.registrationExpiry && (new Date(v.registrationExpiry) - new Date()) < 30 * 24 * 3600 * 1000 ? (new Date(v.registrationExpiry) < new Date() ? '<br><span class="tag-aging" style="margin-top:4px;background:#FEF2F2;color:#991B1B;border-color:#FCA5A5;">⚠ Hết hạn Đăng kiểm</span>' : '<br><span class="tag-aging" style="margin-top:4px;background:#FFFBEB;color:#92400E;border-color:#FDE68A;">⚠ Sắp hết Đăng kiểm</span>') : ''}
                  ${v.penaltyStatus ? '<br><span class="tag-aging" style="margin-top:4px;background:#FEF2F2;color:#991B1B;border-color:#FCA5A5;">⚠ Có Phạt nguội</span>' : ''}
                </td>
                <td class="muted">${v.location.split(' - ')[0]}</td>
                <td class="muted">${v.km.toLocaleString('vi-VN')} km</td>
                ${canSeePrice ? `<td class="price" style="font-size:12.5px;">${formatCurrency(getTotalCost(v))}</td>` : ''}
                <td>
                  <span class="${aging ? 'tag-aging' : 'text-muted text-sm'}">
                    ${aging ? `⚠ ${v.daysOnLot} ngày` : `${v.daysOnLot} ngày`}
                  </span>
                </td>
                ${isAdmin ? `
                <td onclick="event.stopPropagation()">
                  <button class="btn btn-outline" style="color:var(--alert-red);border-color:var(--alert-red-border);padding:2px 6px;font-size:11px;height:auto;cursor:pointer;background:#fff;" onclick="openDisableVehicleFromRow('${v.id}')" title="Vô hiệu hóa">🚫 Vô hiệu hóa</button>
                </td>
                ` : ''}
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      <div class="table-footer">
        <span class="table-footer-info">Hiển thị ${vehicles.length} / ${VEHICLES.length} xe</span>
        <div class="pagination">
          <div class="page-btn active">1</div>
        </div>
      </div>
    </div>
  `;
}

// ===========================
// VEHICLE SLIDE-OVER
// ===========================
function openVehicle(vehicleId) {
  const v = VEHICLES.find(x => x.id === vehicleId);
  if (!v) return;
  appState.activeVehicle = v;
  appState.activeTab = 'info';

  renderSlideover(v);
  document.getElementById('vehicle-slideover').classList.add('open');
  document.getElementById('overlay').classList.add('active');
}

function closeSlideover() {
  document.getElementById('vehicle-slideover').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
  // Clear countdown intervals
  Object.values(appState.countdownIntervals).forEach(clearInterval);
  appState.countdownIntervals = {};
  appState.activeVehicle = null;
}

function renderSlideover(v) {
  const aging = isAgingAlert(v);
  const slideover = document.getElementById('vehicle-slideover');

  // Compute warnings and attachment HTML (US 2.1.7, US 2.1.2, US 2.1.3)
  let regHTML = v.registrationExpiry || '—';
  if (v.registrationExpiry) {
    const diff = new Date(v.registrationExpiry) - new Date();
    if (diff <= 0) {
      regHTML = `<span style="color:var(--alert-red);font-weight:700;">🚨 Quá hạn (${v.registrationExpiry})</span>`;
    } else if (diff < 30 * 24 * 3600 * 1000) {
      const days = Math.ceil(diff / (24 * 3600 * 1000));
      regHTML = `<span style="color:#92400E;font-weight:700;">⚠️ Sắp hết hạn (${days} ngày)</span>`;
    }
  }

  const penaltyHTML = v.penaltyStatus 
    ? `<span style="color:var(--alert-red);font-weight:700;">🚨 Có phạt nguội</span>` 
    : `<span style="color:var(--text-secondary);">Không</span>`;

  let attachmentHTML = '';
  const canManageFiles = appState.currentUser?.role === 'admin' || appState.currentUser?.role === 'thumua';
  if (v.attachments) {
    attachmentHTML = `<a href="#" style="color:var(--navy);text-decoration:underline;font-weight:600;" onclick="alert('Đang tải xuống tệp: ${v.attachments}')">📎 ${v.attachments}</a>`;
    if (canManageFiles) {
      attachmentHTML += `<button class="btn btn-outline" style="margin-left:12px;color:var(--alert-red);border-color:var(--alert-red-border);padding:2px 8px;font-size:11px;height:auto;cursor:pointer;background:#fff;" onclick="openDeleteFileModal('${v.attachments}')">🗑️ Xóa tệp</button>`;
    }
  } else {
    attachmentHTML = `<span style="color:var(--text-muted);">Không có tệp đính kèm</span>`;
    if (canManageFiles) {
      attachmentHTML += `<button class="btn btn-outline" style="margin-left:12px;color:var(--navy);border-color:var(--navy);padding:2px 8px;font-size:11px;height:auto;cursor:pointer;background:#fff;" onclick="openUploadFileModal()">📎 Tải lên</button>`;
    }
  }

  slideover.innerHTML = `
    <div class="slideover-header">
      <div class="slideover-top">
        <div>
          <div class="slideover-vehicle-id">${v.id} · ${v.vin}</div>
        </div>
        <button class="slideover-close" onclick="closeSlideover()">✕</button>
      </div>
      <div class="slideover-vehicle-name">
        ${v.make} ${v.model} ${v.year}
        ${aging ? '<span class="tag-aging" style="font-size:11px;vertical-align:middle;margin-left:8px;">⚠ Tồn kho lâu</span>' : ''}
      </div>
      <div class="tab-bar">
        <div class="tab-btn ${appState.activeTab === 'info' ? 'active' : ''}" onclick="switchTab('info')">📋 Thông tin chung</div>
        <div class="tab-btn ${appState.activeTab === 'spa' ? 'active' : ''}" onclick="switchTab('spa')">🔧 Chi phí Spa</div>
        <div class="tab-btn ${appState.activeTab === 'booking' ? 'active' : ''}" onclick="switchTab('booking')">🔒 Booking & Cọc</div>
      </div>
    </div>
    <div class="slideover-body">
      <!-- Tab: Info -->
      <div class="tab-pane ${appState.activeTab === 'info' ? 'active' : ''}" id="tab-info">
        <div class="slideover-car-image" style="background-image: url('${v.imageUrl}'); background-size: cover; background-position: center;">
          <div style="position:absolute;bottom:12px;right:14px;z-index:1">
            ${renderBadge(v.status)}
          </div>
          <div style="position:absolute;bottom:12px;left:14px;z-index:1;font-size:11px;font-weight:600;color:rgba(255,255,255,0.75);font-family:monospace;letter-spacing:1px;text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
            ${v.plate}
          </div>
        </div>

        <div class="section-title">Thông tin cơ bản</div>
        <div class="info-grid">
          <div class="info-cell"><div class="info-cell-label">Hãng xe</div><div class="info-cell-value">${v.make}</div></div>
          <div class="info-cell"><div class="info-cell-label">Dòng xe</div><div class="info-cell-value">${v.model}</div></div>
          <div class="info-cell"><div class="info-cell-label">Năm sản xuất</div><div class="info-cell-value">${v.year}</div></div>
          <div class="info-cell"><div class="info-cell-label">Màu sắc</div><div class="info-cell-value">${v.color}</div></div>
          <div class="info-cell"><div class="info-cell-label">Số ODO thực tế</div><div class="info-cell-value">${v.km.toLocaleString('vi-VN')} km</div></div>
          <div class="info-cell"><div class="info-cell-label">Biển số xe</div><div class="info-cell-value" style="font-family:monospace">${v.plate}</div></div>
          <div class="info-cell"><div class="info-cell-label">Tình trạng pháp lý</div><div class="info-cell-value">${v.legalStatus || 'Chưa cập nhật'}</div></div>
          <div class="info-cell"><div class="info-cell-label">Tình trạng phạt nguội</div><div class="info-cell-value">${penaltyHTML}</div></div>
          <div class="info-cell"><div class="info-cell-label">Hạn đăng kiểm</div><div class="info-cell-value">${regHTML}</div></div>
          <div class="info-cell"><div class="info-cell-label">Vị trí hiện tại</div><div class="info-cell-value">${v.location.split(' - ')[0]}</div></div>
          <div class="info-cell"><div class="info-cell-label">Ngày nhập</div><div class="info-cell-value">${v.addedDate}</div></div>
        </div>
        <div class="info-grid">
          <div class="info-cell" style="grid-column:1/-1"><div class="info-cell-label">Số khung</div><div class="info-cell-value" style="font-family:monospace;letter-spacing:1px">${v.vin}</div></div>
          <div class="info-cell" style="grid-column:1/-1"><div class="info-cell-label">Ghi chú tình trạng xe</div><div class="info-cell-value">${v.notes || 'Không có ghi chú'}</div></div>
          <div class="info-cell" style="grid-column:1/-1"><div class="info-cell-label">Tệp đính kèm (Hồ sơ gốc)</div><div class="info-cell-value" style="display:flex;align-items:center;flex-wrap:wrap;">${attachmentHTML}</div></div>
        </div>

        ${can('viewCost') ? `
        <div class="section-title">Chi phí</div>
        <div class="cost-summary">
          <h4>Tổng giá vốn (Auto-sum)</h4>
          <div class="cost-row"><span>Giá nhập gốc</span><strong>${formatCurrencyFull(v.purchasePrice)}</strong></div>
          <div class="cost-row"><span>Phí Spa & Tân trang</span><strong>${formatCurrencyFull(v.spaFees)}</strong></div>
          <div class="cost-row"><span>Phạt nguội / Chi phí phát sinh</span><strong>${formatCurrencyFull(v.coldPenalty)}</strong></div>
          <div class="cost-total">
            <span>Tổng giá vốn</span>
            <span class="cost-total-value">${formatCurrencyFull(getTotalCost(v))}</span>
          </div>
        </div>

        ` : `
        <div class="cost-hidden-msg">
          <div style="font-size:24px">🔒</div>
          <p>Thông tin giá vốn được ẩn đối với <strong>Nhân viên Sales</strong></p>
        </div>
        `}

        <div class="action-row" style="margin-top:16px; padding-top:16px; border-top:1px solid var(--border); display:flex; gap:8px; flex-wrap:wrap;">
           ${can('moveLocation') && ['pending', 'restoring', 'available'].includes(v.status) ? `<button class="btn btn-outline btn-sm" onclick="openTransferLocation()">📍 Luân chuyển</button>` : ''}
          ${can('forceUnlock') && v.status === 'booking' ? `<button class="btn btn-danger btn-sm" onclick="openModal('modal-unlock')">🔓 Mở khóa cưỡng chế</button>` : ''}
          ${(appState.currentUser?.role === 'admin' || appState.currentUser?.role === 'thumua') ? `<button class="btn btn-outline btn-sm" onclick="openEditVehicle()" style="color:var(--navy); border-color:var(--navy); background:#fff;">✏️ Chỉnh sửa</button>` : ''}
          ${(appState.currentUser?.role === 'admin') ? `<button class="btn btn-outline btn-sm btn-danger" onclick="openDisableVehicle()" style="color:var(--alert-red); border-color:var(--alert-red-border); background:#fff;">🚫 Vô hiệu hóa</button>` : ''}
        </div>
      </div>

      <!-- Tab: Spa -->
      <div class="tab-pane ${appState.activeTab === 'spa' ? 'active' : ''}" id="tab-spa">
        <div class="section-title">Lịch sử Spa & Tân trang</div>

        ${v.spaHistory.length === 0 ? `
          <div class="empty-state" style="padding:40px 20px">
            <div class="empty-state-icon">🔧</div>
            <h3>Chưa có lịch sử Spa</h3>
            <p>Xe chưa được đưa vào quy trình tân trang</p>
          </div>
        ` : `
          <div class="spa-timeline">
            ${v.spaHistory.map(s => `
              <div class="spa-item">
                <div class="spa-item-header">
                  <span class="spa-item-name">${s.name}</span>
                  <span class="spa-item-cost">${formatCurrencyFull(s.cost)}</span>
                </div>
                <div class="spa-item-meta">📅 ${s.date} · 👤 ${s.tech}</div>
              </div>
            `).join('')}
          </div>

          <div class="cost-summary" style="margin-top:16px;">
            <h4>Tổng chi phí Spa</h4>
            <div class="cost-row"><span>Số lần dịch vụ</span><strong>${v.spaHistory.length} hạng mục</strong></div>
            <div class="cost-total">
              <span>Tổng phí Spa</span>
              <span class="cost-total-value">${formatCurrencyFull(v.spaFees)}</span>
            </div>
          </div>
        `}

        <div class="action-row">
          ${can('startSpa') && v.status === 'pending' ? `<button class="btn btn-primary btn-sm" onclick="startSpa()">🔧 Bắt đầu Spa</button>` : ''}
          ${can('updateSpa') && v.status === 'restoring' ? `<button class="btn btn-primary btn-sm" onclick="openModal('modal-add-spa-cost')">+ Thêm chi phí Spa</button>` : ''}
          ${can('updateSpa') && v.status === 'restoring' ? `<button class="btn btn-success btn-sm" onclick="openModal('modal-spa')">✓ Hoàn tất Spa</button>` : ''}
        </div>
      </div>

      <!-- Tab: Booking -->
      <div class="tab-pane ${appState.activeTab === 'booking' ? 'active' : ''}" id="tab-booking">
        ${renderBookingTab(v)}
      </div>
    </div>
  `;

  // Start countdown if needed
  if (v.status === 'booking' && v.bookingDeadline) {
    startCountdown(v.bookingDeadline);
  }
}

function renderBookingTab(v) {
  if (v.status === 'booking' && v.bookingDeadline) {
    const remaining = v.bookingDeadline - Date.now();
    const isExpired = remaining <= 0;
    return `
      <div class="section-title">Đồng hồ giữ chỗ (48 giờ)</div>
      <div class="countdown-box ${isExpired ? 'countdown-expired' : ''}" style="display:flex; flex-direction:column; align-items:center; background:var(--bg-surface); padding:20px; border-radius:8px; border:1px solid var(--border); margin-bottom:16px;">
        <div class="countdown-label" style="font-size:12px; color:var(--text-muted); text-transform:uppercase; font-weight:600; letter-spacing:1px; margin-bottom:8px;">${isExpired ? '⚠ Hết thời gian giữ chỗ' : '⏱ Thời gian còn lại'}</div>
        <div class="countdown-timer" style="font-size:32px; font-weight:300; font-family:monospace; color:var(--text-primary); letter-spacing:2px; margin-bottom:4px;">
          <span id="cd-hours">--</span>:<span id="cd-minutes">--</span>:<span id="cd-seconds">--</span>
        </div>
        <div class="countdown-subtext" style="font-size:12.5px; font-weight:600; color:var(--text-secondary); margin-top:4px;">Phụ trách: ${v.salesRep || 'N/A'}</div>
      </div>

      ${renderBookingInfo(v)}

      <div class="action-row" style="margin-top:20px; display:flex; gap:10px;">
        ${can('confirmDeposit') ? `<button class="btn btn-sapphire" onclick="openDepositModal()">💰 Xác nhận phiếu thu cọc</button>` : ''}
        ${can('forceUnlock') ? `<button class="btn btn-danger" onclick="openModal('modal-unlock')">🔓 Mở khóa cưỡng chế</button>` : ''}
      </div>
    `;
  }

  if (v.status === 'deposited') {
    return `
      <div style="background:var(--status-deposited-bg);border:1px solid #BFDBFE;border-radius:var(--radius-md);padding:16px 18px;margin-bottom:16px;text-align:center;">
        <div style="font-size:28px;margin-bottom:6px;">✅</div>
        <div style="font-size:14px;font-weight:700;color:var(--status-deposited-text)">Đã nhận cọc thành công</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:4px">Ngày nhận cọc: ${v.depositDate || 'N/A'}</div>
      </div>
      ${renderBookingInfo(v)}
      <div class="action-row" style="margin-top:20px; display:flex; gap:10px;">
        ${can('confirmDeposit') ? `<button class="btn btn-outline" onclick="alert('Xem hợp đồng cọc!')">📄 Xem hợp đồng</button>` : ''}
      </div>
    `;
  }

  if (v.status === 'sold') {
    return `
      <div style="background:var(--bg-muted);border:1px solid var(--border);border-radius:var(--radius-md);padding:24px;text-align:center;margin-bottom:16px;">
        <div style="font-size:32px;margin-bottom:8px;">🏁</div>
        <div style="font-size:14px;font-weight:700;color:var(--text-secondary)">Xe đã được bán thành công</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:4px">Ngày bán: ${v.soldDate || 'N/A'}</div>
      </div>
    `;
  }

  // Available or other status
  return `
    <div style="background:var(--bg-surface);border:1px dashed var(--border-dark);border-radius:var(--radius-md);padding:20px;text-align:center;margin-bottom:16px;">
      <div style="font-size:28px;margin-bottom:8px;">🚗</div>
      <div style="font-size:13.5px;font-weight:600;color:var(--text-secondary)">Xe ${getStatusConfig(v.status).label}</div>
      <div style="font-size:12px;color:var(--text-muted);margin-top:4px">Chưa có thông tin giữ chỗ</div>
    </div>
    <div class="action-row" style="margin-top:20px; display:flex; gap:10px;">
      ${v.status === 'available' && can('bookVehicle') ? `<button class="btn btn-gold" onclick="openModal('modal-booking')">🔒 Khóa xe (Giữ chỗ)</button>` : ''}
      ${v.status !== 'available' && can('bookVehicle') ? `<button class="btn btn-outline" disabled style="opacity:0.5;cursor:not-allowed;" onclick="showToast('error', 'Không thể mở khóa xe ở trạng thái hiện tại.')">🔒 Khóa xe (Vô hiệu hóa)</button>` : ''}
    </div>
  `;
}

function renderBookingInfo(v) {
  if (!v.bookingCustomer) return '';
  return `
    <div class="section-title">Thông tin khách hàng</div>
    <div class="booking-info">
      <div class="booking-info-row"><span>Họ tên KH</span><strong>${v.bookingCustomer}</strong></div>
      <div class="booking-info-row"><span>Số điện thoại</span><strong>${v.bookingPhone}</strong></div>
      <div class="booking-info-row"><span>Tiền cọc (giữ chỗ)</span><strong style="color:var(--navy)">${formatCurrencyFull(v.bookingDeposit || 0)}</strong></div>
      ${v.depositDate ? `<div class="booking-info-row"><span>Ngày nhận cọc</span><strong>${v.depositDate}</strong></div>` : ''}
      ${v.bookingNotes ? `<div class="booking-info-row" style="flex-direction:column;align-items:flex-start;"><span style="margin-bottom:4px;color:var(--text-muted);">Ghi chú tư vấn</span><p style="font-size:12.5px;color:var(--text-secondary);margin:0;line-height:1.4;word-break:break-word;">${v.bookingNotes}</p></div>` : ''}
    </div>
  `;
}

function switchTab(tabId) {
  appState.activeTab = tabId;
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    const tabs = ['info', 'spa', 'booking'];
    btn.classList.toggle('active', tabs[i] === tabId);
  });
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.getElementById('tab-' + tabId)?.classList.add('active');

  // Start countdown when switching to booking tab
  const v = appState.activeVehicle;
  if (tabId === 'booking' && v?.status === 'booking' && v?.bookingDeadline) {
    startCountdown(v.bookingDeadline);
  }
}

function startCountdown(deadline) {
  // Clear existing
  if (appState.countdownIntervals.main) {
    clearInterval(appState.countdownIntervals.main);
  }

  function update() {
    const now = Date.now();
    const remaining = deadline - now;
    const hoursEl   = document.getElementById('cd-hours');
    const minsEl    = document.getElementById('cd-minutes');
    const secsEl    = document.getElementById('cd-seconds');
    if (!hoursEl) { clearInterval(appState.countdownIntervals.main); return; }

    if (remaining <= 0) {
      hoursEl.textContent = '00';
      minsEl.textContent  = '00';
      secsEl.textContent  = '00';
      return;
    }

    const totalSecs = Math.floor(remaining / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;

    hoursEl.textContent = String(h).padStart(2, '0');
    minsEl.textContent  = String(m).padStart(2, '0');
    secsEl.textContent  = String(s).padStart(2, '0');
  }

  update();
  appState.countdownIntervals.main = setInterval(update, 1000);
}

// ===========================
// SPA COSTS PAGE
// ===========================
function renderSpa() {
  const page = document.getElementById('page-spa');
  const allSpaEntries = [];
  VEHICLES.forEach(v => {
    if (v.status === 'disabled') return;
    v.spaHistory.forEach(s => {
      allSpaEntries.push({ ...s, vehicleId: v.id, vehicleName: `${v.make} ${v.model}`, plate: v.plate });
    });
  });

  const activeVehicles = VEHICLES.filter(v => v.status !== 'disabled');
  const totalSpa = activeVehicles.reduce((sum, v) => sum + v.spaFees, 0);
  const avgSpa   = activeVehicles.filter(v => v.spaFees > 0).length > 0
    ? totalSpa / activeVehicles.filter(v => v.spaFees > 0).length : 0;

  page.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Chi phí Spa & Tân trang</h1>
        <p>Quản lý và theo dõi toàn bộ chi phí kỹ thuật</p>
      </div>
      ${can('updateSpa') ? `<button class="btn btn-primary" onclick="alert('Tính năng sẽ ra mắt sớm!')">+ Thêm phiếu Spa</button>` : ''}
    </div>

    <div class="spa-summary-grid">
      <div class="spa-sum-card">
        <div class="spa-sum-label">Tổng chi phí Spa</div>
        <div class="spa-sum-value gold">${formatCurrency(totalSpa)}</div>
      </div>
      <div class="spa-sum-card">
        <div class="spa-sum-label">Chi phí Spa trung bình / xe</div>
        <div class="spa-sum-value">${formatCurrency(Math.round(avgSpa))}</div>
      </div>
      <div class="spa-sum-card">
        <div class="spa-sum-label">Tổng hạng mục đã thực hiện</div>
        <div class="spa-sum-value">${allSpaEntries.length} hạng mục</div>
      </div>
    </div>

    <div class="data-table-wrap">
      <div class="card-header">
        <h3>Chi tiết chi phí Spa theo xe</h3>
        <p>${VEHICLES.filter(v => v.spaFees > 0).length} xe đã qua Spa</p>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>XE</th>
            <th>BIỂN SỐ</th>
            <th>HẠNG MỤC</th>
            <th>NGÀY</th>
            <th>KỸ THUẬT VIÊN</th>
            <th>CHI PHÍ</th>
          </tr>
        </thead>
        <tbody>
          ${allSpaEntries.map(s => `
            <tr onclick="openVehicle('${s.vehicleId}')">
              <td>
                <div style="font-weight:600">${s.vehicleName}</div>
                <div style="font-size:11px;color:var(--text-muted)">${s.vehicleId}</div>
              </td>
              <td style="font-family:monospace;font-size:12px">${s.plate}</td>
              <td>${s.name}</td>
              <td class="muted">${s.date}</td>
              <td class="muted">${s.tech}</td>
              <td class="price">${formatCurrencyFull(s.cost)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="table-footer">
        <span class="table-footer-info">Tổng ${allSpaEntries.length} hạng mục</span>
        <span style="font-size:13px;font-weight:700;color:var(--navy)">${formatCurrencyFull(totalSpa)}</span>
      </div>
    </div>
  `;
}

// ===========================
// DEPOSIT PAGE
// ===========================
function renderDeposit() {
  const page = document.getElementById('page-deposit');
  const activeVehicles = VEHICLES.filter(v => v.status !== 'disabled');
  const bookingVehicles = activeVehicles.filter(v => v.status === 'booking' || v.status === 'deposited');

  const totalDeposited = activeVehicles.filter(v => v.status === 'deposited')
    .reduce((sum, v) => sum + (v.bookingDeposit || 0), 0);
  const countBooking   = activeVehicles.filter(v => v.status === 'booking').length;
  const countDeposited = activeVehicles.filter(v => v.status === 'deposited').length;

  page.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Quản lý Cọc & Giữ chỗ</h1>
        <p>Theo dõi các giao dịch giữ chỗ và đặt cọc</p>
      </div>
    </div>

    <div class="deposit-summary">
      <div class="spa-sum-card">
        <div class="spa-sum-label">Đang giữ chỗ</div>
        <div class="spa-sum-value" style="color:var(--status-booking-text)">${countBooking} xe</div>
      </div>
      <div class="spa-sum-card">
        <div class="spa-sum-label">Đã nhận cọc</div>
        <div class="spa-sum-value" style="color:var(--status-deposited-text)">${countDeposited} xe</div>
      </div>
      <div class="spa-sum-card">
        <div class="spa-sum-label">Tổng tiền cọc đã nhận</div>
        <div class="spa-sum-value gold">${formatCurrency(totalDeposited)}</div>
      </div>
    </div>

    <div class="data-table-wrap">
      <div class="card-header">
        <h3>Danh sách Cọc & Giữ chỗ</h3>
        <p>${bookingVehicles.length} giao dịch đang xử lý</p>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>XE</th>
            <th>BIỂN SỐ</th>
            <th>KHÁCH HÀNG</th>
            <th>SỐ ĐIỆN THOẠI</th>
            <th>TRẠNG THÁI</th>
            <th>TIỀN CỌC</th>
            <th>THỜI GIAN GIỮ CHỖ</th>
            ${can('confirmDeposit') ? '<th>THAO TÁC</th>' : ''}
          </tr>
        </thead>
        <tbody>
          ${bookingVehicles.map(v => `
            <tr onclick="openVehicle('${v.id}')">
              <td>
                <div style="font-weight:600">${v.make} ${v.model} ${v.year}</div>
                <div style="font-size:11px;color:var(--text-muted)">${v.id}</div>
              </td>
              <td style="font-family:monospace;font-size:12px">${v.plate}</td>
              <td style="font-weight:600">${v.bookingCustomer || '—'}</td>
              <td class="muted">${v.bookingPhone || '—'}</td>
              <td>${renderBadge(v.status)}</td>
              <td class="price">${formatCurrencyFull(v.bookingDeposit || 0)}</td>
              <td class="muted">
                ${v.status === 'booking' && v.bookingDeadline
                  ? `⏱ ${Math.max(0, Math.ceil((v.bookingDeadline - Date.now()) / 3600000))}h còn lại`
                  : v.depositDate || '—'
                }
              </td>
              ${can('confirmDeposit') ? `
              <td onclick="event.stopPropagation()">
                ${v.status === 'booking'
                  ? `<button class="btn btn-sapphire btn-sm" onclick="openDepositModalFor('${v.id}')">💰 Xác nhận cọc</button>`
                  : `<button class="btn btn-outline btn-sm" onclick="alert('Xem hợp đồng!')">📄 Hợp đồng</button>`
                }
              </td>` : ''}
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${bookingVehicles.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <h3>Chưa có giao dịch nào</h3>
        </div>
      ` : ''}
    </div>
  `;
}

// ===========================
// AUDIT LOG
// ===========================
function renderAudit() {
  if (!can('viewAudit')) {
    document.getElementById('page-audit').innerHTML = `
      <div class="empty-state" style="margin-top:80px">
        <div class="empty-state-icon">🔒</div>
        <h3>Truy cập bị từ chối</h3>
        <p>Chức năng này chỉ dành cho <strong>Giám đốc (Admin)</strong> và <strong>Kế toán</strong></p>
      </div>`;
    return;
  }

  const page = document.getElementById('page-audit');
  page.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1>Nhật ký & Báo cáo</h1>
        <p>Lịch sử toàn bộ thao tác của người dùng — chỉ đọc</p>
      </div>
      <button class="btn btn-outline btn-sm" onclick="alert('Xuất Excel sẽ ra mắt sớm!')">📥 Xuất Excel</button>
    </div>

    <!-- Error Banner (Gateway 1) -->
    <div id="audit-error-banner" class="alert-banner danger" style="display:none; margin-bottom:14px; border-radius:4px; padding:10px 14px; font-size:13.5px;">
      <span class="alert-banner-icon">⚠️</span>
      <div class="alert-banner-text" id="audit-error-text"></div>
    </div>

    <!-- Filter Bar (Wireframe 1.2.2) -->
    <div class="filter-bar" style="margin-bottom:16px; display:flex; flex-wrap:wrap; gap:12px; align-items:center; background:var(--bg-white); padding:12px; border-radius:6px; border:1px solid var(--border);">
      <div class="filter-group" style="display:flex; align-items:center; gap:8px;">
        <span class="filter-label" style="font-size:12px; font-weight:700; color:var(--text-secondary); white-space:nowrap;">Từ ngày:</span>
        <input type="date" class="filter-select" id="audit-filter-start" style="padding:6px 12px; height:34px; border:1px solid var(--border); border-radius:4px; background:var(--bg-surface); color:var(--text-primary); outline:none;">
      </div>
      <div class="filter-group" style="display:flex; align-items:center; gap:8px;">
        <span class="filter-label" style="font-size:12px; font-weight:700; color:var(--text-secondary); white-space:nowrap;">Đến ngày:</span>
        <input type="date" class="filter-select" id="audit-filter-end" style="padding:6px 12px; height:34px; border:1px solid var(--border); border-radius:4px; background:var(--bg-surface); color:var(--text-primary); outline:none;">
      </div>
      <div class="filter-group" style="display:flex; align-items:center; gap:8px;">
        <span class="filter-label" style="font-size:12px; font-weight:700; color:var(--text-secondary); white-space:nowrap;">Nhân viên:</span>
        <select class="filter-select" id="audit-filter-user" style="padding:0 12px; height:34px; border:1px solid var(--border); border-radius:4px; background:var(--bg-surface); color:var(--text-primary); outline:none; min-width:160px;">
          <option value="all">Tất cả nhân viên</option>
          ${Object.values(USERS).map(u => `<option value="${u.name}">${u.name} (${u.roleLabel})</option>`).join('')}
          <option value="System">System (Hệ thống)</option>
        </select>
      </div>
      <button class="btn btn-primary" onclick="applyAuditFilters()" style="height:34px; padding:0 20px; font-weight:600; border-radius:4px; display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
        🔍 Tìm kiếm
      </button>
    </div>

    <div class="data-table-wrap audit-log-table">
      <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
        <h3>Lịch sử thao tác</h3>
        <p id="audit-record-count">${AUDIT_LOG.length} bản ghi</p>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 80px;">MÃ LOG</th>
            <th>THỜI GIAN</th>
            <th>TÊN NGƯỜI THỰC HIỆN</th>
            <th>HÀNH ĐỘNG</th>
            <th>XE BỊ TÁC ĐỘNG</th>
            <th>GIÁ TRỊ CŨ</th>
            <th>GIÁ TRỊ MỚI</th>
          </tr>
        </thead>
        <tbody id="audit-table-tbody">
          <!-- Rows will be dynamically loaded here -->
        </tbody>
      </table>
      <div class="table-footer">
        <span class="table-footer-info" id="audit-footer-count">Tổng ${AUDIT_LOG.length} bản ghi</span>
        <div class="pagination">
          <div class="page-btn active">1</div>
        </div>
      </div>
    </div>
  `;

  // Render initial default list
  filterAndRenderAuditTable('', '', 'all');
}

function applyAuditFilters() {
  const startVal = document.getElementById('audit-filter-start').value;
  const endVal = document.getElementById('audit-filter-end').value;
  const userVal = document.getElementById('audit-filter-user').value;
  const errorBanner = document.getElementById('audit-error-banner');
  const errorText = document.getElementById('audit-error-text');

  if (errorBanner) {
    errorBanner.style.display = 'none';
  }

  // Gateway 1: Check time logic (Từ ngày > Đến ngày)
  if (startVal && endVal && new Date(startVal) > new Date(endVal)) {
    if (errorBanner && errorText) {
      errorText.textContent = 'Vui lòng chọn khoảng thời gian hợp lệ';
      errorBanner.style.display = 'flex';
    }
    return;
  }

  // Gateway 2 is handled inside the rendering function
  filterAndRenderAuditTable(startVal, endVal, userVal);
}

function filterAndRenderAuditTable(startVal, endVal, userVal) {
  const tbody = document.getElementById('audit-table-tbody');
  if (!tbody) return;

  // Filter the list
  const filteredLogs = AUDIT_LOG.filter(log => {
    // Filter by employee
    if (userVal !== 'all' && log.user !== userVal) {
      return false;
    }

    // Filter by start date (>= startVal)
    const logDateStr = log.time.split(' ')[0]; // yyyy-mm-dd
    if (startVal && logDateStr < startVal) {
      return false;
    }

    // Filter by end date (<= endVal)
    if (endVal && logDateStr > endVal) {
      return false;
    }

    return true;
  });

  // Display record count
  const countEl = document.getElementById('audit-record-count');
  const footerEl = document.getElementById('audit-footer-count');
  if (countEl) countEl.textContent = `${filteredLogs.length} bản ghi`;
  if (footerEl) footerEl.textContent = `Tổng ${filteredLogs.length} bản ghi`;

  // Check if empty (Gateway 2)
  if (filteredLogs.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 48px; color: var(--text-muted);">
          <div style="font-size: 36px; margin-bottom: 12px;">🔍</div>
          <strong style="font-size: 15px; color: var(--text-primary);">Không thể tìm thấy dữ liệu nhật ký phù hợp</strong>
          <p style="font-size: 13px; margin-top: 6px;">Vui lòng điều chỉnh lại bộ lọc tìm kiếm của bạn.</p>
        </td>
      </tr>
    `;
    return;
  }

  // Render normal rows
  const actionLabels = {
    booking: { label: '🔒 Giữ chỗ',   cls: 'action-booking' },
    deposit: { label: '💰 Nhận cọc',  cls: 'action-deposit' },
    create:  { label: '➕ Thêm mới',  cls: 'action-create' },
    update:  { label: '✏ Cập nhật',   cls: 'action-update' },
    delete:  { label: '🗑 Xóa',        cls: 'action-delete' },
    unlock:  { label: '🔓 Mở khóa',   cls: 'action-unlock' },
  };

  tbody.innerHTML = filteredLogs.map(log => {
    const act = actionLabels[log.action] || { label: log.action, cls: '' };
    const roleLabel = USERS[log.role]?.roleLabel || (log.role === 'system' ? 'Hệ thống' : log.role);
    return `
      <tr>
        <td class="muted" style="font-family:monospace;font-size:11px">${log.id}</td>
        <td class="muted" style="white-space:nowrap;font-size:12px">${log.time}</td>
        <td>
          <div style="font-weight:600;font-size:13px">${log.user}</div>
          <span class="role-badge ${log.role}" style="font-size:9.5px; padding:1px 4px; border-radius:2px; font-weight:700;">${roleLabel}</span>
        </td>
        <td><span class="audit-action-tag ${act.cls}">${act.label}</span></td>
        <td style="font-size:12.5px; font-weight:500; color:var(--text-primary);">${log.vehicleImpact || '-'}</td>
        <td style="font-size:12px; color:var(--text-secondary); max-width:200px; white-space:normal; word-break:break-all;">${log.oldValue || '-'}</td>
        <td style="font-size:12px; color:var(--text-secondary); max-width:200px; white-space:normal; word-break:break-all;">${log.newValue || '-'}</td>
      </tr>
    `;
  }).join('');
}

// ===========================
// TOPBAR & ROLE SWITCHER
// ===========================
function updateTopbarUser() {
  const user = appState.currentUser;
  if (!user) return;

  // Avatar
  document.getElementById('user-avatar').textContent = user.avatar;

  // Role selector
  document.getElementById('role-select').value = user.id;

  // User dropdown info
  const nameEl  = document.getElementById('user-dropdown-name');
  const emailEl = document.getElementById('user-dropdown-email');
  const roleEl  = document.getElementById('user-dropdown-role');
  if (nameEl)  nameEl.textContent  = user.name;
  if (emailEl) emailEl.textContent = user.email;
  if (roleEl) {
    roleEl.textContent = user.roleLabel;
    roleEl.className   = `role-badge ${user.role}`;
  }

  // Show/hide nav based on role
  const navMap = {
    dashboard: 'viewDashboard',
    vehicles:  'viewVehicles',
    spa:       'viewSpaMenu',
    deposit:   'viewDepositMenu',
    audit:     'viewAudit'
  };
  Object.keys(navMap).forEach(page => {
    const nav = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (nav) nav.style.display = can(navMap[page]) ? '' : 'none';
  });

  // Re-render current page to apply new role permissions
  if (appState.currentPage) renderPage(appState.currentPage);
}

function switchRole(userId) {
  if (USERS[userId]) {
    appState.currentUser = USERS[userId];
    updateTopbarUser();
    
    // Redirect if current page is not allowed
    const navMap = {
      dashboard: 'viewDashboard',
      vehicles:  'viewVehicles',
      spa:       'viewSpaMenu',
      deposit:   'viewDepositMenu',
      audit:     'viewAudit'
    };
    if (!can(navMap[appState.currentPage])) {
      showPage('vehicles');
    }
  }
}

function startBackgroundTasks() {
  // Auto-Release Task (runs every 10s for demo, normally 1 minute)
  setInterval(() => {
    let released = false;
    const now = Date.now();
    VEHICLES.forEach(v => {
      if (v.status === 'booking' && v.bookingDeadline && now > v.bookingDeadline) {
        // Expired -> auto release
        v.status = 'available';
        v.bookingDeadline = null;
        v.bookingCustomer = null;
        v.bookingPhone = null;
        v.salesRep = null;
        
        addAuditLog('unlock', 'action-unlock', `Từ: Đang giữ chỗ -> Thành: Sẵn sàng bán (Lý do: Quá hạn booking 48h)`, 'System', 'system', true, `${v.make} ${v.model} (${v.id})`, 'Đang giữ chỗ', 'Sẵn sàng bán');
        showToast('danger', `Hệ thống: Xe ${v.id} đã quá hạn và được tự động giải phóng.`);
        released = true;
      }
    });

    if (released) {
      if (appState.currentPage === 'dashboard') renderDashboard();
      if (appState.currentPage === 'vehicles') renderVehicles();
      if (appState.activeVehicle && appState.activeVehicle.status === 'available') {
        renderSlideover(appState.activeVehicle); // Update if open
      }
    }
  }, 10000); // 10s for demo
}

// ===========================
// VEHICLE LIFE CYCLE LOGIC (THEME 2)
// ===========================
// 1. Create/Edit Vehicle Profile (US 2.1.1 & US 2.1.4)
function openCreateVehicle() {
  appState.editMode = false;

  // Reset modal headers
  const titleEl = document.getElementById('modal-vehicle-title');
  const subtitleEl = document.getElementById('modal-vehicle-subtitle');
  if (titleEl) titleEl.innerHTML = "➕ Tạo hồ sơ xe mới";
  if (subtitleEl) subtitleEl.innerHTML = "Điền đầy đủ thông tin. Trạng thái mặc định: Chờ tân trang.";

  // Reset form fields
  document.getElementById('fv-vin').value = '';
  document.getElementById('fv-plate').value = '';
  document.getElementById('fv-make').value = '';
  document.getElementById('fv-model').value = '';
  document.getElementById('fv-year').value = '';
  document.getElementById('fv-color').value = '';
  document.getElementById('fv-km').value = '';
  document.getElementById('fv-legal').value = '';
  document.getElementById('fv-penalty').value = '';
  document.getElementById('fv-registration').value = '';
  document.getElementById('fv-price').value = '';
  document.getElementById('fv-location').value = '';
  document.getElementById('fv-notes').value = '';

  // Hide error banner if any
  const banner = document.getElementById('form-error-banner');
  if (banner) banner.style.display = 'none';

  // Open modal
  openModal('modal-add-vehicle');
}

function openEditVehicle() {
  const v = appState.activeVehicle;
  if (!v) return;

  appState.editMode = true;

  // Change modal headers
  const titleEl = document.getElementById('modal-vehicle-title');
  const subtitleEl = document.getElementById('modal-vehicle-subtitle');
  if (titleEl) titleEl.innerHTML = "✏️ Chỉnh sửa hồ sơ xe";
  if (subtitleEl) subtitleEl.innerHTML = `Chỉnh sửa thông tin xe ${v.id}. Điền đầy đủ các thông tin cần thiết.`;

  // Pre-fill form fields
  document.getElementById('fv-vin').value = v.vin || '';
  document.getElementById('fv-plate').value = v.plate && v.plate !== 'Chưa có' ? v.plate : '';
  document.getElementById('fv-make').value = v.make || '';
  document.getElementById('fv-model').value = v.model || '';
  document.getElementById('fv-year').value = v.year || '';
  document.getElementById('fv-color').value = v.color || '';
  document.getElementById('fv-km').value = v.km || 0;
  document.getElementById('fv-legal').value = v.legalStatus || '';
  document.getElementById('fv-penalty').value = String(!!v.penaltyStatus);
  document.getElementById('fv-registration').value = v.registrationExpiry || '';
  document.getElementById('fv-price').value = v.purchasePrice || 0;
  document.getElementById('fv-location').value = v.location || '';
  document.getElementById('fv-notes').value = v.notes || '';

  // Hide error banner if any
  const banner = document.getElementById('form-error-banner');
  if (banner) banner.style.display = 'none';

  // Open modal
  openModal('modal-add-vehicle');
}

// 2. Disable/Soft Delete Vehicle Profile (US 2.1.5)
function openDisableVehicle() {
  const v = appState.activeVehicle;
  if (!v) return;

  // Check constraints: booking, deposited, or sold
  if (['booking', 'deposited', 'sold'].includes(v.status)) {
    showToast('danger', 'Không thể vô hiệu hóa do xe đang nằm trong quá trình giao dịch');
    return;
  }

  // Pre-fill vehicle name in modal
  const nameEl = document.getElementById('disable-vehicle-name');
  if (nameEl) {
    nameEl.textContent = `${v.make} ${v.model} (${v.id})`;
  }

  openModal('modal-disable-vehicle');
}

function submitDisableVehicle() {
  const v = appState.activeVehicle;
  if (!v) return;

  const oldStatus = v.status;
  v.status = 'disabled';

  addAuditLog('delete', 'action-delete', `Vô hiệu hóa hồ sơ xe ${v.make} ${v.model} (${v.id})`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, oldStatus, 'disabled');

  showToast('success', 'Đã vô hiệu hóa hồ sơ xe thành công');
  closeModal('modal-disable-vehicle');
  closeSlideover();

  // Refresh lists/pages
  if (appState.currentPage === 'vehicles') renderVehicles();
  if (appState.currentPage === 'dashboard') renderDashboard();
}

// 3. File Attachments Management (US 2.1.2 & US 2.1.3)
let selectedFileData = null; // Store selected file details globally in memory

function openUploadFileModal() {
  const v = appState.activeVehicle;
  if (!v) return;

  // Clear previous state
  clearFileSelect();
  const errBanner = document.getElementById('upload-error');
  if (errBanner) errBanner.style.display = 'none';

  openModal('modal-upload-file');
}

function handleFileSelect(input) {
  const file = input.files[0];
  if (!file) return;

  const errBanner = document.getElementById('upload-error');
  const errText = document.getElementById('upload-error-text');
  const preview = document.getElementById('file-preview');
  const previewName = document.getElementById('file-preview-name');
  const previewSize = document.getElementById('file-preview-size');
  const previewIcon = document.getElementById('file-preview-icon');
  const previewImg = document.getElementById('file-preview-img');
  const saveBtn = document.getElementById('btn-save-upload');

  if (errBanner) errBanner.style.display = 'none';

  // Check file type
  const ext = file.name.split('.').pop().toLowerCase();
  const allowedExts = ['jpg', 'jpeg', 'png', 'pdf'];
  if (!allowedExts.includes(ext)) {
    if (errBanner && errText) {
      errText.textContent = 'Định dạng tệp không hợp lệ. Chỉ cho phép JPG, PNG, PDF.';
      errBanner.style.display = 'flex';
    }
    return;
  }

  // Check file size: images (JPG, PNG) <= 10MB, PDF <= 20MB
  const isPdf = ext === 'pdf';
  const maxSize = isPdf ? 20 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    if (errBanner && errText) {
      errText.textContent = `Dung lượng tệp quá lớn. Tối đa ${isPdf ? '20MB' : '10MB'}.`;
      errBanner.style.display = 'flex';
    }
    return;
  }

  // Store file details in memory
  selectedFileData = {
    name: file.name,
    size: file.size,
    type: file.type
  };

  // Update UI
  if (previewName) previewName.textContent = file.name;
  if (previewSize) previewSize.textContent = (file.size / 1024 / 1024).toFixed(2) + ' MB';
  
  if (isPdf) {
    if (previewIcon) previewIcon.textContent = '📄';
    if (previewImg) previewImg.style.display = 'none';
  } else {
    if (previewIcon) previewIcon.textContent = '🖼️';
    // Show image preview
    const reader = new FileReader();
    reader.onload = function(e) {
      if (previewImg) {
        previewImg.src = e.target.result;
        previewImg.style.display = 'block';
      }
    };
    reader.readAsDataURL(file);
  }

  if (preview) preview.style.display = 'block';
  if (saveBtn) {
    saveBtn.removeAttribute('disabled');
    saveBtn.style.opacity = '1';
    saveBtn.style.cursor = 'pointer';
  }
}

// Global scope definition so the HTML button is able to clear file input properly
window.clearFileSelect = clearFileSelect;

function clearFileSelect() {
  selectedFileData = null;
  const input = document.getElementById('file-input');
  if (input) input.value = '';

  const preview = document.getElementById('file-preview');
  if (preview) preview.style.display = 'none';

  const previewImg = document.getElementById('file-preview-img');
  if (previewImg) {
    previewImg.src = '';
    previewImg.style.display = 'none';
  }

  const saveBtn = document.getElementById('btn-save-upload');
  if (saveBtn) {
    saveBtn.setAttribute('disabled', 'true');
    saveBtn.style.opacity = '0.4';
    saveBtn.style.cursor = 'not-allowed';
  }
}

function submitFileUpload() {
  const v = appState.activeVehicle;
  if (!v || !selectedFileData) return;

  const oldFile = v.attachments || 'Không có';
  v.attachments = selectedFileData.name;

  addAuditLog('update', 'action-update', `Tải lên tệp đính kèm ${selectedFileData.name} cho xe ${v.make} ${v.model} (${v.id})`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, oldFile, selectedFileData.name);

  showToast('success', 'Đã tải lên tệp đính kèm thành công');
  closeModal('modal-upload-file');

  // Re-render components
  renderSlideover(v);
  if (appState.currentPage === 'vehicles') renderVehicles();
}

function openDeleteFileModal(filename) {
  const v = appState.activeVehicle;
  if (!v) return;

  const nameEl = document.getElementById('delete-file-name');
  if (nameEl) nameEl.textContent = filename;

  openModal('modal-delete-file');
}

function submitDeleteFile() {
  const v = appState.activeVehicle;
  if (!v) return;

  const oldFile = v.attachments;
  v.attachments = null;

  addAuditLog('update', 'action-update', `Xóa tệp đính kèm ${oldFile} của xe ${v.make} ${v.model} (${v.id})`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, oldFile, 'Không có');

  showToast('success', 'Đã xóa tệp đính kèm thành công');
  closeModal('modal-delete-file');

  // Re-render components
  renderSlideover(v);
  if (appState.currentPage === 'vehicles') renderVehicles();
}

// ===========================
// VEHICLE TRANSFER & DEPOSIT HELPERS (THEME 3 & 4)
// ===========================
function openDisableVehicleFromRow(vehicleId) {
  const v = VEHICLES.find(x => x.id === vehicleId);
  if (!v) return;
  appState.activeVehicle = v;
  openDisableVehicle();
}

function openTransferLocation() {
  const v = appState.activeVehicle;
  if (!v) return;

  // Prefill the modal fields
  document.getElementById('tf-vehicle-name').value = `${v.id} · ${v.make} ${v.model} (${v.plate || 'Chưa có'})`;
  document.getElementById('tf-current-location').value = v.location;
  document.getElementById('tf-new-location').value = '';
  document.getElementById('tf-reason').value = '';

  openModal('modal-transfer-location');
}

function submitTransferLocation() {
  const v = appState.activeVehicle;
  if (!v) {
    showToast('error', 'Vui lòng chọn xe cần luân chuyển.');
    return;
  }

  const newLoc = document.getElementById('tf-new-location').value.trim();
  const reason = document.getElementById('tf-reason').value.trim();

  if (!newLoc) {
    showToast('error', 'Vui lòng chọn vị trí mới.');
    return;
  }

  if (newLoc === v.location) {
    showToast('error', 'Không thể luân chuyển do vị trí mới trùng với vị trí hiện tại của xe.');
    return;
  }

  const oldLoc = v.location;
  v.location = newLoc;

  // Log transfer
  addAuditLog('move', 'action-update', `Luân chuyển vị trí xe từ ${oldLoc} sang ${newLoc}. Lý do: ${reason || 'Không có'}`, appState.currentUser.name, appState.currentUser.role, false, `${v.make} ${v.model} (${v.id})`, `Vị trí cũ: ${oldLoc}`, `Vị trí mới: ${newLoc}`);

  showToast('success', 'Luân chuyển vị trí xe thành công.');
  closeModal('modal-transfer-location');

  // Refresh
  renderSlideover(v);
  if (appState.currentPage === 'vehicles') renderVehicles();
}

function openDepositModal() {
  const v = appState.activeVehicle;
  if (!v) return;

  // Clear modal values first
  document.getElementById('deposit-name').value = '';
  document.getElementById('deposit-phone').value = '';
  document.getElementById('deposit-sales').value = '';
  document.getElementById('deposit-date').value = new Date().toISOString().split('T')[0]; // Pre-fill today's date
  document.getElementById('deposit-amount').value = '';
  document.getElementById('deposit-method').value = 'Tiền mặt';
  document.getElementById('deposit-tx').value = '';
  document.getElementById('deposit-tx-wrapper').style.display = 'none';
  document.getElementById('deposit-notes').value = '';

  // If vehicle is booked, pre-fill booking customer details
  if (v.status === 'booking') {
    document.getElementById('deposit-name').value = v.bookingCustomer || '';
    document.getElementById('deposit-phone').value = v.bookingPhone || '';
    document.getElementById('deposit-sales').value = v.salesRep || '';
    if (v.bookingDeposit) {
      document.getElementById('deposit-amount').value = v.bookingDeposit;
    }
  }

  openModal('modal-deposit');
}

function openDepositModalFor(vehicleId) {
  const v = VEHICLES.find(x => x.id === vehicleId);
  if (!v) return;
  appState.activeVehicle = v;
  openDepositModal();
}

// ===========================
// INIT
// ===========================
document.addEventListener('DOMContentLoaded', () => {
  startBackgroundTasks();
  
  // Login form
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const userId = document.getElementById('login-user').value.trim();
    const pass   = document.getElementById('login-pass').value.trim();
    const errEl  = document.getElementById('login-error');

    if (errEl) {
      errEl.style.display = 'none';
    }

    if (!userId || !pass) {
      if (errEl) {
        errEl.textContent = 'Vui lòng nhập đầy đủ thông tin';
        errEl.style.display = 'block';
      }
      return;
    }

    if (USERS[userId] && pass === 'auto99') {
      login(userId);
      showScreen('app');
      updateTopbarUser();
      if (can('viewDashboard')) {
        showPage('dashboard');
      } else {
        showPage('vehicles');
      }
      showToast('success', 'Đăng nhập thành công');
    } else {
      if (errEl) {
        errEl.textContent = 'Không thể đăng nhập do thông tin không chính xác';
        errEl.style.display = 'block';
      }
    }
  });

  // Sidebar nav
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => {
      showPage(item.dataset.page);
    });
  });

  // Role switcher
  document.getElementById('role-select').addEventListener('change', (e) => {
    switchRole(e.target.value);
  });

  // Overlay click closes slideover
  document.getElementById('overlay').addEventListener('click', closeSlideover);

  // Show login screen initially
  showScreen('login');
});
