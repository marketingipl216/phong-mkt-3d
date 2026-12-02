// =====================================================================
// TÒA NHÀ IPL 6 TẦNG — phòng ban, nhân sự, bố cục, đồ vật tương tác
// ---------------------------------------------------------------------
// Mọi tầng dùng chung một hệ toạ độ X/Z (giống nhau từng tầng), chỉ khác
// chỉ số tầng. Khung chung của mỗi tầng:
//   • Dãy phòng:      X -34 → 58,  Z -13 → 13
//   • Hành lang trước: Z 13 → 17 (nối mọi phòng với 2 lõi thang máy)
//   • Lõi thang máy:   Tây X -42 → -34, Đông X 58 → 66
// Muốn đổi người/phòng: sửa danh sách STAFF và ROOMS bên dưới.
// =====================================================================
import { DEFAULT_MEMBERS, POIS_3D, OBSTACLES } from "./data.js";

export const FLOOR_H = 6.4; // chiều cao 1 tầng khi xếp chồng thật
export const EXPLODE_H = 15; // khoảng cách tầng khi xem "toàn tòa nhà" (tách lớp)
export const FLOOR_COUNT = 6;
export const NAV_BOUNDS = { minX: -41.2, maxX: 65.2, minZ: -11.6, maxZ: 16.3 };
export const HALL = { z1: 13, z2: 17 };
export const BUILD = { minX: -42, maxX: 66, minZ: -13, maxZ: 17 };

// 2 lõi thang máy, cùng toạ độ ở mọi tầng → đi thang máy = đổi tầng tại chỗ
export const CORES = [
  { id: "W", x1: -42, x2: -34, spot: { x: -38.4, z: 4.2, rotY: -Math.PI / 2 }, liftX: -41.75 },
  { id: "E", x1: 58, x2: 66, spot: { x: 62.4, z: 4.2, rotY: Math.PI / 2 }, liftX: 65.75 }
];

// Màu chủ đạo theo logo từng khối
export const BRANDS = {
  ipl: { label: "IPL", color: "#1a72b9", dark: "#0f4f86", light: "#dbeafe", floor: "#cfe3f5", logo: "assets/brand/logo-ipl.png", ink: "#ffffff" },
  icare: { label: "iCare", color: "#e11d2a", dark: "#a3121c", light: "#fee2e2", floor: "#f8d9d9", logo: "assets/brand/logo-icare.png", ink: "#ffffff" },
  irecovery: { label: "iRecovery", color: "#007a55", dark: "#005a3e", light: "#d1fae5", floor: "#cdeedd", logo: "assets/brand/logo-irecovery.png", ink: "#ffffff" },
  isolution: { label: "iSolution", color: "#f5c218", dark: "#a87c00", light: "#fef9c3", floor: "#fbefc0", logo: "assets/brand/logo-isolution.png", ink: "#2f2400" },
  exec: { label: "Ban TGĐ", color: "#1e293b", dark: "#0f172a", light: "#e2e8f0", floor: "#e5e7eb", logo: "assets/brand/logo-ipl.png", ink: "#ffffff" },
  neutral: { label: "Chung", color: "#64748b", dark: "#334155", light: "#f1f5f9", floor: "#e2e8f0", logo: null, ink: "#ffffff" }
};

export const FLOORS = [
  { n: 1, name: "Tầng 1", title: "iCare + Khu giữ xe", icon: "🛠️" },
  { n: 2, name: "Tầng 2", title: "TGĐ • iRecovery • iSolution • Pantry", icon: "💼" },
  { n: 3, name: "Tầng 3", title: "IPL 3 chi nhánh + Họp nhỏ", icon: "🏢" },
  { n: 4, name: "Tầng 4", title: "MKT • Chợ Tech • KT-HCNS • Họp lớn", icon: "📣" },
  { n: 5, name: "Tầng 5", title: "Sports + Party", icon: "⚽" },
  { n: 6, name: "Tầng 6", title: "Sân thượng", icon: "🌤️" }
];

// Phòng: id, tầng, tên, khối màu, biên X/Z
export const ROOMS = [
  // Tầng 1
  { id: "icare_tb_pc", floor: 1, name: "iComputer Tân Bình", short: "iCom TB", brand: "icare", icon: "💻", x1: -34, x2: -16, z1: -13, z2: -1, door: [-20.4, -17.4] },
  { id: "icare_tb_mo", floor: 1, name: "iMobile Tân Bình", short: "iMo TB", brand: "icare", icon: "📱", x1: -16, x2: -6, z1: -13, z2: -1, door: [-9.6, -6.6] },
  { id: "icare_q5", floor: 1, name: "iCare Quận 5", short: "iCare Q5", brand: "icare", icon: "🛠️", x1: -6, x2: 10, z1: -13, z2: -1, door: [-5.4, -2.4] },
  { id: "icare_td", floor: 1, name: "iCare Thủ Đức", short: "iCare TĐ", brand: "icare", icon: "🛠️", x1: 10, x2: 26, z1: -13, z2: -1, door: [22.4, 25.4] },
  { id: "icare_lobby", floor: 1, name: "Sảnh tiếp khách iCare", short: "Sảnh iCare", brand: "icare", icon: "🛎️", x1: -34, x2: 26, z1: -1, z2: 13 },
  { id: "parking", floor: 1, name: "Khu giữ xe", short: "Giữ xe", brand: "neutral", icon: "🛵", x1: 26, x2: 58, z1: -13, z2: 13 },
  // Tầng 2
  { id: "pantry", floor: 2, name: "Pantry", short: "Pantry", brand: "neutral", icon: "🧋", x1: -34, x2: -18, z1: -13, z2: 13 },
  { id: "irecovery", floor: 2, name: "iRecovery — Khôi phục dữ liệu", short: "iRecovery", brand: "irecovery", icon: "💾", x1: -18, x2: 14, z1: -13, z2: 1 },
  { id: "tgd", floor: 2, name: "Phòng Tổng Giám đốc", short: "Phòng TGĐ", brand: "exec", icon: "👔", x1: -14, x2: 14, z1: 1, z2: 13 },
  { id: "isolution", floor: 2, name: "iSolution", short: "iSolution", brand: "isolution", icon: "🌐", x1: 14, x2: 40, z1: -13, z2: 13 },
  { id: "server", floor: 2, name: "Phòng Server & Kho", short: "Server", brand: "neutral", icon: "🗄️", x1: 40, x2: 58, z1: -13, z2: 13 },
  // Tầng 3
  { id: "ipl_tb", floor: 3, name: "IPL Tân Bình", short: "IPL TB", brand: "ipl", icon: "🏢", x1: -34, x2: -10, z1: -13, z2: 13 },
  { id: "ipl_q5", floor: 3, name: "IPL Quận 5", short: "IPL Q5", brand: "ipl", icon: "🏢", x1: -10, x2: 14, z1: -13, z2: 13 },
  { id: "ipl_td", floor: 3, name: "IPL Thủ Đức", short: "IPL TĐ", brand: "ipl", icon: "🏢", x1: 14, x2: 40, z1: -13, z2: 13 },
  { id: "meet_small", floor: 3, name: "Phòng họp nhỏ (≤14 người)", short: "Họp nhỏ", brand: "neutral", icon: "🗣️", x1: 40, x2: 58, z1: -13, z2: 13 },
  // Tầng 4
  { id: "kthcns", floor: 4, name: "Phòng KT-HCNS", short: "KT-HCNS", brand: "ipl", icon: "🧾", x1: -34, x2: -18, z1: -13, z2: 13 },
  { id: "mkt", floor: 4, name: "Phòng MKT", short: "MKT", brand: "ipl", icon: "📣", x1: -18, x2: 18, z1: -13, z2: 13 },
  { id: "chotech", floor: 4, name: "Chợ Tech Studio", short: "Chợ Tech", brand: "neutral", icon: "🎙️", x1: 18, x2: 34, z1: -13, z2: 13 },
  { id: "meet_big", floor: 4, name: "Phòng họp lớn (50 chỗ)", short: "Họp lớn", brand: "neutral", icon: "🎥", x1: 34, x2: 58, z1: -13, z2: 13 },
  // Tầng 5
  { id: "sports", floor: 5, name: "Phòng Sports", short: "Sports", brand: "neutral", icon: "⚽", x1: -34, x2: 34, z1: -13, z2: 13 },
  { id: "party", floor: 5, name: "Party Room", short: "Party", brand: "neutral", icon: "🍻", x1: 34, x2: 58, z1: -13, z2: 13 },
  // Tầng 6
  { id: "rooftop", floor: 6, name: "Sân thượng", short: "Sân thượng", brand: "neutral", icon: "🌤️", x1: -34, x2: 58, z1: -13, z2: 13 }
];
export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export function roomAt(floor, x, z) {
  // ưu tiên phòng nhỏ (khớp chặt hơn)
  let best = null;
  for (const r of ROOMS) {
    if (r.floor !== floor) continue;
    if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {
      const area = (r.x2 - r.x1) * (r.z2 - r.z1);
      if (!best || area < best.area) best = { room: r, area };
    }
  }
  if (best) return best.room;
  if (z > HALL.z1) return { id: "hall", floor, name: "Hành lang", short: "Hành lang", brand: "neutral", icon: "🚶" };
  return { id: "core", floor, name: "Sảnh thang máy", short: "Thang máy", brand: "neutral", icon: "🛗" };
}

// ---------------------------------------------------------------------
// NHÂN SỰ — mỗi người 1 id riêng (trùng tên vẫn khác id), hiển thị kèm phòng
// desk: bench (bàn sửa máy tính) | phone (bàn sửa điện thoại) | office | admin
//       | exec (bàn giám đốc) | lab (bàn khôi phục dữ liệu) | lead
// ---------------------------------------------------------------------
const PI = Math.PI;
const HAIR = ["shortNeat", "spiky", "curly", "messy", "shortNeat", "spiky"];
const HAIR_COLORS = ["#1b1d24", "#2b1d17", "#3e2616", "#111827", "#4a2c18", "#1d1f26"];
const PANTS = ["#1f2937", "#334155", "#d5be9a", "#1e3a5f", "#3f3f46"];
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
// Ngoại hình trung tính, cố định theo id (sửa trực tiếp trường appearance nếu muốn)
function autoLook(id) {
  const h = hash(id);
  return {
    gender: "neutral",
    hairStyle: HAIR[h % HAIR.length],
    hairColor: HAIR_COLORS[(h >> 3) % HAIR_COLORS.length],
    pantsColor: PANTS[(h >> 6) % PANTS.length],
    glasses: (h >> 9) % 4 === 0,
    headset: false,
    eyelashes: false
  };
}

const ROLE_KIT = {
  admin: { skills: ["Tiếp nhận khách", "Báo giá", "Hồ sơ máy", "CSKH"], bubbles: ["🧾 Tiếp nhận máy khách gửi", "📞 Gọi báo giá cho khách", "🗂️ Cập nhật phiếu sửa chữa", "😊 Dạ em chào anh chị!"] },
  techPC: { skills: ["Sửa laptop/PC", "Thay linh kiện", "Cài đặt", "Vệ sinh máy"], bubbles: ["🔧 Đang tháo máy kiểm tra", "🔥 Hàn lại chân IC", "🧪 Test RAM, ổ cứng...", "✅ Máy khách chạy ngon rồi!"] },
  techPhone: { skills: ["Sửa điện thoại", "Ép kính", "Thay pin", "Main board"], bubbles: ["📱 Đang ép kính màn hình", "🔬 Soi main dưới kính hiển vi", "🔋 Thay pin chính hãng", "✅ Xong máy cho khách!"] },
  lead: { skills: ["Điều phối chi nhánh", "Doanh số", "Kỹ thuật", "Đào tạo"], bubbles: ["📊 Check doanh số chi nhánh", "👀 Theo dõi máy tồn", "📣 Họp nhanh team kỹ thuật", "💪 Cố lên anh em!"] },
  director: { skills: ["Chiến lược", "Kinh doanh", "Đối tác", "Quản trị"], bubbles: ["📈 Xem báo cáo tuần", "🤝 Gặp đối tác", "🧭 Định hướng quý mới", "☕ Pha ly trà"] },
  techData: { skills: ["Khôi phục dữ liệu", "Phòng sạch", "RAID/NAS", "Ổ cứng hỏng cơ"], bubbles: ["💾 Clone ổ cứng hỏng...", "🧪 Mở ổ trong phòng sạch", "📂 Dựng lại cấu trúc file", "✅ Cứu được 98% dữ liệu!"] },
  techISo: { skills: ["Hạ tầng mạng", "Camera", "Wifi doanh nghiệp", "Tổng đài"], bubbles: ["🌐 Cấu hình switch, router", "📷 Lên phương án camera", "📡 Đo sóng wifi công trình", "🧰 Chuẩn bị đồ đi thi công"] },
  techIPL: { skills: ["Kỹ thuật IT", "Bảo trì", "Lắp đặt", "Hỗ trợ khách"], bubbles: ["🖥️ Bảo trì hệ thống khách", "🔌 Lắp đặt thiết bị", "📋 Viết biên bản nghiệm thu", "✅ Ticket xong!"] },
  sale: { skills: ["Tư vấn bán hàng", "Báo giá", "Chăm sóc KH", "Chốt đơn"], bubbles: ["📞 Gọi khách chốt đơn", "💼 Soạn báo giá", "🤝 Hẹn gặp khách", "🎯 Đạt KPI tuần!"] },
  accountant: { skills: ["Kế toán", "Thuế", "Công nợ", "Báo cáo tài chính"], bubbles: ["🧮 Đối chiếu công nợ", "📑 Lên báo cáo thuế", "💰 Duyệt chi", "📊 Chốt sổ cuối tháng"] }
};

// [id, tên, vai trò, phòng, kit, ghế [x, z, hướng], loại bàn, tuỳ chọn]
const STAFF_ROWS = [
  // ===== TẦNG 1 — iComputer Tân Bình =====
  ["van_ictb", "Vân", "Admin", "icare_tb_pc", "admin", [-25.5, -4.2, 0], "admin"],
  ["minh", "Minh", "Lead iCare TB", "icare_tb_pc", "lead", [-19.8, -10.6, 0], "lead", { existing: true }],
  ["tiep", "Tiếp", "KT Máy tính", "icare_tb_pc", "techPC", [-31.4, -10.6, 0], "bench"],
  ["dung", "Dũng", "KT Máy tính", "icare_tb_pc", "techPC", [-28.0, -10.6, 0], "bench"],
  ["truong", "Trường", "KT Máy tính", "icare_tb_pc", "techPC", [-24.6, -10.6, 0], "bench"],
  // iMobile Tân Bình
  ["hoa", "Hòa", "Lead iMobile TB", "icare_tb_mo", "lead", [-13.4, -10.6, 0], "phone", { existing: true }],
  ["phuoc_imo", "Phước", "KT Điện thoại", "icare_tb_mo", "techPhone", [-9.2, -10.6, 0], "phone"],
  // iCare Quận 5
  ["vinh", "Vinh", "Lead iCare Q5", "icare_q5", "lead", [7.9, -10.6, 0], "lead", { existing: true }],
  ["uyen", "Uyên", "Admin", "icare_q5", "admin", [2.6, -4.2, 0], "admin"],
  ["khai", "Khải", "KT Máy tính", "icare_q5", "techPC", [-3.8, -10.6, 0], "bench"],
  ["tam_icq5", "Tâm", "KT Máy tính", "icare_q5", "techPC", [-0.9, -10.6, 0], "bench"],
  ["hung_p", "P.Hùng", "KT Điện thoại", "icare_q5", "techPhone", [2.0, -10.6, 0], "phone"],
  ["hung_d", "Đ.Hùng", "KT Điện thoại", "icare_q5", "techPhone", [4.9, -10.6, 0], "phone"],
  // iCare Thủ Đức
  ["quyen", "Quyên", "Admin", "icare_td", "admin", [16.6, -4.2, 0], "admin"],
  ["phuoc_ictd", "Phước", "Lead iCare TĐ", "icare_td", "lead", [23.4, -10.6, 0], "lead"],
  ["quynh_ictd", "Quỳnh", "KT Máy tính", "icare_td", "techPC", [12.8, -10.6, 0], "bench"],
  ["trieu", "Triểu", "KT Máy tính", "icare_td", "techPC", [15.9, -10.6, 0], "bench"],
  ["thao_ictd", "Thảo", "KT Điện thoại", "icare_td", "techPhone", [19.0, -10.6, 0], "phone"],

  // ===== TẦNG 2 =====
  ["tu", "Anh Tú", "Tổng Giám đốc", "tgd", "director", [-7.5, 3.4, 0], "exec", { existing: true }],
  ["khuong", "Khương", "Lead iRecovery", "irecovery", "lead", [9.0, -10.6, 0], "lab", { existing: true }],
  ["phuc_irec", "Phúc", "KT Khôi phục DL", "irecovery", "techData", [-9.6, -10.6, 0], "lab"],
  ["tien_irec", "Tiên", "Admin", "irecovery", "admin", [-11.5, -4.0, 0], "admin"],
  ["dil", "Đil", "GĐ iSolution", "isolution", "director", [35.6, -9.6, 0], "exec"],
  ["quynh_isol", "Quỳnh", "Admin", "isolution", "admin", [19.0, 6.4, 0], "admin"],
  ["quan_isol", "Quan", "KT iSolution", "isolution", "techISo", [17.2, -10.6, 0], "office"],
  ["giang_isol", "Giang", "KT iSolution", "isolution", "techISo", [20.6, -10.6, 0], "office"],
  ["quy_isol", "Quý", "KT iSolution", "isolution", "techISo", [24.0, -10.6, 0], "office"],
  ["viet_isol", "Việt", "Kỹ thuật", "isolution", "techISo", [27.4, -10.6, 0], "office"],
  ["phung_isol", "Phụng", "Kỹ thuật", "isolution", "techISo", [17.2, -4.2, 0], "office"],
  ["duc_isol", "Đức", "Kỹ thuật", "isolution", "techISo", [20.6, -4.2, 0], "office"],
  ["nghia_isol", "Nghĩa", "Kỹ thuật", "isolution", "techISo", [24.0, -4.2, 0], "office"],

  // ===== TẦNG 3 — IPL =====
  ["tan", "Tân", "Lead IPL TB", "ipl_tb", "lead", [-14.6, -10.6, 0], "lead", { existing: true }],
  ["tien_ipltb", "Tiền", "Admin", "ipl_tb", "admin", [-30.4, 5.4, 0], "admin"],
  ["phong_ipltb", "Phong", "Kỹ thuật", "ipl_tb", "techIPL", [-31.2, -10.6, 0], "office"],
  ["thuan_ipltb", "Thuận", "Kỹ thuật", "ipl_tb", "techIPL", [-27.8, -10.6, 0], "office"],
  ["tam_ipltb", "Tâm", "Kỹ thuật", "ipl_tb", "techIPL", [-24.4, -10.6, 0], "office"],
  ["nguyen_ipltb", "Nguyên", "Kỹ thuật", "ipl_tb", "techIPL", [-21.0, -10.6, 0], "office"],
  ["ly", "Anh Lỳ", "GĐ IPL Q5", "ipl_q5", "director", [9.8, -9.6, 0], "exec", { existing: true }],
  ["dat", "Đạt", "Lead IPL Q5", "ipl_q5", "lead", [4.4, -10.6, 0], "lead", { existing: true }],
  ["tuyen_iplq5", "Tuyền", "Admin", "ipl_q5", "admin", [-6.4, 5.4, 0], "admin"],
  ["thanh_iplq5", "Thanh", "Kỹ thuật", "ipl_q5", "techIPL", [-7.4, -10.6, 0], "office"],
  ["phuong_iplq5", "Phương", "Kỹ thuật", "ipl_q5", "techIPL", [-4.0, -10.6, 0], "office"],
  ["tam_iplq5", "Tâm", "Kỹ thuật", "ipl_q5", "techIPL", [-0.6, -10.6, 0], "office"],
  ["hiep", "Anh Hiệp", "GĐ IPL TĐ", "ipl_td", "director", [35.8, -9.6, 0], "exec"],
  ["huong_ipltd", "Hương", "Lead IPL TĐ", "ipl_td", "lead", [30.4, -10.6, 0], "lead"],
  ["thanh_ipltd", "Thanh", "Sale", "ipl_td", "sale", [17.4, 5.4, 0], "office"],
  ["huong_ipltd_ad", "Hương", "Admin", "ipl_td", "admin", [21.6, 5.4, 0], "admin"],
  ["hoang_ipltd", "Hoàng", "Kỹ thuật", "ipl_td", "techIPL", [16.8, -10.6, 0], "office"],
  ["phuc_ipltd", "Phúc", "Kỹ thuật", "ipl_td", "techIPL", [20.2, -10.6, 0], "office"],
  ["thanhk_ipltd", "Thành", "Kỹ thuật", "ipl_td", "techIPL", [23.6, -10.6, 0], "office"],

  // ===== TẦNG 4 — KT-HCNS (thuộc IPL) =====
  ["huong_kt", "Hương", "Kế toán trưởng", "kthcns", "accountant", [-21.6, -9.6, 0], "exec"],
  ["duyen_kt", "Duyên", "Kế toán", "kthcns", "accountant", [-31.0, -10.6, 0], "office"],
  ["quynh_kt", "Quỳnh", "Kế toán", "kthcns", "accountant", [-27.4, -10.6, 0], "office"],
  ["nhu_kt", "Như", "Admin", "kthcns", "admin", [-30.0, 5.4, 0], "admin"]
];

// Ngoại hình đã có từ trước của các lãnh đạo (giữ nguyên, chỉ đổi áo theo khối)
const EXISTING_LOOKS = {
  tu: { gender: "male", hairStyle: "shortNeat", hairColor: "#1f1a17", pantsColor: "#1f2937", glasses: true, outfit: { style: "suit", color: "#1e293b", tie: "#dc2626" } },
  ly: { gender: "male", hairStyle: "spiky", hairColor: "#2b1d17", pantsColor: "#334155", glasses: false },
  vinh: { gender: "male", hairStyle: "curly", hairColor: "#3b2416", pantsColor: "#1f2937", glasses: false },
  minh: { gender: "male", hairStyle: "shortNeat", hairColor: "#111827", pantsColor: "#d5be9a", glasses: true },
  tan: { gender: "male", hairStyle: "spiky", hairColor: "#1d1f26", pantsColor: "#1f2937", glasses: false },
  dat: { gender: "male", hairStyle: "curly", hairColor: "#2b1d17", pantsColor: "#d5be9a", glasses: false },
  khuong: { gender: "male", hairStyle: "shortNeat", hairColor: "#3e2616", pantsColor: "#1f2937", glasses: true },
  hoa: { gender: "male", hairStyle: "spiky", hairColor: "#111827", pantsColor: "#d5be9a", glasses: false }
};

function buildStaff() {
  return STAFF_ROWS.map(([id, name, role, dept, kitId, seat, desk, opt = {}]) => {
    const room = ROOM_BY_ID[dept];
    const brandKey = room.brand;
    const brand = BRANDS[brandKey];
    const kit = ROLE_KIT[kitId];
    const look = { ...autoLook(id), headset: false, eyelashes: false, ...(EXISTING_LOOKS[id] || {}) };
    if (!look.outfit) look.outfit = { style: "brand", brand: brandKey === "exec" ? "ipl" : brandKey };
    const [sx, sz, rot] = seat;
    const fwdX = Math.sin(rot);
    const fwdZ = Math.cos(rot);
    return {
      id,
      name,
      role,
      dept,
      deptName: room.name,
      deptShort: room.short,
      brand: brandKey,
      floor: room.floor,
      team: brandKey,
      teamLabel: `${room.name} • ${role}`,
      accent: brand.color,
      badgeColor: brand.dark,
      avatarBg: `linear-gradient(135deg, ${brand.color} 0%, ${brand.dark} 100%)`,
      status: "online",
      statusMessage: kit.bubbles[0].replace(/^\S+\s/, ""),
      bio: `${role} — ${room.name}. Thành viên tòa nhà IPL, có thể đi thang máy qua các tầng và tương tác với mọi phòng ban.`,
      skills: kit.skills,
      metrics: [
        { label: "Phòng", value: room.short },
        { label: "Tầng", value: String(room.floor) }
      ],
      appearance: look,
      seat: { x: sx, z: sz, rotY: rot },
      desk,
      standupPos: { x: sx + fwdX * 3.2, z: sz + fwdZ * 3.2, rotY: rot },
      tasks: [],
      liveBubbles: kit.bubbles,
      standupReply: "👍 Em nắm rồi ạ!",
      existing: Boolean(opt.existing)
    };
  });
}

export const STAFF = buildStaff();

// MKT (8 người cũ) + toàn bộ nhân sự mới = danh sách thành viên duy nhất
export const ALL_MEMBERS = [
  ...DEFAULT_MEMBERS.map((m) => ({
    ...m,
    dept: "mkt",
    deptName: "Phòng MKT",
    deptShort: "MKT",
    brand: "ipl",
    floor: 4,
    appearance: { ...m.appearance, outfit: m.appearance.outfit || { style: "brand", brand: "ipl" } }
  })),
  ...STAFF
];

// Nhóm lọc trên thanh trên cùng
export const DEPT_GROUPS = [
  { id: "all", label: "Tất cả", color: "#64748b", match: () => true },
  { id: "mkt", label: "MKT", color: "#f59e0b", match: (m) => m.dept === "mkt" },
  { id: "icare", label: "iCare", color: BRANDS.icare.color, match: (m) => m.brand === "icare" },
  { id: "ipl", label: "IPL", color: BRANDS.ipl.color, match: (m) => m.dept === "ipl_tb" || m.dept === "ipl_q5" || m.dept === "ipl_td" || m.dept === "kthcns" },
  { id: "isolution", label: "iSolution", color: BRANDS.isolution.color, match: (m) => m.brand === "isolution" },
  { id: "irecovery", label: "iRecovery", color: BRANDS.irecovery.color, match: (m) => m.brand === "irecovery" },
  { id: "lead", label: "Lãnh đạo", color: "#1e293b", match: (m) => /Lead|GĐ|Giám đốc|Leader|trưởng/i.test(m.role) }
];

// ---------------------------------------------------------------------
// Vị trí hoạt động có giữ chỗ (life-sim dùng) — x, z, hướng, tầng, ngồi?
// ---------------------------------------------------------------------
const s = (x, z, rotY, floor, sit = false) => ({ x, z, rotY, floor, sit });
export const SPORTS = {
  pitch: { x1: -33, x2: -9, z1: -11.5, z2: 8.5 },
  pickle: { x1: -6.5, x2: 4.5, z1: -11.5, z2: -0.5, netZ: -6 },
  badminton: { x1: 6.5, x2: 17.5, z1: -11.5, z2: -0.5, netZ: -6 },
  chess: [{ x: 0, z: 6.6 }, { x: 6, z: 6.6 }, { x: 12, z: 6.6 }],
  gym: { x1: 20, x2: 33.5 }
};
export const MEET_BIG = { screenZ: -12.4, rowsZ: [-6.2, -3.2, -0.2, 2.8, 5.8], leftX: [36.4, 38.4, 40.4, 42.4, 44.4], rightX: [47.6, 49.6, 51.6, 53.6, 55.6] };
export const MEET_SMALL = { x: 49, z: -1.5, w: 10.4, d: 3.2 };

export const SPOT_LISTS = (() => {
  const L = {};
  L.football = [s(-28, -5, PI / 2, 5), s(-28, 3, PI / 2, 5), s(-24.5, -1, PI / 2, 5), s(-14, -5, -PI / 2, 5), s(-14, 3, -PI / 2, 5), s(-17.5, -1, -PI / 2, 5)];
  L.pickle = [s(-3, -9.6, 0, 5), s(1, -9.6, 0, 5), s(-3, -2.4, PI, 5), s(1, -2.4, PI, 5)];
  L.badminton = [s(10, -9.6, 0, 5), s(14, -9.6, 0, 5), s(10, -2.4, PI, 5), s(14, -2.4, PI, 5)];
  L.chess = [];
  SPORTS.chess.forEach((t) => { L.chess.push(s(t.x - 1.05, t.z, PI / 2, 5, true), s(t.x + 1.05, t.z, -PI / 2, 5, true)); });
  L.gymRun = [s(21.5, -9.6, 0, 5), s(24, -9.6, 0, 5), s(26.5, -9.6, 0, 5)];
  L.gymLift = [s(30.5, -5.2, -PI / 2, 5), s(30.5, -1.2, -PI / 2, 5), s(23.5, 3.4, 0, 5), s(27.5, 3.4, 0, 5)];
  L.meetBig = [];
  MEET_BIG.rowsZ.forEach((z) => [...MEET_BIG.leftX, ...MEET_BIG.rightX].forEach((x) => L.meetBig.push(s(x, z, PI, 4, true))));
  L.meetSmall = [];
  for (let i = 0; i < 6; i++) {
    const x = MEET_SMALL.x - 4.2 + i * 1.68;
    L.meetSmall.push(s(x, MEET_SMALL.z - MEET_SMALL.d / 2 - 0.75, 0, 3, true), s(x, MEET_SMALL.z + MEET_SMALL.d / 2 + 0.75, PI, 3, true));
  }
  L.meetSmall.push(s(MEET_SMALL.x - MEET_SMALL.w / 2 - 0.8, MEET_SMALL.z, PI / 2, 3, true), s(MEET_SMALL.x + MEET_SMALL.w / 2 + 0.8, MEET_SMALL.z, -PI / 2, 3, true));
  L.rooftop = [s(-20, 9.6, PI, 6), s(-8, 9.6, PI, 6), s(6, 9.6, PI, 6), s(20, 9.6, PI, 6), s(36, 9.6, PI, 6), s(48, 9.6, PI, 6)];
  L.rooftopBench = [s(-26, -2.2, 0, 6, true), s(-24.6, -2.2, 0, 6, true), s(28, -2.2, 0, 6, true), s(29.4, -2.2, 0, 6, true)];
  L.tgdGlass = [s(2, 7.4, PI, 2), s(5, 7.4, PI, 2), s(8, 7.4, PI, 2)];
  L.lobbyWait = [];
  [-26, -22.6, -6, -2.6, 12, 15.4].forEach((x) => L.lobbyWait.push(s(x, 9.4, PI, 1, true)));
  L.parking = [s(30.5, 9.6, PI, 1), s(34, 9.6, PI, 1), s(40, 9.6, PI, 1)];
  L.cleanroom = [s(1.6, -6.0, PI, 2), s(-1.4, -6.0, PI, 2)];
  L.netrack = [s(37.5, 3.0, PI / 2, 2), s(37.5, 6.5, PI / 2, 2)];
  return L;
})();

// Góc nước + cà phê ở hành lang mỗi tầng (gần thang máy Tây)
export const WATER_SPOT = { x: -31.2, z: 15.6 };
export const COFFEE_SPOT = { x: -28.6, z: 15.6 };

// ---------------------------------------------------------------------
// POI: gán tầng cho POI cũ + POI mới của các tầng
// ---------------------------------------------------------------------
POIS_3D.forEach((p) => {
  if (p.floor) return;
  p.floor = p.pantry ? 2 : p.party ? 5 : 4;
});
const NEW_POIS = [
  { id: "icare_lobby", icon: "🛎️", label: "Sảnh iCare", x: -16, z: 6.4, radius: 3.0, pinY: 3.0, floor: 1, title: "Sảnh tiếp khách iCare Center", subtitle: "Khách chờ lấy máy — 3 chi nhánh TB • Q5 • TĐ" },
  { id: "parking", icon: "🛵", label: "Khu giữ xe", x: 36, z: 10.6, radius: 3.0, pinY: 3.0, floor: 1, title: "Khu giữ xe", subtitle: "Xe máy nhân viên & xe đi giao máy" },
  { id: "tgd_glass", icon: "🪟", label: "Sàn kính TGĐ", x: 5, z: 8.6, radius: 3.0, pinY: 3.2, floor: 2, title: "Sàn kính nhìn xuống sảnh iCare", subtitle: "Phòng TGĐ nhìn xuống 3 phòng iCare tầng 1" },
  { id: "cleanroom", icon: "🧪", label: "Phòng sạch", x: 0.2, z: -8.6, radius: 3.2, pinY: 4.2, floor: 2, title: "Clean Room iRecovery", subtitle: "Mở ổ cứng hỏng cơ trong môi trường sạch" },
  { id: "netrack", icon: "🌐", label: "Tủ mạng iSolution", x: 38.6, z: 4.8, radius: 2.8, pinY: 4.2, floor: 2, title: "Tủ mạng & demo giải pháp", subtitle: "Switch • Router • Camera • Wifi" },
  { id: "meet_small", icon: "🗣️", label: "Họp nhỏ", x: 49, z: -1.5, radius: 4.2, pinY: 3.2, floor: 3, title: "Phòng họp nhỏ", subtitle: "Bàn 14 chỗ + TV trình chiếu" },
  { id: "meet_big", icon: "🎥", label: "Họp trực tuyến", x: 46, z: -9.6, radius: 4.0, pinY: 5.6, floor: 4, title: "Phòng họp lớn 50 chỗ", subtitle: "Màn LED • Camera hội nghị • Loa • Micro" },
  { id: "football", icon: "⚽", label: "Sân bóng", x: -21, z: -1, radius: 5.5, pinY: 3.4, floor: 5, title: "Sân bóng mini", subtitle: "5 người / đội" },
  { id: "pickle", icon: "🏓", label: "Pickleball", x: -1, z: -6, radius: 3.6, pinY: 3.0, floor: 5, title: "Sân Pickleball", subtitle: "Đánh đôi" },
  { id: "badminton", icon: "🏸", label: "Cầu lông", x: 12, z: -6, radius: 3.6, pinY: 3.4, floor: 5, title: "Sân cầu lông", subtitle: "Đánh đôi" },
  { id: "chess", icon: "♟️", label: "Đánh cờ", x: 6, z: 6.6, radius: 4.0, pinY: 2.6, floor: 5, title: "Góc cờ tướng / cờ vua", subtitle: "3 bàn cờ" },
  { id: "gym", icon: "🏋️", label: "Gym", x: 27, z: -3, radius: 4.5, pinY: 3.6, floor: 5, title: "Góc Gym", subtitle: "Máy chạy bộ • Tạ • Ghế đẩy" },
  { id: "rooftop", icon: "🌤️", label: "Ngắm cảnh", x: 6, z: 9.6, radius: 4.0, pinY: 3.0, floor: 6, title: "Sân thượng IPL", subtitle: "Hóng gió, ngắm thành phố" }
];
POIS_3D.push(...NEW_POIS);
for (let f = 1; f <= 6; f++) {
  POIS_3D.push({ id: `water_f${f}`, icon: "🚰", label: "Góc nước", x: (WATER_SPOT.x + COFFEE_SPOT.x) / 2, z: 15.2, radius: 2.4, pinY: 3.0, floor: f, title: `Góc nước & cà phê — Tầng ${f}`, subtitle: "Cây nước + máy pha cà phê hành lang" });
}

// Vật cản cũ (phòng MKT, Chợ Tech, Pantry, Party) → gán tầng
export const LEGACY_OBSTACLES = { 2: [], 4: [], 5: [] };
OBSTACLES.forEach((b) => {
  if (b.minX >= 33.6) {
    LEGACY_OBSTACLES[5].push(b);
    if (b.maxX <= 34.6) LEGACY_OBSTACLES[4].push(b); // tường ngăn Chợ Tech ↔ phòng họp lớn (cùng vị trí cửa)
  } else if (b.maxX <= -18.3) LEGACY_OBSTACLES[2].push(b);
  else LEGACY_OBSTACLES[4].push(b);
});
