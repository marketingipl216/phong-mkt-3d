// Life-sim layer: nhu cầu (năng lượng, no bụng, nước, giao lưu, vui vẻ), tâm trạng,
// hàng đợi hành động (đi tới đồ vật → làm → thanh nhu cầu tăng dần), tương tác xã hội
// có điểm quan hệ, và "tự chủ" cho nhân vật không ai điều khiển.
// Thiết kế nguyên bản cho phòng MKT IPL; không dùng tài sản của game nào khác.
import * as THREE from "three";
import { PANTRY, POIS_3D } from "./data.js";
import { SPOT_LISTS, WATER_SPOT, COFFEE_SPOT } from "./org.js";

const LS_KEY = "ipl_mkt_lifesim_v1";
const P = PANTRY;
const FACE_BACK = Math.PI; // nhìn về -Z (tường sau)
const FACE_LEFT = -Math.PI / 2; // nhìn về -X

export const NEEDS = [
  { id: "energy", label: "Năng lượng", icon: "⚡", color: "#f59e0b", decay: 2.6 },
  { id: "hunger", label: "No bụng", icon: "🍜", color: "#ef4444", decay: 2.0 },
  { id: "thirst", label: "Nước", icon: "💧", color: "#0ea5e9", decay: 3.0 },
  { id: "social", label: "Giao lưu", icon: "💬", color: "#a855f7", decay: 2.4 },
  { id: "fun", label: "Vui vẻ", icon: "🎈", color: "#22c55e", decay: 1.9 }
];

const LOW_LINES = {
  energy: "🥱 Buồn ngủ quá... cần cà phê!",
  hunger: "🍜 Đói bụng rồi...",
  thirst: "💧 Khát nước quá...",
  social: "💬 Muốn nói chuyện với ai đó...",
  fun: "😮‍💨 Chán quá, cần xả stress!"
};

export const MILKTEA_FLAVORS = [
  { id: "tranchau", label: "Trân châu đường đen", color: "#a16207" },
  { id: "matcha", label: "Matcha latte", color: "#65a30d" },
  { id: "dao", label: "Trà đào cam sả", color: "#f97316" },
  { id: "cheese", label: "Hồng trà kem cheese", color: "#e11d48" }
];

const spot = (x, z, rotY) => ({ x, z, rotY });

// Ghế/vị trí có thể bị chiếm
const DINING_SEATS = [];
[-1.4, 0, 1.4].forEach((ox) => {
  [-1, 1].forEach((side) => {
    DINING_SEATS.push(spot(P.table.x + ox, P.table.z + side * 1.9, side < 0 ? 0 : Math.PI));
  });
});
const SOFA_SEATS = [-0.75, 0.75].map((oz) => ({
  sit: spot(P.sofa.x - 0.1, P.sofa.z + oz, FACE_LEFT),
  approach: spot(-20.45, P.sofa.z + oz, FACE_LEFT)
}));
const BAR_SPOTS = [1.8, 3.7, 5.6].map((z) => spot(-30.3, z, FACE_LEFT));
// Chỗ xếp hàng chờ khi quầy trà sữa đông
const BAR_WAIT = [];
[-28.7, -27.3].forEach((x) => [2.0, 3.7, 5.4].forEach((z) => BAR_WAIT.push(spot(x, z, FACE_LEFT))));

// ===== Định nghĩa hoạt động =====
// approach: điểm đứng; seat: "dining" | "sofa" | "bar" | "desk"; dur: giây; effects: tổng cộng dồn trong suốt hoạt động
export const ACTIVITIES = {
  water_drink: { poi: "water", label: "Uống nước lọc", icon: "💧", approach: spot(P.water.x, -10.55, FACE_BACK), dur: 4, anim: "drink", appliance: "water", effects: { thirst: 45 }, bubble: "💧 Uống ngụm nước cho tỉnh!", ticker: "💧 {n} vừa uống nước ở Pantry" },
  water_take: { poi: "water", label: "Rót ly nước mang về", icon: "🥛", approach: spot(P.water.x, -10.55, FACE_BACK), dur: 2.5, anim: "make", appliance: "water", effects: { thirst: 8 }, hold: "water" },

  fridge_snack: { poi: "fridge", label: "Lấy đồ ăn vặt", icon: "🍪", approach: spot(-32.3, -10.25, FACE_BACK), dur: 3.5, anim: "reach", appliance: "fridge", effects: { hunger: 12, fun: 6 }, hold: "snack", bubble: "🍪 Xem trong tủ có gì nào...", ticker: "🍪 {n} vừa lục tủ lạnh lấy đồ ăn vặt" },
  fridge_fruit: { poi: "fridge", label: "Lấy trái cây / sữa chua", icon: "🍎", approach: spot(-32.3, -10.25, FACE_BACK), dur: 3, anim: "reach", appliance: "fridge", effects: { hunger: 10, energy: 4 }, hold: "fruit" },
  fridge_lunch: { poi: "fridge", label: "Lấy hộp cơm → hâm → ăn", icon: "🍱", approach: spot(-32.3, -10.25, FACE_BACK), dur: 3, anim: "reach", appliance: "fridge", effects: {}, hold: "lunchbox", then: "micro_heat", bubble: "🍱 Đến giờ cơm trưa rồi!" },

  sink_wash: { poi: "sink", label: "Rửa ly chén", icon: "🧽", approach: spot(P.sink.x, -10.4, FACE_BACK), dur: 6, anim: "wash", appliance: "sink", effects: { fun: 5 }, clearHeld: true, bubble: "🧽 Rửa ly giữ pantry sạch sẽ!", ticker: "🧽 {n} vừa rửa ly chén — pantry sạch bong!" },
  sink_hands: { poi: "sink", label: "Rửa tay", icon: "🫧", approach: spot(P.sink.x, -10.4, FACE_BACK), dur: 3, anim: "wash", appliance: "sink", effects: { fun: 2 } },

  hob_noodle: { poi: "hob", label: "Nấu mì → ngồi ăn", icon: "🍜", approach: spot(P.hob.x, -10.4, FACE_BACK), dur: 8, anim: "cook", appliance: "hob", effects: { hunger: 5 }, hold: "noodle", then: "dining_eat", bubble: "🍜 Nấu gói mì cấp tốc!", ticker: "🍜 {n} đang nấu mì ở bếp từ Pantry" },
  hob_tea: { poi: "hob", label: "Đun nước pha trà", icon: "🫖", approach: spot(P.hob.x, -10.4, FACE_BACK), dur: 5, anim: "cook", appliance: "hob", effects: { thirst: 15, energy: 8 }, hold: "tea" },

  micro_heat: { poi: "microwave", label: "Hâm cơm trưa", icon: "📟", approach: spot(P.microwave.x, -10.4, FACE_BACK), dur: 7, anim: "wait", appliance: "microwave", effects: { hunger: 3 }, hold: "lunchbox", then: "dining_eat", bubble: "📟 Hâm nóng 2 phút...", ticker: "📟 {n} đang hâm cơm ở lò vi sóng" },
  micro_popcorn: { poi: "microwave", label: "Nổ bắp rang", icon: "🍿", approach: spot(P.microwave.x, -10.4, FACE_BACK), dur: 6, anim: "wait", appliance: "microwave", effects: { hunger: 10, fun: 12 }, hold: "snack" },

  pcoffee_make: { poi: "pantry_coffee", label: "Pha cappuccino", icon: "☕", approach: spot(P.coffee.x, -10.4, FACE_BACK), dur: 6, anim: "make", appliance: "pantry_coffee", effects: { energy: 30, thirst: 8 }, hold: "coffee", bubble: "☕ Một ly cappuccino nóng!", ticker: "☕ {n} vừa pha cappuccino ở Pantry" },
  pcoffee_espresso: { poi: "pantry_coffee", label: "Shot espresso uống liền", icon: "⚡", approach: spot(P.coffee.x, -10.4, FACE_BACK), dur: 4, anim: "drink", appliance: "pantry_coffee", effects: { energy: 25 } },

  coffee_make: { poi: "coffee", label: "Pha cà phê cầm tay", icon: "☕", approach: spot(-15.1, -10.3, FACE_BACK), dur: 5, anim: "make", effects: { energy: 26, thirst: 6 }, hold: "coffee", bubble: "☕ Thơm quá! Có ly cà phê rồi!", ticker: "☕ {n} vừa pha cà phê ở Quầy Cà Phê IPL" },

  dining_eat: { poi: "dining", label: "Ngồi ăn trưa", icon: "🍽️", seat: "dining", dur: 12, anim: "eat", effects: { hunger: 55, social: 8 }, clearHeld: true, bubble: "😋 Ăn thôi! Chúc cả nhà ngon miệng!", ticker: "🍽️ {n} đang ăn trưa ở bàn ăn Pantry" },
  dining_chill: { poi: "dining", label: "Ngồi tán gẫu", icon: "🗨️", seat: "dining", dur: 10, anim: "talk", effects: { social: 22, fun: 8 }, bubble: "🗨️ Ngồi tám chút cho vui!" },

  sofa_rest: { poi: "sofa", label: "Ngả lưng nghỉ ngơi", icon: "😴", seat: "sofa", dur: 12, anim: "rest", effects: { energy: 45 }, bubble: "😴 Chợp mắt 5 phút...", ticker: "😴 {n} đang nghỉ trưa trên sofa Pantry" },
  sofa_phone: { poi: "sofa", label: "Lướt điện thoại", icon: "📱", seat: "sofa", dur: 8, anim: "phone", effects: { fun: 25, energy: 4 }, bubble: "📱 Lướt chút tin tức..." },

  robot_play: { poi: "robot", label: "Chơi đố vui với IPL Bot", icon: "🎲", approach: spot(13.2, -8.4, 2.05), dur: 7, anim: "talk", effects: { fun: 22, social: 6 }, bubble: "🎲 Bot ơi đố mình câu khó đi!", ticker: "🎲 {n} đang chơi đố vui với IPL Bot" },

  work_desk: { label: "Làm việc tập trung", icon: "💻", seat: "desk", dur: 20, anim: "type", effects: { energy: -7, fun: -5, thirst: -3 }, work: 10, bubble: "💻 Vào guồng làm việc!" },

  // Emote tại chỗ
  emote_stretch: { label: "Vươn vai", icon: "🙆", dur: 3, anim: "stretch", effects: { energy: 5 }, bubble: "🙆 Vươn vai cái cho đỡ mỏi!" },
  emote_dance: { label: "Nhảy mừng", icon: "💃", dur: 5, anim: "dance", effects: { fun: 12, energy: -3 }, bubble: "💃 Xong deadline rồi!!" },
  emote_think: { label: "Suy nghĩ", icon: "🤔", dur: 4, anim: "think", effects: {}, bubble: "🤔 Hmm, ý tưởng nào hay đây..." },
  emote_laugh: { label: "Cười lớn", icon: "😆", dur: 3, anim: "laugh", effects: { fun: 6 }, bubble: "😆 Hahaha!" },
  emote_call: { label: "Gọi điện", icon: "📞", dur: 6, anim: "call", effects: { social: 10 }, bubble: "📞 Alo, mình nghe nè!" },
  sip: { label: "Uống một ngụm", icon: "🥤", dur: 2.5, anim: "drink", effects: {}, sip: true }
};
MILKTEA_FLAVORS.forEach((f) => {
  ACTIVITIES[`milktea_${f.id}`] = {
    poi: "milktea",
    label: f.label,
    icon: "🧋",
    seat: "bar",
    dur: 7,
    anim: "make",
    appliance: "milktea",
    effects: { fun: 22, thirst: 22, energy: 8 },
    hold: "milktea",
    holdColor: f.color,
    bubble: `🧋 Một ly ${f.label.toLowerCase()} nha!`,
    ticker: `🧋 {n} vừa pha ${f.label} ở Quầy Trà Sữa IPL`
  };
});

// ===== Hoạt động mới của tòa nhà (thể thao, họp, sân thượng, góc nước mỗi tầng...) =====
Object.assign(ACTIVITIES, {
  floor_water: { poi: "water_f", dynamicFloor: true, label: "Uống nước ở góc hành lang", icon: "🚰", approach: spot(WATER_SPOT.x, 15.0, 0), dur: 4, anim: "drink", effects: { thirst: 42 }, bubble: "🚰 Uống ly nước cho mát!" },
  floor_coffee: { poi: "water_f", dynamicFloor: true, label: "Pha cà phê hành lang", icon: "☕", approach: spot(COFFEE_SPOT.x, 15.0, 0), dur: 5, anim: "make", effects: { energy: 28, thirst: 6 }, hold: "coffee", bubble: "☕ Một ly cà phê cho tỉnh táo!" },
  sport_football: { poi: "football", spots: "football", label: "Đá bóng", icon: "⚽", dur: 28, anim: "kick", effects: { fun: 34, energy: -10, social: 14 }, bubble: "⚽ Chuyền đây chuyền đây!", ticker: "⚽ {n} đang đá bóng ở phòng Sports" },
  sport_pickle: { poi: "pickle", spots: "pickle", label: "Chơi Pickleball", icon: "🏓", dur: 24, anim: "swing", effects: { fun: 30, energy: -8, social: 10 }, hold: "paddle", clearHeldEnd: true, bubble: "🏓 Pickleball nào!", ticker: "🏓 {n} đang chơi pickleball" },
  sport_badminton: { poi: "badminton", spots: "badminton", label: "Đánh cầu lông", icon: "🏸", dur: 24, anim: "swing", effects: { fun: 30, energy: -9, social: 10 }, hold: "racket", clearHeldEnd: true, bubble: "🏸 Đập cầu nè!", ticker: "🏸 {n} đang đánh cầu lông" },
  sport_chess: { poi: "chess", spots: "chess", label: "Đánh cờ", icon: "♟️", dur: 26, anim: "think", effects: { fun: 24, social: 14 }, bubble: "♟️ Chiếu tướng nha!", ticker: "♟️ {n} đang đánh cờ ở góc cờ" },
  gym_run: { poi: "gym", spots: "gymRun", label: "Chạy bộ máy", icon: "🏃", dur: 20, anim: "run", effects: { fun: 16, energy: -12 }, bubble: "🏃 Đốt mỡ thôi!" },
  gym_lift: { poi: "gym", spots: "gymLift", label: "Tập tạ", icon: "🏋️", dur: 18, anim: "lift", effects: { fun: 18, energy: -10 }, bubble: "🏋️ Thêm 1 hiệp nữa!" },
  rooftop_view: { poi: "rooftop", spots: "rooftop", label: "Ngắm cảnh hóng gió", icon: "🌤️", dur: 14, anim: "stretch", effects: { fun: 22, energy: 14 }, bubble: "🌤️ Gió mát quá!", ticker: "🌤️ {n} lên sân thượng hóng gió" },
  rooftop_bench: { poi: "rooftop", spots: "rooftopBench", label: "Ngồi ghế đá thư giãn", icon: "🪑", dur: 14, anim: "phone", effects: { fun: 16, energy: 18 } },
  tgd_glass: { poi: "tgd_glass", spots: "tgdGlass", label: "Nhìn xuống sảnh iCare", icon: "🪟", dur: 10, anim: "watch", effects: { fun: 8 }, bubble: "🪟 Sảnh iCare hôm nay đông khách ghê!" },
  cleanroom_work: { poi: "cleanroom", spots: "cleanroom", label: "Mở ổ cứng trong phòng sạch", icon: "🧪", dur: 18, anim: "make", effects: { energy: -6 }, work: 12, bubble: "🧪 Mở đầu từ ổ cứng cẩn thận..." },
  netrack_work: { poi: "netrack", spots: "netrack", label: "Kiểm tra tủ mạng demo", icon: "🌐", dur: 12, anim: "make", effects: { energy: -4 }, work: 8, bubble: "🌐 Đi lại dây mạng tủ demo" },
  parking_check: { poi: "parking", spots: "parking", label: "Dắt xe đi giao máy", icon: "🛵", dur: 8, anim: "reach", effects: { fun: 10 }, bubble: "🛵 Đi giao máy cho khách nha!" },
  lobby_greet: { poi: "icare_lobby", spots: "lobbyWait", label: "Ngồi tư vấn khách ở sảnh", icon: "🛎️", dur: 14, anim: "talk", effects: { social: 18 }, work: 6, bubble: "🛎️ Dạ anh chị cần hỗ trợ gì ạ?" },
  meet_big: { poi: "meet_big", spots: "meetBig", label: "Dự họp trực tuyến", icon: "🎥", dur: 40, anim: "listen", effects: { social: 12, energy: -4 }, work: 14, bubble: "🎥 Vào họp trực tuyến thôi!" },
  meet_small: { poi: "meet_small", spots: "meetSmall", label: "Họp nhóm phòng họp nhỏ", icon: "🗣️", dur: 30, anim: "listen", effects: { social: 14 }, work: 12, bubble: "🗣️ Họp nhanh nhóm mình nha!" },
  party_go: { poi: "party_table", label: "Lên Party Room", icon: "🍻", approach: spot(40.5, 5.2, Math.PI / 2), floor: 5, dur: 0.6, anim: "cheer", effects: { fun: 6 }, bubble: "🍻 Lên Party Room chơi thôi!", partyJoin: true }
});
// Tầng của từng hoạt động (theo đồ vật / danh sách chỗ)
const POI_FLOOR = Object.fromEntries(POIS_3D.map((p) => [p.id, p.floor]));
Object.values(ACTIVITIES).forEach((d) => {
  if (d.floor || d.dynamicFloor) return;
  if (d.spots) d.floor = SPOT_LISTS[d.spots][0].floor;
  else if (d.poi) d.floor = POI_FLOOR[d.poi] || 2;
});

// Danh sách hành động hiện trên menu của mỗi đồ vật
export const POI_ACTIONS = {
  water: ["water_drink", "water_take"],
  fridge: ["fridge_snack", "fridge_fruit", "fridge_lunch"],
  sink: ["sink_wash", "sink_hands"],
  hob: ["hob_noodle", "hob_tea"],
  microwave: ["micro_heat", "micro_popcorn"],
  pantry_coffee: ["pcoffee_make", "pcoffee_espresso"],
  coffee: ["coffee_make"],
  dining: ["dining_eat", "dining_chill"],
  sofa: ["sofa_rest", "sofa_phone"],
  milktea: MILKTEA_FLAVORS.map((f) => `milktea_${f.id}`),
  robot: ["robot_play"],
  football: ["sport_football"],
  pickle: ["sport_pickle"],
  badminton: ["sport_badminton"],
  chess: ["sport_chess"],
  gym: ["gym_run", "gym_lift"],
  rooftop: ["rooftop_view", "rooftop_bench"],
  tgd_glass: ["tgd_glass"],
  cleanroom: ["cleanroom_work"],
  netrack: ["netrack_work"],
  parking: ["parking_check"],
  icare_lobby: ["lobby_greet"],
  meet_big: ["meet_big"],
  meet_small: ["meet_small"]
};
for (let f = 1; f <= 6; f++) POI_ACTIONS[`water_f${f}`] = ["floor_water", "floor_coffee"];

export const EMOTES = ["emote_stretch", "emote_dance", "emote_think", "emote_laugh", "emote_call"];

const NEED_SOURCES = {
  thirst: ["floor_water", "floor_water", "floor_water", "water_drink", "milktea_tranchau", "milktea_dao"],
  hunger: ["fridge_lunch", "hob_noodle", "fridge_snack", "micro_popcorn"],
  energy: ["floor_coffee", "floor_coffee", "pcoffee_make", "sofa_rest", "rooftop_bench"],
  social: ["__talk", "__talk", "__talk", "dining_chill", "party_go"],
  fun: ["sport_football", "sport_badminton", "sport_pickle", "sport_chess", "gym_run", "gym_lift", "rooftop_view", "party_go", "milktea_matcha", "emote_dance"]
};

// ===== Tương tác xã hội =====
const TALK_TOPICS = [
  ["Dạo này dự án sao rồi?", "Đang chạy nước rút mà vui lắm!"],
  ["Cuối tuần có kèo gì không?", "Chắc đi cà phê sách thôi 😄"],
  ["Pantry mới xịn ghê ha!", "Quầy trà sữa là chân ái 🧋"],
  ["Hôm qua ngủ được mấy tiếng?", "5 tiếng... cần cà phê gấp ☕"],
  ["Tuần này có trend gì hay?", "Tối mình gửi link cho xem!"],
  ["Trưa nay ăn gì đây?", "Hâm cơm mang theo nè 🍱"]
];
const TEAM_TOPICS = {
  seo: ["Keyword tuần này lên top chưa?", "Lên top 3 rồi nhé 📈"],
  media: ["Clip mới bao giờ lên sóng?", "Đang render, chiều có ngay 🎬"],
  cskh: ["Hôm nay khách dễ thương không?", "Có bạn khen 5 sao luôn ⭐"],
  leader: ["Anh ơi tuần này ưu tiên gì ạ?", "Chốt KPI tháng trước nha 💪"]
};
const JOKES = [
  "SEO-er không bao giờ lạc đường vì luôn có sitemap 🗺️",
  "Khách: 'Logo to thêm chút, nhưng nhỏ lại xíu' 😂",
  "Ticket hôm nay: 'Em thử tắt máy bật lại chưa ạ?' 🤣",
  "Viết caption xin nghỉ phép cũng phải chuẩn SEO 😆",
  "File cuối: final_final_v7_thatsu.psd 😂"
];
const JOKE_OK = ["Haha 🤣 chịu luôn!", "Cười đau bụng 😂", "Quá đúng luôn 🤣"];
const JOKE_FAIL = ["Ờm... hơi nhạt nha 😅", "Câu này nghe rồi mà 🙃"];

export const SOCIALS = {
  talk: { label: "💬 Trò chuyện", dur: 8, anim: "talk", partnerAnim: "listen", rel: 5, me: { social: 24, fun: 4 }, them: { social: 20, fun: 4 } },
  joke: { label: "😂 Kể chuyện cười", dur: 5.5, anim: "talk", rel: 4, me: { fun: 10, social: 8 }, them: { fun: 16, social: 8 } },
  compliment: { label: "🌟 Khen công việc", dur: 4.5, anim: "talk", partnerAnim: "listen", rel: 6, me: { social: 10 }, them: { fun: 12, social: 10 } },
  highfive: { label: "🙌 Đập tay", dur: 2.4, anim: "highfive", partnerAnim: "highfive", rel: 3, me: { fun: 8, social: 5 }, them: { fun: 8, social: 5 } },
  vent: { label: "😮‍💨 Than thở deadline", dur: 6, anim: "talk", partnerAnim: "listen", rel: 2, me: { social: 16, fun: 6 }, them: { social: 8, energy: -3 } }
};

const COMPLIMENTS = {
  seo: "Bài SEO hôm qua lên top nhanh ghê!",
  media: "Bộ thiết kế mới đẹp xuất sắc luôn!",
  cskh: "Khách khen bạn tư vấn có tâm lắm!",
  leader: "Anh điều phối tuần này mượt quá!"
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function relLevel(v) {
  if (v >= 80) return { label: "Bạn thân", icon: "💞" };
  if (v >= 60) return { label: "Thân thiết", icon: "❤️" };
  if (v >= 35) return { label: "Đồng nghiệp", icon: "🤝" };
  return { label: "Xã giao", icon: "🙂" };
}

export function moodOf(needs) {
  const vals = NEEDS.map((n) => needs[n.id]);
  const min = Math.min(...vals);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const score = Math.round(avg * 0.7 + min * 0.3);
  if (score >= 72) return { score, emoji: "😄", label: "Hào hứng", color: "#22c55e" };
  if (score >= 52) return { score, emoji: "🙂", label: "Ổn định", color: "#84cc16" };
  if (score >= 34) return { score, emoji: "😐", label: "Hơi mệt", color: "#f59e0b" };
  return { score, emoji: "😣", label: "Căng thẳng", color: "#ef4444" };
}

// ===== Đồ cầm tay =====
export function buildHeldMesh(kind, color) {
  const g = new THREE.Group();
  const m = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, ...extra });
  if (kind === "milktea") {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.26, 12), m(color || "#a16207", { transparent: true, opacity: 0.92 }));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m("#ffffff", { transparent: true, opacity: 0.75 }));
    lid.position.y = 0.13;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 6), m("#ec4899"));
    straw.position.set(0.025, 0.25, 0);
    straw.rotation.z = -0.15;
    g.add(cup, lid, straw);
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), m("#1c1917"));
      p.position.set(Math.cos(i * 1.3) * 0.045, -0.1, Math.sin(i * 1.3) * 0.045);
      g.add(p);
    }
  } else if (kind === "racket" || kind === "paddle") {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), m("#111827"));
    handle.position.y = 0.05;
    const head = kind === "racket"
      ? new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 14), m("#e11d48"))
      : new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.03), m("#2563eb"));
    head.position.y = kind === "racket" ? 0.33 : 0.32;
    g.add(handle, head);
  } else if (kind === "water" || kind === "tea") {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.18, 12), m(kind === "tea" ? "#d97706" : "#7dd3fc", { transparent: true, opacity: 0.75 })));
  } else if (kind === "lunchbox") {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.22), m("#0d72b9"));
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.04, 0.23), m("#f97316"));
    lid.position.y = 0.08;
    g.add(b, lid);
  } else if (kind === "noodle") {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 12), m("#fef3c7")));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12), m("#ef4444"));
    top.position.y = 0.08;
    g.add(top);
  } else if (kind === "fruit") {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m("#ef4444")));
  } else if (kind === "beer") {
    // Lon/chai beer xanh lá + bọt
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12), m(color || "#15803d", { metalness: 0.5, roughness: 0.25 })));
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.1, 10), m(color || "#15803d", { metalness: 0.5 }));
    neck.position.y = 0.17;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.09, 12), m("#facc15"));
    g.add(neck, label);
  } else if (kind === "liquor") {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 12), m("#fbbf24", { transparent: true, opacity: 0.8 }));
    g.add(glass);
  } else if (kind === "mic") {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.26, 10), m("#111827", { metalness: 0.6 }));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), m("#9ca3af", { metalness: 0.8 }));
    head.position.y = 0.16;
    g.add(handle, head);
  } else if (kind === "cig") {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), m("#f5f5f4"));
    c.rotation.z = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), new THREE.MeshBasicMaterial({ color: "#f97316" }));
    tip.position.x = 0.075;
    g.add(c, tip);
  } else if (kind === "cue") {
    const cue = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 1.5, 8), m("#d6a26b"));
    cue.rotation.x = Math.PI / 2;
    cue.position.z = 0.35;
    g.add(cue);
  } else {
    // snack
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.06), m("#facc15")));
  }
  g.position.set(0, -0.52, 0.16);
  g.visible = false;
  return g;
}

const HELD_LABEL = {
  coffee: "☕ Đang cầm cà phê",
  milktea: "🧋 Đang cầm trà sữa",
  water: "🥛 Đang cầm ly nước",
  tea: "🫖 Đang cầm ly trà",
  lunchbox: "🍱 Đang cầm hộp cơm",
  noodle: "🍜 Đang cầm ly mì",
  fruit: "🍎 Đang cầm trái cây",
  snack: "🍪 Đang cầm đồ ăn vặt",
  beer: "🍺 Đang cầm chai beer",
  liquor: "🥃 Đang cầm ly rượu",
  mic: "🎤 Đang cầm micro",
  cig: "🚬 Đang cầm điếu thuốc",
  cue: "🎱 Đang cầm cơ bida",
  racket: "🏸 Đang cầm vợt cầu lông",
  paddle: "🏓 Đang cầm vợt pickleball"
};
const SIP_EFFECTS = {
  coffee: { energy: 10, thirst: 4 },
  milktea: { fun: 8, thirst: 10 },
  water: { thirst: 15 },
  tea: { thirst: 10, energy: 4 },
  lunchbox: { hunger: 18 },
  noodle: { hunger: 18 },
  fruit: { hunger: 10 },
  snack: { hunger: 8, fun: 4 },
  beer: { thirst: 10, fun: 8, social: 4 },
  liquor: { fun: 10, energy: -3 }
};

// =====================================================================
export function createLifeSim(ctx) {
  const ids = ctx.members().map((m) => m.id);
  const L = {}; // memberId -> { needs, queue, cur, held, heldMesh{}, sips, low{}, work }
  const reserved = {}; // key -> memberId
  let rel = {};
  let speed = 1;
  let hudTimer = 0;
  let saveTimer = 0;

  // ----- Load -----
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(LS_KEY) || "null");
  } catch {
    saved = null;
  }
  ids.forEach((id, i) => {
    const sv = saved?.needs?.[id];
    const needs = {};
    NEEDS.forEach((n, j) => {
      const v = sv && typeof sv[n.id] === "number" ? sv[n.id] : 38 + ((i * 37 + j * 23) % 50);
      needs[n.id] = Math.max(0, Math.min(100, v));
    });
    L[id] = { needs, queue: [], cur: null, held: null, heldMesh: {}, sips: 0, low: {}, work: saved?.work?.[id] || 0 };
  });
  rel = saved?.rel || {};
  if (saved?.speed) speed = saved.speed;

  function save() {
    try {
      const needs = {};
      const work = {};
      ids.forEach((id) => {
        needs[id] = L[id].needs;
        work[id] = Math.round(L[id].work);
      });
      localStorage.setItem(LS_KEY, JSON.stringify({ needs, rel, work, speed, savedAt: Date.now() }));
    } catch {
      /* ignore */
    }
  }

  const relKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  function getRel(a, b) {
    const k = relKey(a, b);
    if (typeof rel[k] !== "number") {
      const ma = ctx.getMember(a);
      const mb = ctx.getMember(b);
      rel[k] = 38 + (ma && mb && ma.team === mb.team ? 16 : 0) + ((a.charCodeAt(0) + b.charCodeAt(0)) % 9);
    }
    return rel[k];
  }
  function addRel(a, b, d) {
    const k = relKey(a, b);
    rel[k] = Math.max(0, Math.min(100, getRel(a, b) + d));
  }

  function addNeeds(id, eff, scale = 1) {
    const n = L[id].needs;
    Object.entries(eff || {}).forEach(([k, v]) => {
      if (typeof n[k] === "number") n[k] = Math.max(0, Math.min(100, n[k] + v * scale));
    });
  }

  // ----- Held items -----
  function setHeld(id, kind, color) {
    const s = L[id];
    const actor = ctx.actors[id];
    if (!s || !actor) return;
    Object.values(s.heldMesh).forEach((m) => { m.visible = false; });
    actor.fig.heldCoffee.visible = false;
    s.held = kind || null;
    s.heldColor = color || null;
    s.sips = 0;
    if (kind === "coffee") {
      actor.fig.heldCoffee.visible = true;
    } else if (kind) {
      const key = kind + (color || "");
      if (!s.heldMesh[key]) {
        s.heldMesh[key] = buildHeldMesh(kind, color);
        actor.fig.rightArmPivot.add(s.heldMesh[key]);
      }
      s.heldMesh[key].visible = true;
    }
    actor.holdingCoffee = Boolean(kind);
    actor.heldItem = kind || "";
    ctx.onHeldChange?.(id);
  }

  // ----- Reservations -----
  function reserve(prefix, list, id, shuffle = false) {
    const order = list.map((_, i) => i);
    if (shuffle) order.sort(() => Math.random() - 0.5);
    for (const i of order) {
      const key = `${prefix}${i}`;
      if (!reserved[key] || reserved[key] === id) {
        reserved[key] = id;
        return { key, index: i };
      }
    }
    return null;
  }
  function release(id) {
    Object.keys(reserved).forEach((k) => {
      if (reserved[k] === id) delete reserved[k];
    });
  }

  // ----- Queue API -----
  function isBusy(id) {
    const s = L[id];
    return Boolean(s && (s.cur || s.queue.length));
  }

  function queue(id, actId, opts = {}) {
    const s = L[id];
    if (!s) return false;
    if (s.queue.length >= 6) return false;
    s.queue.push({ act: actId, ...opts });
    hudTimer = 0;
    return true;
  }

  function queueSocial(id, partnerId, kind) {
    return queue(id, `social:${kind}`, { partnerId, kind });
  }

  function cancel(id, index = -1) {
    const s = L[id];
    if (!s) return;
    if (index > 0) {
      s.queue.splice(index - 1, 1);
      hudTimer = 0;
      return;
    }
    if (index === 0 || index === -1) {
      stopCurrent(id, true);
    }
    if (index === -1) s.queue = [];
    hudTimer = 0;
  }

  function stopCurrent(id, interrupted) {
    const s = L[id];
    const actor = ctx.actors[id];
    const cur = s.cur;
    if (!cur) return;
    if (cur.applianceOn && cur.def.appliance) ctx.pantry?.setActive(cur.def.appliance, false);
    // Đứng dậy khỏi sofa/bàn ăn (desk thì ngồi yên)
    if (cur.phase === "do" && cur.sit && cur.seatType !== "desk") {
      actor.x = cur.approach.x;
      actor.z = cur.approach.z;
      actor.seated = false;
    }
    actor.anim = null;
    release(id);
    // Bạn trò chuyện cũng dừng theo
    if (cur.partnerId && L[cur.partnerId]?.cur?.listenTo === id) {
      const pa = ctx.actors[cur.partnerId];
      if (pa) pa.anim = null;
      L[cur.partnerId].cur = null;
    }
    s.cur = null;
    if (interrupted && id === ctx.controlledId()) ctx.publishPose?.(true);
  }

  // Điểm đứng gần một người khác (để trò chuyện)
  function approachNear(id, partnerId) {
    const a = ctx.actors[id];
    const b = ctx.actors[partnerId];
    const base = Math.atan2(a.x - b.x, a.z - b.z);
    const offsets = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.4, -2.4, Math.PI];
    for (const dist of [1.25, 1.6]) {
      for (const off of offsets) {
        const ang = base + off;
        const x = b.x + Math.sin(ang) * dist;
        const z = b.z + Math.cos(ang) * dist;
        if (!ctx.collides(x, z, 0.3, b.floor)) {
          return { ...spot(x, z, Math.atan2(b.x - x, b.z - z)), floor: b.floor };
        }
      }
    }
    return { ...spot(b.x + 1, b.z + 1, 0), floor: b.floor };
  }

  function startNext(id) {
    const s = L[id];
    const actor = ctx.actors[id];
    const member = ctx.getMember(id);
    while (s.queue.length) {
      const item = s.queue.shift();
      // --- Social ---
      if (item.act.startsWith("social:")) {
        const def = SOCIALS[item.kind];
        const partner = ctx.actors[item.partnerId];
        if (!def || !partner) continue;
        const partnerIsAi = item.partnerId !== ctx.controlledId() && !ctx.isRemote(item.partnerId);
        if (partnerIsAi) {
          // Bạn đang làm gì thì tạm dừng để quay sang trò chuyện
          stopCurrent(item.partnerId, true);
          L[item.partnerId].queue = [];
          partner.aiTarget = null;
          L[item.partnerId].cur = { type: "listen", listenTo: id, phase: "wait", t: 0, def: { anim: def.partnerAnim || "listen" } };
        }
        s.cur = { type: "social", def, kind: item.kind, partnerId: item.partnerId, partnerIsAi, approach: approachNear(id, item.partnerId), phase: "walk", t: 0, walkT: 0, stuck: 0 };
        return;
      }
      // --- Activity ---
      const def = ACTIVITIES[item.act];
      if (!def) continue;
      let approach = def.approach || null;
      let sit = null;
      let seatType = def.seat || null;
      if (def.seat === "desk") {
        approach = spot(member.seat.x, member.seat.z, member.seat.rotY);
        sit = approach;
      } else if (def.seat === "dining") {
        const r = reserve("dining", DINING_SEATS, id);
        if (!r) {
          ctx.say(id, "😕 Bàn ăn hết chỗ rồi...", 2400);
          continue;
        }
        approach = DINING_SEATS[r.index];
        sit = approach;
      } else if (def.seat === "sofa") {
        const r = reserve("sofa", SOFA_SEATS, id);
        if (!r) {
          ctx.say(id, "😕 Sofa có người rồi...", 2400);
          continue;
        }
        approach = SOFA_SEATS[r.index].approach;
        sit = SOFA_SEATS[r.index].sit;
      } else if (def.seat === "bar") {
        const r = reserve("bar", BAR_SPOTS, id);
        if (r) {
          approach = BAR_SPOTS[r.index];
        } else {
          const w = reserve("barwait", BAR_WAIT, id);
          approach = w ? BAR_WAIT[w.index] : spot(-26.5, 3.7 + (Math.random() - 0.5) * 3, FACE_LEFT);
          s.queue.unshift(item);
          s.cur = { type: "queue", def: { icon: "⏳", label: "Xếp hàng chờ quầy trà sữa", anim: "wait" }, approach: { ...approach, floor: 2 }, phase: "walk", t: 0, walkT: 0, stuck: 0 };
          return;
        }
      }
      if (def.spots) {
        const list = SPOT_LISTS[def.spots];
        const r = reserve(def.spots, list, id, true);
        if (!r) {
          ctx.say(id, "😕 Hết chỗ rồi, để lúc khác...", 2400);
          continue;
        }
        approach = list[r.index];
        sit = approach.sit ? approach : null;
        seatType = approach.sit ? "spot" : null;
      }
      if (def.sip && !s.held) continue;
      let floor = ctx.actors[id].floor;
      if (def.seat === "desk") floor = member.floor || floor;
      else if (def.spots) floor = approach.floor;
      else if (!def.dynamicFloor && def.floor) floor = def.floor;
      if (approach) approach = { ...approach, floor };
      s.cur = { type: "act", act: item.act, def, approach, sit, seatType, phase: approach ? "walk" : "do", t: 0, walkT: 0, stuck: 0, said: 0 };
      if (!approach) beginDo(id);
      return;
    }
  }

  function beginDo(id) {
    const s = L[id];
    const actor = ctx.actors[id];
    const member = ctx.getMember(id);
    const cur = s.cur;
    cur.phase = "do";
    cur.t = 0;
    actor.moving = false;
    if (cur.approach) {
      const p = cur.sit || cur.approach;
      if (cur.approach.floor && actor.floor !== cur.approach.floor) ctx.setFloor?.(id, cur.approach.floor);
      actor.x = p.x;
      actor.z = p.z;
      actor.rotY = p.rotY;
    }
    actor.seated = Boolean(cur.sit);
    actor.anim = cur.def.anim || null;
    if (cur.def.clearHeldEnd && cur.def.hold) setHeld(id, cur.def.hold);
    if (cur.def.appliance) {
      ctx.pantry?.setActive(cur.def.appliance, true);
      cur.applianceOn = true;
    }
    if (cur.type === "social") {
      const partner = ctx.actors[cur.partnerId];
      const pm = ctx.getMember(cur.partnerId);
      actor.rotY = Math.atan2(partner.x - actor.x, partner.z - actor.z);
      if (!partner.seated) partner.rotY = Math.atan2(actor.x - partner.x, actor.z - partner.z);
      const ps = L[cur.partnerId];
      if (cur.partnerIsAi && ps.cur && ps.cur.listenTo === id) {
        ps.cur.phase = "do";
        partner.anim = cur.def.partnerAnim || "listen";
      }
      cur.script = buildScript(cur, member, pm);
    } else if (cur.def.bubble) {
      ctx.say(id, cur.def.bubble, 3000);
    }
    if (id === ctx.controlledId()) ctx.publishPose?.(true);
  }

  function buildScript(cur, me, them) {
    const d = cur.def.dur;
    const k = cur.kind;
    if (k === "talk") {
      const t1 = pick(TALK_TOPICS);
      const t2 = TEAM_TOPICS[them.team] || pick(TALK_TOPICS);
      return [[0, "me", `💬 ${t1[0]}`], [d * 0.25, "them", t1[1]], [d * 0.5, "me", `💬 ${t2[0]}`], [d * 0.75, "them", t2[1]]];
    }
    if (k === "joke") {
      const r = getRel(me.id, them.id);
      const mood = moodOf(L[them.id].needs).score;
      cur.success = Math.random() < 0.4 + r / 200 + mood / 400;
      return [[0, "me", `😂 ${pick(JOKES)}`], [d * 0.55, "them", cur.success ? pick(JOKE_OK) : pick(JOKE_FAIL)]];
    }
    if (k === "compliment") {
      return [[0, "me", `🌟 ${COMPLIMENTS[them.team] || "Làm tốt lắm luôn!"}`], [d * 0.5, "them", "Cảm ơn nhiều nha 🥰"]];
    }
    if (k === "highfive") {
      return [[0, "me", `🙌 High-five ${them.name}!`], [0.5, "them", "🙌 Yeah!"]];
    }
    if (k === "vent") {
      return [[0, "me", "😮‍💨 Deadline dí quá trời luôn..."], [d * 0.5, "them", "Cố lên, xong mình đi trà sữa! 🧋"]];
    }
    return [];
  }

  function completeCurrent(id) {
    const s = L[id];
    const actor = ctx.actors[id];
    const member = ctx.getMember(id);
    const cur = s.cur;
    const def = cur.def;
    if (cur.applianceOn && def.appliance) ctx.pantry?.setActive(def.appliance, false);
    cur.applianceOn = false;
    actor.anim = null;

    if (cur.type === "social") {
      const pid = cur.partnerId;
      const pm = ctx.getMember(pid);
      let relDelta = def.rel;
      if (cur.kind === "joke" && !cur.success) relDelta = -2;
      if (cur.kind === "vent" && getRel(id, pid) < 35) relDelta = -1;
      addRel(id, pid, relDelta);
      if (cur.kind === "joke" && cur.success && L[pid]) ctx.actors[pid].anim = null;
      const lv = relLevel(getRel(id, pid));
      ctx.ticker(`${def.label.split(" ")[0]} ${member.name} & ${pm.name}: quan hệ ${relDelta >= 0 ? "+" : ""}${relDelta} → ${lv.icon} ${lv.label}`);
      const ps = L[pid];
      if (ps && ps.cur && ps.cur.listenTo === id) {
        ctx.actors[pid].anim = null;
        ps.cur = null;
      }
    } else {
      if (def.clearHeld || def.clearHeldEnd) setHeld(id, null);
      if (def.hold && !def.clearHeldEnd) setHeld(id, def.hold, def.holdColor);
      if (def.sip && s.held) {
        s.sips += 1;
        if (s.sips >= 3) {
          ctx.say(id, "😋 Hết sạch rồi!", 2000);
          setHeld(id, null);
        }
      }
      if (def.ticker) ctx.ticker(def.ticker.replace("{n}", member.name));
      if (cur.sit && cur.seatType !== "desk") {
        actor.x = cur.approach.x;
        actor.z = cur.approach.z;
        actor.seated = false;
      }
      if (def.then) s.queue.unshift({ act: def.then });
      if (def.work) {
        const m = moodOf(s.needs);
        if (id === ctx.controlledId()) ctx.ticker(`💼 ${member.name} hoàn thành 1 phiên làm việc • hiệu suất x${(0.5 + m.score / 100).toFixed(1)} (${m.label})`);
      }
    }
    release(id);
    s.cur = null;
    hudTimer = 0;
    if (id === ctx.controlledId()) ctx.publishPose?.(true);
    ctx.onActivityDone?.(id, cur.act, def);
  }

  // ----- Per-frame update -----
  function updateActor(id, dt, elapsed) {
    const s = L[id];
    const actor = ctx.actors[id];
    if (!s.cur && s.queue.length) startNext(id);
    const cur = s.cur;
    if (!cur) return;

    // Đang xếp hàng: có chỗ trống ở quầy thì bước lên
    if (cur.type === "queue" && cur.phase === "do") {
      actor.moving = false;
      cur.t += dt;
      const free = BAR_SPOTS.some((_, i) => !reserved[`bar${i}`]);
      if (free || cur.t > 60) {
        actor.anim = null;
        release(id);
        s.cur = null;
        if (cur.t > 60) s.queue.shift();
      }
      return;
    }

    if (cur.type === "listen") {
      // Bạn trò chuyện đứng chờ — người khởi xướng hủy thì thôi
      const init = L[cur.listenTo]?.cur;
      if (!init || init.partnerId !== id) {
        actor.anim = null;
        s.cur = null;
      } else {
        actor.moving = false;
        cur.t += dt;
        if (cur.t > 75) {
          actor.anim = null;
          s.cur = null;
        }
      }
      return;
    }

    if (cur.phase === "walk") {
      actor.moving = false;
      const tf = cur.approach.floor || actor.floor;
      if (!cur.path) cur.path = ctx.buildWalkPath(actor.x, actor.z, cur.approach.x, cur.approach.z, actor.floor, tf);
      cur.walkT += dt;
      // đi xuyên tầng lâu hơn → nới thời gian chờ
      const limit = tf !== actor.floor || cur.path.some((w) => w.ride) ? 90 : 40;
      if (!cur.path.length || cur.walkT > limit) {
        if (actor.floor !== tf) ctx.setFloor?.(id, tf);
        beginDo(id);
        return;
      }
      const sp = id === ctx.controlledId() ? 6.2 : 3.6;
      const st = ctx.stepPath(actor, cur.path, sp, dt);
      if (st === "arrived") beginDo(id);
      if (id === ctx.controlledId()) ctx.publishPose?.(false);
      return;
    }

    if (cur.phase === "do") {
      actor.moving = false;
      const def = cur.def;
      const step = Math.min(dt, Math.max(0, def.dur - cur.t));
      cur.t += dt;
      const frac = step / def.dur;
      if (cur.type === "social") {
        addNeeds(id, def.me, frac);
        if (L[cur.partnerId]) addNeeds(cur.partnerId, def.them, frac * (cur.kind === "joke" && !cur.success ? 0.2 : 1));
        while (cur.script && cur.script.length && cur.script[0][0] <= cur.t) {
          const [, who, text] = cur.script.shift();
          const speaker = who === "me" ? id : cur.partnerId;
          ctx.say(speaker, text, 2600);
          if (who === "them" && cur.kind === "joke") ctx.actors[cur.partnerId].anim = cur.success ? "laugh" : "think";
          if (speaker === ctx.controlledId()) ctx.publishChat?.(speaker, text);
        }
      } else {
        addNeeds(id, def.effects, frac);
        if (def.sip && s.held) addNeeds(id, SIP_EFFECTS[s.held] || {}, frac);
        if (def.work) s.work += def.work * frac * (0.5 + moodOf(s.needs).score / 100);
        if (def.anim === "rest" && Math.floor(cur.t / 3) !== cur.said) {
          cur.said = Math.floor(cur.t / 3);
          ctx.say(id, "💤 z z z", 1800);
        }
      }
      if (cur.t >= def.dur) completeCurrent(id);
    }
  }

  // "Có ai ở gần không" — tính lại mỗi 0,5s theo từng tầng (thay vì O(n²) mỗi khung hình)
  const nearMap = {};
  let nearTimer = 0;
  function refreshNear() {
    const byFloor = {};
    ids.forEach((id) => {
      const a = ctx.actors[id];
      (byFloor[a.floor] = byFloor[a.floor] || []).push(id);
    });
    Object.values(byFloor).forEach((list) => {
      list.forEach((id) => {
        const a = ctx.actors[id];
        nearMap[id] = list.some((oid) => oid !== id && Math.abs(ctx.actors[oid].x - a.x) < 3.2 && Math.hypot(ctx.actors[oid].x - a.x, ctx.actors[oid].z - a.z) < 3.2);
      });
    });
  }
  function decay(dt) {
    const k = (dt / 60) * speed;
    nearTimer -= dt;
    if (nearTimer <= 0) {
      nearTimer = 0.5;
      refreshNear();
    }
    ids.forEach((id) => {
      const s = L[id];
      const actor = ctx.actors[id];
      const working = actor.seated && s.cur?.def?.work;
      const near = Boolean(nearMap[id]);
      NEEDS.forEach((n) => {
        let r = n.decay;
        if (n.id === "energy" && working) r *= 1.6;
        if (n.id === "fun" && working) r *= 1.4;
        if (n.id === "social" && near) r *= 0.45;
        s.needs[n.id] = Math.max(0, s.needs[n.id] - r * k);
      });
    });
  }

  function lowNeedAlerts() {
    const id = ctx.controlledId();
    const s = L[id];
    if (!s) return;
    NEEDS.forEach((n) => {
      const v = s.needs[n.id];
      if (v < 22 && !s.low[n.id]) {
        s.low[n.id] = true;
        ctx.say(id, LOW_LINES[n.id], 3200);
        ctx.ticker(`${n.icon} ${ctx.getMember(id).name} đang thiếu "${n.label}" — ghé Pantry nạp lại nhé!`);
      } else if (v > 35) {
        s.low[n.id] = false;
      }
    });
  }

  // Tự chủ cho nhân vật AI: trả true nếu đã giao việc
  function autonomyPick(id) {
    const s = L[id];
    if (!s || isBusy(id) || id === ctx.controlledId() || ctx.isRemote(id)) return false;
    const sorted = NEEDS.map((n) => [n.id, s.needs[n.id]]).sort((a, b) => a[1] - b[1]);
    const [needId, val] = sorted[0];
    const member = ctx.getMember(id);
    if (val < 45) {
      const choice = pick(NEED_SOURCES[needId]);
      if (choice === "__talk") {
        const me = ctx.actors[id];
        const free = (o) => o !== id && o !== ctx.controlledId() && !ctx.isRemote(o) && !isBusy(o) && !ctx.actors[o].aiTarget && !ctx.isGuest?.(o) && !ctx.actors[o].rideT;
        const sameFloor = ids.filter((o) => free(o) && ctx.actors[o].floor === me.floor);
        // 75% rủ người cùng tầng, 25% đi sang tầng/phòng khác giao lưu
        const candidates = sameFloor.length && Math.random() < 0.75 ? sameFloor : ids.filter(free);
        if (candidates.length) {
          const partner = pick(candidates);
          queueSocial(id, partner, pick(["talk", "talk", "joke", "compliment", "vent"]));
          queue(id, "work_desk");
          return true;
        }
        queue(id, "dining_chill");
      } else {
        queue(id, choice);
      }
      queue(id, "work_desk");
      return true;
    }
    const actor = ctx.actors[id];
    const atDesk = actor.seated && Math.hypot(actor.x - member.seat.x, actor.z - member.seat.z) < 0.2;
    if (!atDesk && Math.random() < 0.6) {
      queue(id, "work_desk");
      return true;
    }
    if (atDesk && Math.random() < 0.35) {
      queue(id, "work_desk");
      return true;
    }
    return false;
  }

  // ----- Mood bubbles trên đầu -----
  const moodEls = {};
  ids.forEach((id) => {
    const card = ctx.actors[id].fig.labelDiv.querySelector(".bubble-card");
    if (!card) return;
    const span = document.createElement("span");
    span.className = "bubble-mood";
    span.id = `mood3d-${id}`;
    card.appendChild(span);
    moodEls[id] = span;
  });

  function renderMoods() {
    ids.forEach((id) => {
      const s = L[id];
      const el = moodEls[id];
      if (!el) return;
      const m = moodOf(s.needs);
      const icon = s.cur?.def?.icon || (s.cur?.type === "social" ? "💬" : s.cur?.type === "listen" ? "👂" : "");
      const txt = icon ? `${m.emoji}${icon}` : m.emoji;
      if (el._t !== txt) {
        el._t = txt;
        el.textContent = txt;
        el.title = `Tâm trạng: ${m.label}`;
      }
      const al = m.score < 34;
      if (el._a !== al) {
        el._a = al;
        el.classList.toggle("alert", al);
      }
    });
  }

  // ----- HUD -----
  const hud = document.createElement("div");
  hud.className = "needs-panel";
  hud.id = "needsPanel";
  hud.innerHTML = `
    <div class="needs-head">
      <span class="needs-mood" id="needsMood">🙂</span>
      <div class="needs-who"><strong id="needsName">—</strong><small id="needsMoodLabel">—</small></div>
      <button type="button" class="needs-toggle" id="needsToggle" title="Thu gọn / mở rộng">–</button>
    </div>
    <div class="needs-body" id="needsBody">
      <div class="needs-bars" id="needsBars"></div>
      <div class="needs-now" id="needsNow">Đang rảnh</div>
      <div class="needs-queue" id="needsQueue"></div>
      <div class="needs-emotes" id="needsEmotes"></div>
      <div class="needs-foot">
        <span>💼 <b id="needsWork">0</b> điểm làm việc</span>
        <span class="needs-speed">⏱ <button type="button" data-speed="1">x1</button><button type="button" data-speed="4">x4</button></span>
      </div>
    </div>`;
  ctx.hudParent.appendChild(hud);
  const $ = (sel) => hud.querySelector(sel);
  $("#needsBars").innerHTML = NEEDS.map((n) => `
    <div class="need-row" title="${n.label}">
      <span class="need-ico">${n.icon}</span>
      <span class="need-label">${n.label}</span>
      <div class="need-track"><div class="need-fill" id="needFill-${n.id}" style="background:${n.color}"></div></div>
    </div>`).join("");
  $("#needsEmotes").innerHTML = EMOTES.map((e) => `<button type="button" class="emote-btn" data-act="${e}" title="${ACTIVITIES[e].label}">${ACTIVITIES[e].icon}</button>`).join("") +
    `<button type="button" class="emote-btn work" data-act="work_desk" title="Về bàn làm việc tập trung">💻</button>`;
  $("#needsEmotes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    queue(ctx.controlledId(), b.dataset.act);
  });
  $("#needsQueue").addEventListener("click", (e) => {
    const b = e.target.closest("[data-qi]");
    if (!b) return;
    cancel(ctx.controlledId(), Number(b.dataset.qi));
  });
  $("#needsToggle").addEventListener("click", () => {
    hud.classList.toggle("collapsed");
    $("#needsToggle").textContent = hud.classList.contains("collapsed") ? "+" : "–";
  });
  hud.querySelectorAll("[data-speed]").forEach((b) => {
    b.addEventListener("click", () => {
      speed = Number(b.dataset.speed);
      renderHud();
      ctx.ticker(speed > 1 ? "⏩ Tua nhanh x4: nhu cầu giảm nhanh hơn, cả phòng hoạt động sôi nổi hơn!" : "⏱ Nhịp thời gian bình thường.");
    });
  });

  function labelOf(item) {
    if (item.act.startsWith("social:")) {
      const pm = ctx.getMember(item.partnerId);
      return { icon: SOCIALS[item.kind].label.split(" ")[0], text: `${SOCIALS[item.kind].label.split(" ").slice(1).join(" ")} với ${pm?.name || ""}` };
    }
    const d = ACTIVITIES[item.act];
    return { icon: d?.icon || "•", text: d?.label || item.act };
  }

  function renderHud() {
    const id = ctx.controlledId();
    const s = L[id];
    const m = ctx.getMember(id);
    if (!s || !m) return;
    const mood = moodOf(s.needs);
    $("#needsMood").textContent = mood.emoji;
    $("#needsName").textContent = m.name;
    $("#needsMoodLabel").textContent = `${mood.label} • ${mood.score}/100`;
    $("#needsMoodLabel").style.color = mood.color;
    NEEDS.forEach((n) => {
      const f = $(`#needFill-${n.id}`);
      const v = s.needs[n.id];
      f.style.width = `${v.toFixed(1)}%`;
      f.parentElement.parentElement.classList.toggle("low", v < 22);
    });
    let now = "😌 Đang rảnh — bấm vào đồ vật hoặc đồng nghiệp để tương tác";
    if (s.cur) {
      if (s.cur.type === "listen") now = "👂 Đang nghe đồng nghiệp nói chuyện";
      else {
        const lb = s.cur.type === "social" ? labelOf({ act: "social:", kind: s.cur.kind, partnerId: s.cur.partnerId }) : { icon: s.cur.def.icon, text: s.cur.def.label };
        const hasPct = s.cur.phase === "do" && s.cur.def.dur;
        const pct = hasPct ? Math.min(100, Math.round((s.cur.t / s.cur.def.dur) * 100)) : 0;
        now = `${lb.icon} ${s.cur.phase === "walk" ? "Đang đi tới: " : ""}${lb.text}${hasPct ? ` — ${pct}%` : ""}`;
      }
    }
    $("#needsNow").textContent = now;
    const items = [];
    if (s.cur && s.cur.type !== "listen") {
      const lb = s.cur.type === "social" ? labelOf({ act: "social:", kind: s.cur.kind, partnerId: s.cur.partnerId }) : { icon: s.cur.def.icon, text: s.cur.def.label };
      items.push(`<button type="button" class="q-chip active" data-qi="0" title="Hủy: ${lb.text}">${lb.icon}<i>✕</i></button>`);
    }
    s.queue.forEach((it, i) => {
      const lb = labelOf(it);
      items.push(`<button type="button" class="q-chip" data-qi="${i + 1}" title="Hủy: ${lb.text}">${lb.icon}<i>✕</i></button>`);
    });
    $("#needsQueue").innerHTML = items.length ? `<span class="q-title">Hàng đợi:</span>${items.join("")}` : "";
    $("#needsWork").textContent = Math.round(s.work);
    hud.querySelectorAll("[data-speed]").forEach((b) => b.classList.toggle("active", Number(b.dataset.speed) === speed));
  }

  // ----- Drawer card -----
  function renderDrawerCard(container, memberId) {
    const s = L[memberId];
    if (!s || !container) return;
    const mood = moodOf(s.needs);
    const me = ctx.controlledId();
    let relHtml = "";
    if (memberId !== me) {
      const r = getRel(me, memberId);
      const lv = relLevel(r);
      relHtml = `<div class="rel-row"><span>${lv.icon} Quan hệ với ${ctx.getMember(me).name}: <b>${lv.label}</b></span><div class="need-track"><div class="need-fill" style="width:${r}%;background:#ec4899"></div></div></div>`;
    } else {
      const top = ids.filter((o) => o !== me).map((o) => [o, getRel(me, o)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      relHtml = `<div class="rel-row"><span>💞 Thân nhất: ${top.map(([o, v]) => `${ctx.getMember(o).name} (${Math.round(v)})`).join(", ")}</span></div>`;
    }
    const doing = s.cur ? (s.cur.type === "social" ? "💬 Đang trò chuyện" : s.cur.type === "listen" ? "👂 Đang nghe" : `${s.cur.def.icon} ${s.cur.def.label}`) : "😌 Đang rảnh";
    container.innerHTML = `
      <div class="card-label-row"><span class="card-label">Tâm trạng & nhu cầu</span><span class="mood-chip" style="background:${mood.color}">${mood.emoji} ${mood.label}</span></div>
      <div class="needs-mini">${NEEDS.map((n) => `<div class="need-row"><span class="need-ico">${n.icon}</span><span class="need-label">${n.label}</span><div class="need-track"><div class="need-fill" style="width:${s.needs[n.id].toFixed(0)}%;background:${n.color}"></div></div></div>`).join("")}</div>
      <div class="drawer-doing">${doing} • 💼 ${Math.round(s.work)} điểm</div>
      ${relHtml}`;
  }

  function update(dt, elapsed) {
    decay(dt);
    ids.forEach((id) => {
      if (ctx.isRemote(id) && id !== ctx.controlledId()) return;
      updateActor(id, dt, elapsed);
    });
    hudTimer -= dt;
    if (hudTimer <= 0) {
      hudTimer = 0.25;
      renderHud();
      renderMoods();
      lowNeedAlerts();
    }
    saveTimer += dt;
    if (saveTimer > 5) {
      saveTimer = 0;
      save();
    }
  }

  // Ai đang chơi ở danh sách chỗ (cho bóng/cầu bay qua lại)
  function playersAt(key) {
    const out = [];
    Object.entries(reserved).forEach(([k, id]) => {
      if (!k.startsWith(key) || !/^\d+$/.test(k.slice(key.length))) return;
      const cur = L[id]?.cur;
      if (cur && cur.phase === "do" && cur.def?.spots === key) out.push(id);
    });
    return out;
  }

  return {
    update,
    playersAt,
    isBusy,
    queue,
    queueSocial,
    cancel,
    autonomyPick,
    setHeld,
    getHeld: (id) => L[id]?.held || null,
    heldLabel: (id) => HELD_LABEL[L[id]?.held] || "",
    getRel,
    relLevel,
    boost: (id, eff, scale = 1) => { if (L[id]) addNeeds(id, eff, scale); },
    mood: (id) => moodOf(L[id].needs),
    renderDrawerCard,
    renderHud
  };
}

// ===== Hoạt ảnh tay chân cho từng hành động =====
export function applyActionAnim(actor, elapsed) {
  const f = actor.fig;
  const an = actor.anim;
  const head = f.headGroup;
  head.rotation.set(0, 0, 0);
  f.body.rotation.set(0, 0, 0);
  f.leftArmPivot.rotation.z = 0;
  if (!an || actor.moving || actor.waveTimer > 0) return;
  const t = elapsed;
  const ph = actor.walkPhase || 0;
  const L = f.leftArmPivot.rotation;
  const R = f.rightArmPivot.rotation;
  const sitLegs = () => {
    f.body.position.y = 0.12;
    f.leftLegPivot.rotation.x = -1.35;
    f.rightLegPivot.rotation.x = -1.35;
  };
  const standLegs = () => {
    f.body.position.y = 0;
    f.leftLegPivot.rotation.x = 0;
    f.rightLegPivot.rotation.x = 0;
  };
  switch (an) {
    case "type":
      head.rotation.x = 0.08 + Math.sin(t * 1.3 + ph) * 0.04;
      break;
    case "drink": {
      if (actor.seated) sitLegs(); else standLegs();
      const c = (t * 0.9 + ph) % 2.2;
      const up = c < 1.3 ? Math.sin((c / 1.3) * Math.PI) : 0;
      R.x = -1.1 - up * 1.25;
      R.z = -up * 0.4;
      L.x = -0.15;
      head.rotation.x = -up * 0.22;
      break;
    }
    case "eat": {
      sitLegs();
      const up = Math.max(0, Math.sin(t * 3 + ph));
      R.x = -1.0 - up * 1.1;
      R.z = -up * 0.35;
      L.x = -1.0;
      head.rotation.x = 0.12 - up * 0.1;
      break;
    }
    case "make":
    case "cook":
    case "wash": {
      standLegs();
      const sp = an === "wash" ? 11 : an === "cook" ? 5 : 7;
      L.x = -1.25 + Math.sin(t * sp) * 0.12;
      R.x = -1.25 + Math.cos(t * sp) * 0.12;
      f.leftArmPivot.rotation.z = 0.12 + Math.sin(t * sp * 0.5) * (an === "cook" ? 0.05 : 0.14);
      R.z = -0.12 - (an === "cook" ? Math.sin(t * sp) * 0.3 : Math.sin(t * sp * 0.5) * 0.14);
      head.rotation.x = 0.28;
      f.body.position.y = Math.abs(Math.sin(t * 2)) * 0.02;
      break;
    }
    case "reach":
      standLegs();
      R.x = -1.55 + Math.sin(t * 2) * 0.1;
      L.x = -0.6;
      f.body.rotation.x = 0.1;
      head.rotation.x = 0.12;
      head.rotation.y = Math.sin(t * 1.4) * 0.35;
      break;
    case "wait":
      standLegs();
      L.x = -0.95;
      f.leftArmPivot.rotation.z = 0.55;
      R.x = -0.95;
      R.z = -0.55;
      f.rightLegPivot.rotation.x = -Math.max(0, Math.sin(t * 7)) * 0.18;
      head.rotation.y = Math.sin(t * 0.9) * 0.3;
      break;
    case "rest":
      f.body.position.y = 0.1;
      f.leftLegPivot.rotation.x = -1.45;
      f.rightLegPivot.rotation.x = -1.45;
      L.x = -0.25;
      R.x = -0.25;
      R.z = 0;
      f.body.rotation.x = -0.22;
      head.rotation.z = 0.32 + Math.sin(t * 0.8) * 0.03;
      head.rotation.x = -0.08;
      break;
    case "phone":
      if (actor.seated) sitLegs(); else standLegs();
      R.x = -1.45 + Math.sin(t * 9) * 0.03;
      R.z = -0.32;
      L.x = -1.2;
      f.leftArmPivot.rotation.z = 0.3;
      head.rotation.x = 0.3;
      break;
    case "call":
      standLegs();
      R.x = -2.55;
      R.z = -0.55;
      L.x = -0.2 + Math.sin(t * 2.4) * 0.3;
      head.rotation.z = -0.12;
      head.rotation.y = Math.sin(t * 0.7) * 0.4;
      f.body.rotation.y = Math.sin(t * 0.5) * 0.4;
      break;
    case "talk":
      if (actor.seated) sitLegs();
      L.x = -0.6 + Math.sin(t * 3.1 + ph) * 0.45;
      R.x = -0.7 + Math.sin(t * 2.6 + ph + 1) * 0.5;
      R.z = 0.2 * Math.sin(t * 2);
      head.rotation.y = Math.sin(t * 1.7) * 0.2;
      head.rotation.x = Math.sin(t * 4) * 0.05;
      break;
    case "listen":
      head.rotation.x = 0.06 + Math.max(0, Math.sin(t * 2.5)) * 0.14;
      if (!actor.seated) {
        L.x = -0.15;
        R.x = -0.15;
      }
      break;
    case "laugh":
      f.body.position.y = (actor.seated ? 0.12 : 0) + Math.abs(Math.sin(t * 14)) * 0.06;
      head.rotation.x = -0.32;
      L.x = -0.7;
      R.x = -0.7;
      f.leftArmPivot.rotation.z = 0.35;
      R.z = -0.35;
      break;
    case "dance":
      f.body.position.y = Math.abs(Math.sin(t * 8)) * 0.18;
      f.body.rotation.y = Math.sin(t * 4) * 0.5;
      L.x = -2.6 + Math.sin(t * 8) * 0.4;
      R.x = -2.6 + Math.cos(t * 8) * 0.4;
      f.leftArmPivot.rotation.z = -0.3;
      R.z = 0.3;
      f.leftLegPivot.rotation.x = Math.sin(t * 8) * 0.4;
      f.rightLegPivot.rotation.x = -Math.sin(t * 8) * 0.4;
      break;
    case "stretch":
      standLegs();
      L.x = -3.0;
      R.x = -3.0;
      f.leftArmPivot.rotation.z = -0.25;
      R.z = 0.25;
      f.body.position.y = 0.04 + Math.sin(t * 2) * 0.03;
      head.rotation.x = -0.2;
      break;
    case "think":
      R.x = -2.2;
      R.z = -0.55;
      L.x = -0.7;
      f.leftArmPivot.rotation.z = 0.4;
      head.rotation.z = 0.15;
      head.rotation.x = -0.1;
      break;
    case "cheer": {
      // Nâng ly "1-2-3 dô"
      if (actor.seated) sitLegs(); else standLegs();
      const up = Math.abs(Math.sin(t * 5 + ph));
      R.x = -2.3 - up * 0.5;
      R.z = -0.15;
      L.x = -0.9 + up * 0.3;
      f.body.position.y = (actor.seated ? 0.12 : 0) + up * 0.05;
      head.rotation.x = -0.18;
      break;
    }
    case "chug": {
      // Đồng khởi: ngửa cổ uống cạn
      if (actor.seated) sitLegs(); else standLegs();
      R.x = -2.45;
      R.z = -0.45;
      L.x = -0.3;
      f.leftArmPivot.rotation.z = 0.5;
      head.rotation.x = -0.55 + Math.sin(t * 6) * 0.04;
      f.body.rotation.x = -0.12;
      break;
    }
    case "smoke": {
      standLegs();
      const c = (t * 0.6 + ph) % 3;
      const up = c < 1.2 ? Math.sin((c / 1.2) * Math.PI) : 0;
      R.x = -0.5 - up * 1.6;
      R.z = -up * 0.55;
      L.x = -0.9;
      f.leftArmPivot.rotation.z = 0.6;
      head.rotation.y = Math.sin(t * 0.5 + ph) * 0.3;
      head.rotation.x = -up * 0.15;
      break;
    }
    case "sing": {
      standLegs();
      R.x = -2.25 + Math.sin(t * 3) * 0.08;
      R.z = -0.5;
      L.x = -1.2 + Math.sin(t * 2.2 + ph) * 0.9;
      f.leftArmPivot.rotation.z = 0.2 + Math.sin(t * 2.2) * 0.3;
      f.body.rotation.y = Math.sin(t * 2) * 0.25;
      f.body.position.y = Math.abs(Math.sin(t * 4)) * 0.05;
      head.rotation.x = -0.12 + Math.sin(t * 4) * 0.06;
      head.rotation.z = Math.sin(t * 2) * 0.1;
      break;
    }
    case "cue": {
      // Cúi người đẩy cơ
      standLegs();
      const stroke = Math.sin(t * 2.4 + ph);
      f.body.rotation.x = 0.42;
      R.x = -1.3 + stroke * 0.25;
      L.x = -1.45;
      f.leftArmPivot.rotation.z = 0.25;
      head.rotation.x = -0.3;
      break;
    }
    case "watch":
      if (actor.seated) sitLegs(); else standLegs();
      head.rotation.y = Math.sin(t * 0.8 + ph) * 0.15;
      L.x = -0.5 + Math.max(0, Math.sin(t * 6 + ph)) * -1.6;
      R.x = -0.5 + Math.max(0, Math.sin(t * 6 + ph + 0.4)) * -1.6;
      break;
    case "kick": {
      standLegs();
      const c = Math.sin(t * 7 + ph);
      f.leftLegPivot.rotation.x = c * 0.6;
      f.rightLegPivot.rotation.x = -c * 0.6 + Math.max(0, Math.sin(t * 2.3 + ph)) * -0.9;
      L.x = -c * 0.7;
      R.x = c * 0.7;
      f.body.position.y = Math.abs(c) * 0.08;
      break;
    }
    case "run": {
      standLegs();
      const c = Math.sin(t * 11 + ph);
      f.leftLegPivot.rotation.x = c * 0.7;
      f.rightLegPivot.rotation.x = -c * 0.7;
      L.x = -c * 0.8;
      R.x = c * 0.8;
      f.body.position.y = Math.abs(c) * 0.1;
      break;
    }
    case "swing": {
      standLegs();
      const c = (t * 1.4 + ph) % 1.6;
      const hit = c < 0.5 ? Math.sin((c / 0.5) * Math.PI) : 0;
      R.x = -1.2 - hit * 1.4;
      R.z = -0.4 + hit * 0.9;
      L.x = -0.5;
      f.body.rotation.y = hit * 0.4;
      f.body.position.y = Math.abs(Math.sin(t * 5 + ph)) * 0.05;
      break;
    }
    case "lift": {
      if (actor.seated) sitLegs(); else standLegs();
      const up = (Math.sin(t * 2.4 + ph) + 1) / 2;
      L.x = -1.6 - up * 1.2;
      R.x = -1.6 - up * 1.2;
      head.rotation.x = -0.15;
      break;
    }
    case "highfive":
      R.x = -2.8;
      R.z = 0.1;
      f.body.position.y = Math.abs(Math.sin(t * 10)) * 0.08;
      break;
    default:
      break;
  }
}
