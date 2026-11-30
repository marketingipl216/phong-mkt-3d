export const STORAGE_KEY = "ipl_mkt_3d_office_v2";
export const CLOUD_URL_KEY = "ipl_mkt_cloud_db_url_v1";

export const STATUSES = [
  { id: "online", label: "Đang làm việc", color: "#22c55e" },
  { id: "focus", label: "Tập trung sâu", color: "#f59e0b" },
  { id: "meeting", label: "Họp / Quay dựng", color: "#3b82f6" },
  { id: "urgent", label: "Xử lý gấp", color: "#ef4444" },
  { id: "break", label: "Nghỉ giải lao", color: "#a855f7" }
];

// Tri-Room 3D bounds:
// - Phòng Pantry (bếp + quầy trà sữa): X in [-34.0, -18.0], Z in [-13.0, +13.0]
// - Phòng MKT IPL: X in [-18.0, +18.0], Z in [-13.0, +13.0]
// - Phòng Chợ Tech Studio (Livestream): X in [+18.0, +34.0], Z in [-13.0, +13.0]
// - Party Room (tiệc tùng): X in [+34.0, +58.0], Z in [-13.0, +13.0]
export const ROOM_BOUNDS = {
  minX: -33.2,
  maxX: 57.4,
  minZ: -11.6,
  maxZ: 11.8
};

// Bố cục phòng Pantry (dùng chung cho dựng 3D + vị trí hành động life-sim)
export const PANTRY = {
  minX: -34,
  maxX: -18,
  centerX: -26,
  door: { z1: 5.2, z2: 9.2 }, // cửa trổ trên tường trái phòng MKT, ngay cạnh kệ thành tích
  fridge: { x: -32.45, z: -11.85 },
  counter: { x1: -31.45, x2: -21.75, z: -11.95, depth: 1.3 },
  sink: { x: -29.4 },
  hob: { x: -27.2 },
  microwave: { x: -25.1 },
  coffee: { x: -22.9 },
  water: { x: -20.1, z: -11.95 },
  table: { x: -26.5, z: -4.0, w: 4.4, d: 2.0 },
  bar: { x: -31.7, z1: 0.6, z2: 6.8, depth: 1.2 },
  sofa: { x: -19.15, z: -4.0, len: 3.4 },
  sofaTable: { x: -21.6, z: -4.0 }
};

// Bố cục Party Room (bên phải Chợ Tech Studio)
export const PARTY = {
  minX: 34,
  maxX: 58,
  centerX: 46,
  door: { z1: 3.2, z2: 7.2 }, // cửa trên tường ngăn với Chợ Tech
  table: { x: 45, z: 2.2, w: 8, d: 2.4 },
  kitchen: { x1: 35.0, x2: 40.8, z: -11.95, depth: 1.3, grillX: 39.4, prepX: 36.6 },
  beerFridge: { x: 42.5, z: -11.85 },
  bar: { x1: 44.5, x2: 51.5, z: -9.6, depth: 1.0 },
  pool: { x: 53.6, z: 4.0, w: 2.4, l: 4.6 },
  stage: { x1: 53.6, x2: 57.6, z1: -11.6, z2: -4.4 },
  smoke: { x1: 51.5, x2: 57.6, z1: 8.6, z2: 12.8, gapX: 55.4 }
};
// Khu vực nhân vật khách (lãnh đạo) được phép đi lại — không bước sang phòng MKT / Chợ Tech
export const PARTY_BOUNDS = { minX: 35.0, maxX: 57.4, minZ: -11.6, maxZ: 12.4 };

// Nhân vật khách: Ban lãnh đạo & các Lead chi nhánh — hoạt động độc lập trong Party Room
export const PARTY_GUESTS = [
  { id: "tu", name: "Anh Tú", role: "Giám đốc", accent: "#facc15", badgeColor: "#b45309",
    appearance: { gender: "male", hairStyle: "shortNeat", hairColor: "#1f1a17", pantsColor: "#1f2937", glasses: true, headset: false, eyelashes: false, outfit: { style: "suit", color: "#1e293b", tie: "#dc2626" } } },
  { id: "ly", name: "Anh Lỳ", role: "GĐ IPL Q5", accent: "#facc15", badgeColor: "#b45309",
    appearance: { gender: "male", hairStyle: "spiky", hairColor: "#2b1d17", pantsColor: "#334155", glasses: false, headset: false, eyelashes: false, outfit: { style: "suit", color: "#374151", tie: "#f59e0b" } } },
  { id: "vinh", name: "Vinh", role: "Lead iCare Q5", accent: "#0ea5e9", badgeColor: "#0369a1",
    appearance: { gender: "male", hairStyle: "curly", hairColor: "#3b2416", pantsColor: "#1f2937", glasses: false, headset: false, eyelashes: false, outfit: { style: "icare", color: "#ffffff", tie: "#dc2626" } } },
  { id: "minh", name: "Minh", role: "Lead iCare TB", accent: "#14b8a6", badgeColor: "#0f766e",
    appearance: { gender: "male", hairStyle: "shortNeat", hairColor: "#111827", pantsColor: "#d5be9a", glasses: true, headset: false, eyelashes: false, outfit: { style: "icare", color: "#ffffff", tie: "#dc2626" } } },
  { id: "tan", name: "Tân", role: "Lead IPL TB", accent: "#6366f1", badgeColor: "#4338ca",
    appearance: { gender: "male", hairStyle: "spiky", hairColor: "#1d1f26", pantsColor: "#1f2937", glasses: false, headset: false, eyelashes: false, outfit: { style: "shirt", color: "#6366f1" } } },
  { id: "dat", name: "Đạt", role: "Lead IPL Q5", accent: "#f97316", badgeColor: "#c2410c",
    appearance: { gender: "male", hairStyle: "curly", hairColor: "#2b1d17", pantsColor: "#d5be9a", glasses: false, headset: false, eyelashes: false, outfit: { style: "shirt", color: "#f97316" } } },
  { id: "khuong", name: "Khương", role: "Lead iRecovery", accent: "#84cc16", badgeColor: "#4d7c0f",
    appearance: { gender: "male", hairStyle: "shortNeat", hairColor: "#3e2616", pantsColor: "#1f2937", glasses: true, headset: false, eyelashes: false, outfit: { style: "icare", color: "#ffffff", tie: "#dc2626" } } },
  { id: "hoa", name: "Hòa", role: "Lead iMobile TB", accent: "#e11d48", badgeColor: "#9f1239",
    appearance: { gender: "male", hairStyle: "spiky", hairColor: "#111827", pantsColor: "#d5be9a", glasses: false, headset: false, eyelashes: false, outfit: { style: "icare", color: "#ffffff", tie: "#dc2626" } } }
];

export const DEFAULT_MEMBERS = [
  {
    id: "tri",
    name: "Trí",
    role: "Leader",
    team: "leader",
    teamLabel: "MKT Leader • Điều phối tổng",
    accent: "#f59e0b",
    badgeColor: "#f59e0b",
    avatarBg: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
    status: "online",
    statusMessage: "Đang theo dõi tiến độ toàn phòng",
    bio: "Điều phối chiến lược Marketing tổng thể của IPL, theo sát KPI 3 nhóm SEO, Media và CSKH, duyệt kế hoạch chiến dịch và hỗ trợ team.",
    skills: ["Strategy", "KPI & OKR", "Campaign Lead", "Team Coaching"],
    metrics: [
      { label: "KPI tháng", value: "92%" },
      { label: "Chiến dịch", value: "4" }
    ],
    appearance: {
      gender: "male",
      hairStyle: "shortNeat",
      hairColor: "#7a4424",
      pantsColor: "#d5be9a",
      glasses: false,
      headset: false,
      eyelashes: false
    },
    seat: { x: 0.0, z: 8.1, rotY: Math.PI }, // Facing INWARD (-Z) with huge open space all around!
    standupPos: { x: 0.0, z: 2.2, rotY: Math.PI },
    tasks: [
      { id: "t1", title: "Review báo cáo traffic SEO tuần với Dương", done: true },
      { id: "t2", title: "Duyệt kịch bản video branding IPL tháng mới", done: false },
      { id: "t3", title: "Sync SLA phản hồi khách hàng cùng Việt & Hoàng", done: false }
    ],
    liveBubbles: [
      "📊 Đang xem biểu đồ tăng trưởng...",
      "👀 Quan sát tiến độ 3 team",
      "🚀 Chốt plan chiến dịch mới!",
      "☕ Nhắc team uống nước nhé!"
    ],
    standupReply: "📢 Team ơi, lại giữa phòng sync nhanh 5 phút nhé!"
  },
  {
    id: "duong",
    name: "Dương",
    role: "Tech SEO",
    team: "seo",
    teamLabel: "SEO Team • Technical SEO",
    accent: "#2563eb",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
    status: "focus",
    statusMessage: "Tối ưu Core Web Vitals & Schema",
    bio: "Phụ trách hạ tầng Technical SEO cho hệ thống website IPL: tối ưu tốc độ tải trang, crawl budget, schema markup và audit kỹ thuật.",
    skills: ["Technical SEO", "Core Web Vitals", "GA4 & GSC", "Schema"],
    metrics: [
      { label: "Health Score", value: "96/100" },
      { label: "Top 3 KW", value: "+18" }
    ],
    appearance: {
      gender: "male",
      hairStyle: "curly",
      hairColor: "#6e3b1e",
      pantsColor: "#d5be9a",
      glasses: true,
      headset: false,
      eyelashes: false
    },
    seat: { x: -9.0, z: -10.0, rotY: 0 },
    standupPos: { x: -3.2, z: -2.2, rotY: 0.45 },
    tasks: [
      { id: "d1", title: "Audit lỗi index trên Google Search Console", done: true },
      { id: "d2", title: "Triển khai Schema FAQ cho cụm bài dịch vụ", done: true },
      { id: "d3", title: "Tối ưu tốc độ mobile landing page < 2.2s", done: false }
    ],
    liveBubbles: [
      "⚡ Check Core Web Vitals...",
      "🔍 Crawl site tìm broken link",
      "📈 Organic traffic đang tăng đẹp!",
      "💻 Cấu hình Schema JSON-LD"
    ],
    standupReply: "⚡ SEO tech ổn áp anh Trí, traffic tăng +14%!"
  },
  {
    id: "thao",
    name: "Thảo",
    role: "Content",
    team: "seo",
    teamLabel: "SEO Team • Content Writer",
    accent: "#2563eb",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)",
    status: "online",
    statusMessage: "Viết bài pillar SEO chuyên sâu",
    bio: "Xây dựng nội dung chuẩn SEO, bài viết chuyên môn, tối ưu tỉ lệ chuyển đổi trên blog và landing page theo bộ từ khóa chiến lược.",
    skills: ["SEO Content", "Copywriting", "Topic Cluster", "On-page"],
    metrics: [
      { label: "Bài viết", value: "12/15" },
      { label: "Điểm SEO", value: "94%" }
    ],
    appearance: {
      gender: "female",
      hairStyle: "wavyLong",
      hairColor: "#8b4f26",
      pantsColor: "#d5be9a",
      glasses: false,
      headset: false,
      eyelashes: true
    },
    seat: { x: 0.6, z: -9.6, rotY: 0 },
    standupPos: { x: -1.0, z: -2.5, rotY: 0.12 },
    tasks: [
      { id: "th1", title: "Hoàn thiện bài Pillar 2.500 từ cụm dịch vụ chính", done: true },
      { id: "th2", title: "Tối ưu lại 3 bài blog cũ lên Top 5", done: false },
      { id: "th3", title: "Lên dàn ý loạt bài hỏi đáp khách hàng", done: false }
    ],
    liveBubbles: [
      "✍️ Gõ bài pillar siêu tập trung...",
      "📝 Check mật độ từ khóa",
      "💡 Vừa nghĩ ra tiêu đề cực cuốn!",
      "📚 Nghiên cứu insight khách hàng"
    ],
    standupReply: "✍️ Em vừa xong bài pillar, chiều lên 2 bài blog ạ!"
  },
  {
    id: "mai",
    name: "Mai",
    role: "Content",
    team: "seo",
    teamLabel: "SEO Team • Content Writer",
    accent: "#2563eb",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
    status: "online",
    statusMessage: "Biên tập nội dung & internal link",
    bio: "Phụ trách sản xuất content SEO, biên tập bài PR/case study khách hàng thực tế, quản lý lịch xuất bản và liên kết nội bộ.",
    skills: ["Content SEO", "Storytelling", "PR Article", "Editing"],
    metrics: [
      { label: "Bài viết", value: "11/14" },
      { label: "CTR TB", value: "5.8%" }
    ],
    appearance: {
      gender: "female",
      hairStyle: "bun",
      hairColor: "#5c3317",
      pantsColor: "#d5be9a",
      glasses: true,
      headset: false,
      eyelashes: true
    },
    seat: { x: 4.2, z: -9.6, rotY: 0 },
    standupPos: { x: 1.2, z: -2.5, rotY: -0.15 },
    tasks: [
      { id: "m1", title: "Viết 2 bài case study khách hàng IPL", done: true },
      { id: "m2", title: "Rà soát internal link cụm nội dung tháng 11", done: false },
      { id: "m3", title: "Phối hợp Nữ lấy ảnh minh họa bài mới", done: false }
    ],
    liveBubbles: [
      "📝 Đang biên tập bài case study...",
      "🔗 Gắn internal link chuẩn chỉnh",
      "✨ Hoàn thiện meta description",
      "📤 Chuẩn bị publish lên web!"
    ],
    standupReply: "📝 Em đang chốt 2 bài case study, gửi anh duyệt nhé!"
  },
  {
    id: "nu",
    name: "Nữ",
    role: "Design",
    team: "media",
    teamLabel: "Media Team • Graphic Designer",
    accent: "#7c3aed",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #9333ea 0%, #7c3aed 100%)",
    status: "focus",
    statusMessage: "Thiết kế bộ ấn phẩm & POSM IPL",
    bio: "Thiết kế toàn bộ hình ảnh truyền thông, Key Visual chiến dịch, POSM (standee, brochure, backdrop) và nhận diện thương hiệu IPL.",
    skills: ["Brand Design", "POSM", "Social Visual", "Photoshop / AI"],
    metrics: [
      { label: "Ấn phẩm tuần", value: "16" },
      { label: "Đúng hạn", value: "100%" }
    ],
    appearance: {
      gender: "female",
      hairStyle: "bob",
      hairColor: "#1b1d24",
      pantsColor: "#d5be9a",
      glasses: false,
      headset: false,
      eyelashes: true
    },
    seat: { x: -12.2, z: 1.0, rotY: 0 },
    standupPos: { x: -3.8, z: 0.0, rotY: 1.05 },
    tasks: [
      { id: "n1", title: "Thiết kế Key Visual 'Together We Grow'", done: true },
      { id: "n2", title: "Xuất file in Standee & POSM sự kiện IPL", done: false },
      { id: "n3", title: "Làm bộ thumbnail YouTube/TikTok cho Chinh", done: false }
    ],
    liveBubbles: [
      "🎨 Đang vẽ bảng vẽ Wacom...",
      "🖌️ Căn chỉnh layout banner IPL",
      "📐 Xuất file in POSM sắc nét!",
      "✨ Phối màu đỏ - xanh navy chuẩn!"
    ],
    standupReply: "🎨 Em sắp xuất xong bộ Key Visual & Standee rồi ạ!"
  },
  {
    id: "chinh",
    name: "Chinh",
    role: "Social & Video",
    team: "media",
    teamLabel: "Media Team • Social & Video Editor",
    accent: "#7c3aed",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #ec4899 0%, #7c3aed 100%)",
    status: "meeting",
    statusMessage: "Dựng clip Reels / TikTok IPL",
    bio: "Quản trị kênh Social (Facebook, TikTok, YouTube), lên kịch bản bắt trend, quay dựng video dịch vụ và tối ưu tương tác cộng đồng.",
    skills: ["Video Editing", "TikTok / Reels", "Social Media", "Quay dựng"],
    metrics: [
      { label: "Video tuần", value: "6 clip" },
      { label: "Tương tác", value: "+32%" }
    ],
    appearance: {
      gender: "female",
      hairStyle: "ponytail",
      hairColor: "#2b1d17",
      pantsColor: "#d5be9a",
      glasses: true,
      headset: false,
      eyelashes: true
    },
    seat: { x: -8.8, z: 1.0, rotY: 0 },
    standupPos: { x: -3.0, z: 1.8, rotY: 1.3 },
    tasks: [
      { id: "c1", title: "Dựng & chèn phụ đề clip TikTok hậu trường IPL", done: true },
      { id: "c2", title: "Lên lịch đăng bài Fanpage cả tuần", done: false },
      { id: "c3", title: "Setup máy quay tripod cho buổi quay chiều", done: false }
    ],
    liveBubbles: [
      "🎬 Đang render video 4K...",
      "🎧 Chỉnh nhạc nền bắt trend",
      "📱 Check tương tác TikTok",
      "🎥 Setup đèn + camera studio"
    ],
    standupReply: "🎬 Media sẵn sàng! Clip mới render 85% rồi anh ơi!"
  },
  {
    id: "viet",
    name: "Việt",
    role: "CSKH Tech",
    team: "cskh",
    teamLabel: "CSKH Team • Hỗ trợ Kỹ thuật",
    accent: "#16a34a",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #16a34a 0%, #0d9488 100%)",
    status: "online",
    statusMessage: "Xử lý ticket kỹ thuật khách hàng",
    bio: "Chuyên viên CSKH thiên về kỹ thuật: tiếp nhận xử lý cấu hình, kiểm tra lỗi sản phẩm/dịch vụ và hướng dẫn kỹ thuật chi tiết.",
    skills: ["Tech Support", "Troubleshooting", "Ticket SLA", "Hướng dẫn KT"],
    metrics: [
      { label: "Ticket đóng", value: "24" },
      { label: "Phản hồi TB", value: "4 phút" }
    ],
    appearance: {
      gender: "male",
      hairStyle: "spiky",
      hairColor: "#1d1f26",
      pantsColor: "#d5be9a",
      glasses: false,
      headset: true,
      eyelashes: false
    },
    seat: { x: 8.8, z: 0.6, rotY: 0 },
    standupPos: { x: 3.4, z: -0.2, rotY: -1.0 },
    tasks: [
      { id: "v1", title: "Xử lý 5 ticket kỹ thuật ưu tiên buổi sáng", done: true },
      { id: "v2", title: "Cập nhật tài liệu FAQ lỗi thường gặp lên Wiki", done: false },
      { id: "v3", title: "Phối hợp Hoàng theo dõi khách hàng VIP", done: false }
    ],
    liveBubbles: [
      "🔧 Đang remote hỗ trợ kỹ thuật...",
      "🎧 Check ticket ưu tiên",
      "✅ Đã fix xong lỗi cho khách!",
      "📋 Cập nhật log kỹ thuật"
    ],
    standupReply: "🔧 CSKH Tech xử lý sạch ticket sáng, SLA 98% ạ!"
  },
  {
    id: "hoang",
    name: "Hoàng",
    role: "CSKH",
    team: "cskh",
    teamLabel: "CSKH Team • Chăm sóc Khách hàng",
    accent: "#16a34a",
    badgeColor: "#da2633",
    avatarBg: "linear-gradient(135deg, #10b981 0%, #16a34a 100%)",
    status: "online",
    statusMessage: "Tư vấn & chăm sóc khách sau bán",
    bio: "Chuyên viên CSKH tận tâm: tư vấn dịch vụ qua hotline/chat, chăm sóc khách hàng sau sử dụng và giữ điểm hài lòng CSAT 5★.",
    skills: ["Customer Care", "Hotline & Chat", "CSAT 5★", "Tư vấn DV"],
    metrics: [
      { label: "Hài lòng", value: "4.9 ★" },
      { label: "Khách hỗ trợ", value: "38" }
    ],
    appearance: {
      gender: "male",
      hairStyle: "shortNeat",
      hairColor: "#3e2616",
      pantsColor: "#d5be9a",
      glasses: false,
      headset: true,
      eyelashes: false
    },
    seat: { x: 12.2, z: 0.6, rotY: 0 },
    standupPos: { x: 3.2, z: 1.7, rotY: -1.3 },
    tasks: [
      { id: "h1", title: "Gọi hỏi thăm khách sử dụng dịch vụ tuần trước", done: true },
      { id: "h2", title: "Trực tin nhắn Fanpage & Zalo OA buổi chiều", done: false },
      { id: "h3", title: "Tổng hợp feedback khách gửi team Content", done: false }
    ],
    liveBubbles: [
      "💬 Tư vấn khách cực nhiệt tình!",
      "⭐ Khách vừa đánh giá 5 sao!",
      "📞 Gọi chăm sóc khách sau bán",
      "😊 Luôn sẵn sàng lắng nghe!"
    ],
    standupReply: "💬 Hôm nay khách khen nhiều lắm anh, CSAT 4.9★!"
  }
];

// Interactive 3D POIs with world coordinates for proximity [E] & direct click
export const POIS_3D = [
  {
    id: "robot",
    icon: "🤖",
    label: "IPL Bot",
    x: 15.0,
    z: -9.5,
    radius: 3.2,
    title: "IPL MKT Assistant Bot",
    subtitle: "Trợ lý ảo thông minh của phòng MKT IPL"
  },
  {
    id: "wiki",
    icon: "📋",
    label: "WIKI TEAM",
    x: 9.2,
    z: -11.6,
    radius: 3.2,
    title: "WIKI TEAM — Văn hóa & Quy chuẩn",
    subtitle: "Be Professional • Be Creative • Be Together"
  },
  {
    id: "standee",
    icon: "📈",
    label: "KPI Team",
    x: -6.8,
    z: 8.6,
    radius: 3.0,
    title: "Together We Grow — Dashboard KPI",
    subtitle: "Theo dõi tiến độ thực tế đồng bộ của 8 thành viên"
  },
  {
    id: "trophies",
    icon: "🏆",
    label: "Thành tích",
    x: -16.4,
    z: 11.3,
    radius: 2.6,
    title: "Kệ Thành Tích & Brand IPL",
    subtitle: "Rise Up — Grow Stronger • Bộ nhận diện & dấu ấn team MKT"
  },
  {
    id: "studio",
    icon: "🎥",
    label: "Studio",
    x: -6.2,
    z: 3.6,
    radius: 2.8,
    title: "Góc Studio Quay Dựng Media",
    subtitle: "Hàng đợi sản xuất hình ảnh & video của Nữ và Chinh"
  },
  {
    id: "chotech",
    icon: "🎙️",
    label: "Chợ Tech Live",
    x: 26.2,
    z: -4.2,
    radius: 4.5,
    title: "Chợ Tech Studio — Phòng Livestream",
    subtitle: "Thiết bị IT & Giải pháp doanh nghiệp • Điều khiển ON AIR 3D"
  },
  {
    id: "coffee",
    icon: "☕",
    label: "Quầy Cà Phê",
    x: -14.8,
    z: -10.8,
    radius: 3.4,
    title: "Quầy Pha Cà Phê IPL",
    subtitle: "Lấy ly cà phê 3D cầm tay hoặc pha mời đồng đội"
  },

  // ===== PHÒNG PANTRY =====
  { id: "milktea", icon: "🧋", label: "Quầy Trà Sữa", x: -30.3, z: 3.7, radius: 2.6, pinY: 4.6, pantry: true,
    title: "Quầy Trà Sữa IPL", subtitle: "Tự pha trà sữa, rủ đồng nghiệp đi uống" },
  { id: "fridge", icon: "🧊", label: "Tủ lạnh", x: -32.3, z: -10.3, radius: 1.8, pinY: 4.0, pantry: true,
    title: "Tủ lạnh Pantry", subtitle: "Đồ ăn vặt, trái cây, sữa chua" },
  { id: "sink", icon: "🚰", label: "Bồn rửa", x: -29.4, z: -10.4, radius: 1.5, pinY: 2.4, pantry: true,
    title: "Bồn rửa", subtitle: "Rửa ly, rửa tay" },
  { id: "hob", icon: "🍳", label: "Bếp từ", x: -27.2, z: -10.4, radius: 1.5, pinY: 3.3, pantry: true,
    title: "Bếp từ", subtitle: "Nấu mì, đun nước" },
  { id: "microwave", icon: "📟", label: "Lò vi sóng", x: -25.1, z: -10.4, radius: 1.5, pinY: 2.5, pantry: true,
    title: "Lò vi sóng", subtitle: "Hâm cơm trưa" },
  { id: "pantry_coffee", icon: "☕", label: "Máy pha cà phê", x: -22.9, z: -10.4, radius: 1.5, pinY: 3.4, pantry: true,
    title: "Máy pha cà phê", subtitle: "Espresso, cappuccino" },
  { id: "water", icon: "💧", label: "Cây nước", x: -20.1, z: -10.5, radius: 1.5, pinY: 3.2, pantry: true,
    title: "Cây nước nóng lạnh", subtitle: "Uống nước" },
  { id: "dining", icon: "🍱", label: "Bàn ăn", x: -26.5, z: -1.6, radius: 2.4, pinY: 2.4, pantry: true,
    title: "Bàn ăn chung", subtitle: "Ăn trưa, ngồi tán gẫu" },
  { id: "sofa", icon: "🛋️", label: "Sofa nghỉ", x: -20.6, z: -4.0, radius: 1.9, pinY: 2.4, pantry: true,
    title: "Góc sofa nghỉ ngơi", subtitle: "Ngả lưng nạp năng lượng" },

  // ===== PARTY ROOM =====
  { id: "party_table", icon: "🍲", label: "Bàn tiệc", x: 45, z: 2.2, radius: 2.2, pinY: 3.0, party: true,
    title: "Bàn tiệc lớn", subtitle: "Lẩu, nướng, bia" },
  { id: "beer_fridge", icon: "🍺", label: "Tủ bia", x: 42.5, z: -10.3, radius: 1.6, pinY: 3.9, party: true,
    title: "Tủ lạnh bia", subtitle: "Bia lạnh luôn sẵn" },
  { id: "party_bar", icon: "🍸", label: "Quầy bar", x: 48, z: -8.4, radius: 2.4, pinY: 3.4, party: true,
    title: "Quầy bia rượu", subtitle: "Cocktail, shot, bia tươi" },
  { id: "party_kitchen", icon: "🍖", label: "Bếp nướng", x: 38.0, z: -10.4, radius: 2.2, pinY: 3.0, party: true,
    title: "Bếp nấu & nướng BBQ", subtitle: "Nướng thịt, nấu lẩu" },
  { id: "pool", icon: "🎱", label: "Bàn bida", x: 53.6, z: 4.0, radius: 2.6, pinY: 2.4, party: true,
    title: "Bàn bida", subtitle: "Làm một ván" },
  { id: "karaoke", icon: "🎤", label: "Karaoke", x: 55.4, z: -8.0, radius: 2.4, pinY: 4.4, party: true,
    title: "Dàn karaoke", subtitle: "Hát một bài" },
  { id: "smoking", icon: "🚬", label: "Khu hút thuốc", x: 54.5, z: 10.8, radius: 2.2, pinY: 3.0, party: true,
    title: "Khu hút thuốc", subtitle: "Khu riêng có kính ngăn" }
];

// Minimal solid desk boxes & room divider wall (with wide 8-unit doorway at Z in [-6.2, +1.8]!)
export const OBSTACLES = [
  // SEO Dương desk
  { minX: -10.3, maxX: -7.7, minZ: -8.85, maxZ: -7.55 },
  // SEO Thảo + Mai desk
  { minX: -0.5, maxX: 5.3, minZ: -8.45, maxZ: -7.15 },
  // Media Nữ + Chinh desk
  { minX: -13.3, maxX: -7.7, minZ: 2.15, maxZ: 3.45 },
  // CSKH Việt + Hoàng desk
  { minX: 7.7, maxX: 13.3, minZ: 1.75, maxZ: 3.05 },
  // Leader Trí desk + partition board
  { minX: -1.4, maxX: 1.8, minZ: 5.55, maxZ: 6.85 },
  // Left Trophy Shelf (dời sát góc trước để nhường chỗ cửa Pantry)
  { minX: -17.2, maxX: -15.7, minZ: 9.9, maxZ: 12.7 },

  // Tường trái phòng MKT (ngăn với Pantry), chừa cửa Z: 5.2 → 9.2
  { minX: -18.5, maxX: -17.5, minZ: -13.0, maxZ: 5.2 },
  { minX: -18.5, maxX: -17.5, minZ: 9.2, maxZ: 13.0 },

  // ===== PANTRY =====
  // Tủ lạnh + dãy tủ bếp sát tường sau + cây nước
  { minX: -33.4, maxX: -31.5, minZ: -13.0, maxZ: -11.1 },
  { minX: -31.5, maxX: -21.75, minZ: -13.0, maxZ: -11.3 },
  { minX: -20.7, maxX: -19.5, minZ: -13.0, maxZ: -11.35 },
  // Bàn ăn chung
  { minX: -28.7, maxX: -24.3, minZ: -5.0, maxZ: -3.0 },
  // Quầy trà sữa sát tường trái
  { minX: -33.4, maxX: -31.1, minZ: 0.6, maxZ: 6.8 },
  // Sofa + bàn trà
  { minX: -19.65, maxX: -18.4, minZ: -5.7, maxZ: -2.3 },
  { minX: -22.05, maxX: -21.15, minZ: -4.8, maxZ: -3.2 },
  // Back-left Coffee Bar
  { minX: -16.8, maxX: -13.4, minZ: -12.6, maxZ: -10.8 },
  // Back-right Robot corner
  { minX: 14.0, maxX: 16.2, minZ: -10.5, maxZ: -8.5 },

  // Divider wall between MKT Room & Chợ Tech Studio (leaves HUGE open doorway Z: -6.2 to +1.8!)
  { minX: 17.5, maxX: 18.5, minZ: -13.0, maxZ: -6.2 },
  { minX: 17.5, maxX: 18.5, minZ: 1.8, maxZ: 13.0 },

  // Tường ngăn Chợ Tech ↔ Party Room (cửa Z: 3.2 → 7.2)
  { minX: 33.6, maxX: 34.5, minZ: -13.0, maxZ: 3.2 },
  { minX: 33.6, maxX: 34.5, minZ: 7.2, maxZ: 13.0 },
  // ===== PARTY ROOM =====
  { minX: 41.0, maxX: 49.0, minZ: 1.0, maxZ: 3.4 }, // bàn tiệc
  { minX: 35.0, maxX: 40.8, minZ: -13.0, maxZ: -11.3 }, // dãy bếp
  { minX: 41.65, maxX: 43.35, minZ: -13.0, maxZ: -11.1 }, // tủ bia
  { minX: 44.5, maxX: 51.5, minZ: -10.1, maxZ: -9.1 }, // quầy bar
  { minX: 44.5, maxX: 51.5, minZ: -13.0, maxZ: -12.2 }, // kệ rượu
  { minX: 52.4, maxX: 54.8, minZ: 1.7, maxZ: 6.3 }, // bàn bida
  { minX: 51.4, maxX: 55.4, minZ: 8.5, maxZ: 8.7 }, // vách kính khu hút thuốc
  { minX: 51.4, maxX: 51.6, minZ: 8.5, maxZ: 13.0 },
  { minX: 56.6, maxX: 57.6, minZ: -11.8, maxZ: -10.6 }, // loa karaoke
  { minX: 53.7, maxX: 54.3, minZ: -8.5, maxZ: -7.5 }, // màn hình nhắc lời

  // Chợ Tech Studio Livestream Desk
  { minX: 23.6, maxX: 28.8, minZ: -5.4, maxZ: -3.6 },
  // Chợ Tech Product Display Shelf (right edge)
  { minX: 31.4, maxX: 33.4, minZ: -8.5, maxZ: -1.5 }
];
