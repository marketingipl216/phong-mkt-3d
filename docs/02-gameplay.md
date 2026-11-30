# 02 — Gameplay đề xuất cho phòng MKT IPL

> Trạng thái: **đề xuất, chưa code**. Mọi con số (XP, ngưỡng level, phần thưởng) là giá trị khởi điểm, đặt trong `js/game/rules.js` để Trí chỉnh mà không phải sửa logic.

---

## 1. Nguyên tắc thiết kế (và các bẫy cần tránh)

Gamification trong công việc thất bại theo 3 kiểu quen thuộc. Thiết kế dưới đây cố tình chặn cả 3:

| Bẫy | Biểu hiện | Cách chặn |
|---|---|---|
| **Cày số lượng** | Chia 1 việc thành 10 task nhỏ để lấy XP | XP theo **kích cỡ** (S/M/L/XL) do Leader chốt, không theo số thẻ; trần XP/ngày |
| **Tự chấm điểm** | Tự kéo sang Done là có XP | Thêm cột **Review**; XP chỉ tính khi Leader (hoặc người được ủy quyền) duyệt sang Done |
| **Bảng xếp hạng cá nhân gây ganh đua** | CSKH (việc nhiều, nhỏ) luôn thua Media (việc ít, to) hoặc ngược lại; người xếp cuối nản | Bảng chính là **theo team và cả phòng**; xếp hạng cá nhân chỉ hiện cho chính người đó + Leader. Mỗi team có hệ số riêng để cân bằng |

Thêm 1 nguyên tắc: **game phải phục vụ quy trình, không thay quy trình.** Nếu sau 2 tuần mọi người chỉ mở board để cập nhật cho có, tức là thiết kế sai, cần cắt bớt chứ không thêm luật.

---

## 2. Board: 4 cột thay vì 3

Bạn muốn To do – Doing – Done. Tôi đề xuất **To do → Doing → Review → Done**. Lý do: nếu không có bước duyệt, XP do mỗi người tự cấp cho mình, và Trí mất điểm kiểm soát chất lượng. Nếu muốn giữ đúng 3 cột, có thể ẩn Review thành 1 nhãn "⏳ chờ duyệt" trên thẻ Done; logic như nhau.

| Chuyển cột | Ai được làm | Điều kiện | Sự kiện game |
|---|---|---|---|
| (tạo) → To do | Leader giao, hoặc thành viên tự tạo | Có team, assignee, size, due | Agent gắn checklist mẫu |
| To do → Doing | Assignee | Tối đa **3 thẻ Doing/người** (WIP limit) | Nhân vật 3D đổi trạng thái "Tập trung sâu" |
| Doing → Review | Assignee | Checklist bắt buộc đã tick hết | Bong bóng 3D "📤 Gửi duyệt" trên đầu |
| Review → Done | Leader (hoặc trưởng nhóm được ủy quyền) | — | **+XP**, hiệu ứng 3D, cộng vào Boss |
| Review → Doing | Leader | Kèm 1 dòng góp ý | Không trừ XP, nhưng mất thưởng "Một phát ăn ngay" |

WIP limit 3 là chủ ý: nó buộc mọi người làm xong rồi mới nhận tiếp, thay vì kéo hết sang Doing cho đẹp.

**Ủy quyền duyệt** (để Trí không thành nút cổ chai): Dương duyệt task SEO size S/M, Việt duyệt task CSKH size S/M. Size L/XL và mọi task Media luôn do Trí duyệt. Có thể đổi trong `rules.js`.

---

## 3. Điểm kinh nghiệm (XP)

### 3.1 XP gốc theo size
| Size | Ý nghĩa | XP gốc | Ví dụ |
|---|---|---|---|
| S | < 1 giờ | 10 | Trả lời 1 review Google, sửa 1 thẻ meta |
| M | ½ ngày | 30 | 1 bài blog 1.500 chữ, 1 bộ 5 banner |
| L | 1–2 ngày | 70 | Audit kỹ thuật 1 site, video 60s hoàn chỉnh |
| XL | > 2 ngày | 150 | Landing page chiến dịch, bộ quy trình mới |

Leader chốt size khi giao. Nếu thành viên tự tạo task, size mặc định S và Leader có thể nâng khi duyệt.

### 3.2 Hệ số cộng thêm (nhân, tối đa ×1,6)
| Điều kiện | Hệ số |
|---|---|
| Xong **trước** hạn ≥ 1 ngày | ×1,2 |
| Đúng hạn | ×1,0 |
| Trễ hạn 1–2 ngày | ×0,8 |
| Trễ > 2 ngày | ×0,5 |
| Duyệt ngay lần đầu, không bị trả lại ("Một phát ăn ngay") | ×1,1 |
| Priority `urgent` | ×1,2 |
| **Combo liên team** (task có helper từ team khác) | ×1,2 cho cả assignee và helper |

### 3.3 Trần và cân bằng
- **Trần 200 XP/người/ngày.** Chặn cày, đồng thời không ai bị ép làm thêm giờ để đuổi điểm.
- **Hệ số team** (khởi điểm, chỉnh sau 2 tuần theo dữ liệu thật): SEO ×1,0 · Media ×1,0 · CSKH ×1,15. CSKH có nhiều việc nhỏ lặt vặt (trả lời khách) khó đóng thành task; hệ số này bù lại. Đây là phỏng đoán, cần dữ liệu thực để chỉnh.

### 3.4 Level
`XP cần cho level n = 100 × n^1,5` (làm tròn). Level 2 cần 283 XP, level 5 ≈ 1.118, level 10 ≈ 3.162. Một người làm đều ~100 XP/ngày lên level 5 sau khoảng 2 tuần, level 10 sau khoảng 1,5 tháng.

Danh hiệu gắn theo level, hiện ngay trên đầu nhân vật 3D:

| Level | SEO | Media | CSKH |
|---|---|---|---|
| 1–4 | Crawler | Phác thảo | Tổng đài viên |
| 5–9 | Ranker | Designer | Người giữ lửa |
| 10–14 | Top 3 Hunter | Art Director | Chuyên gia hài lòng |
| 15+ | SERP Lord | Creative Legend | Huyền thoại 5★ |

Leader Trí không cày level; Trí có chỉ số riêng "Tốc độ duyệt" (thời gian trung bình 1 thẻ nằm ở Review). Lý do: Leader cũng phải được đo, và chỉ số đáng đo nhất của Leader trong board này là có làm tắc team không.

---

## 4. Các vòng chơi

### 4.1 Vòng ngày: Streak và Daily Stand-up
- **Streak**: mỗi ngày làm việc (T2–T6) có ít nhất 1 task được duyệt Done → +1 ngày streak. Bỏ 1 ngày thì về 0, nhưng mỗi tuần có **1 "khiên"** tự dùng (ốm, nghỉ phép không bị phạt). Thứ 7, CN không tính.
- Streak 5 / 10 / 20 ngày → badge 🔥 / 🔥🔥 / 🔥🔥🔥 hiện cạnh tên.
- Nút **📢 Họp nhanh** sẵn có được nâng cấp: mỗi nhân vật đứng giữa phòng đọc to (bong bóng 3D) "Hôm qua xong X, hôm nay làm Y, đang kẹt Z", lấy tự động từ board. Thẻ "kẹt" hiện màu đỏ cho Trí thấy ngay.

### 4.2 Vòng tuần: Boss Raid (mục tiêu chung cả phòng)
- Thứ 2, Trí đặt **Boss tuần** = mục tiêu chung, ví dụ "Quái vật Tụt Traffic" với **HP = tổng XP mục tiêu cả phòng** (gợi ý khởi điểm: 2.000 HP).
- Mỗi XP được duyệt là 1 sát thương. Thanh máu Boss hiện ở POI "KPI Team" (standee) và trên toolbar.
- Hạ Boss trước 17h thứ 6 → cả phòng nhận badge tuần + mở khóa 1 vật trang trí 3D cho phòng (cây xanh, đèn, poster…). Đây là phần thưởng chung, **không ai bị bỏ lại**.
- Không hạ được: Boss "chạy thoát", không phạt. Trí xem lại HP có đặt quá cao không.

### 4.3 Vòng tháng: Mùa giải
- Mỗi tháng 1 mùa. Cuối mùa chốt snapshot vào `game/seasons/{yyyy-mm}`, XP mùa về 0 nhưng **level và badge giữ nguyên**.
- Ba giải cuối mùa: 🏆 **Team của tháng** (XP trung bình/người sau hệ số), 🤝 **Nhân vật đồng đội** (nhận nhiều kudos nhất), ⚡ **Ổn định nhất** (streak dài nhất). Giải cá nhân không dựa trên tổng XP để tránh bẫy ganh đua.
- Cúp hiện lên **Kệ thành tích** 3D (POI `trophies` đã có sẵn), có tên người/team và tháng.

### 4.4 Kudos (ghi nhận đồng đội)
- Mỗi người có **3 kudos/ngày** để tặng người khác, gắn vào 1 task cụ thể ("Cảm ơn Nữ làm banner kịp cho bài của Thảo").
- Kudos không ra XP cho người tặng; người nhận được +5 XP/kudo (tính vào trần ngày).
- Trong phòng 3D: đi lại gần đồng nghiệp, bấm **E → 💖 Kudos**, nhân vật quay mặt vào nhau, có hiệu ứng tim bay. Tận dụng `faceEachOther()` và `triggerReaction3D()` sẵn có.

---

## 5. Gắn game vào phòng 3D (thứ khiến bản này khác Trello)

| Hành động trên board | Phản hồi trong phòng 3D |
|---|---|
| Kéo thẻ sang Doing | Nhân vật tự về bàn, trạng thái "Tập trung sâu", màn hình bật sáng |
| Gửi Review | Bong bóng "📤" + 1 tờ giấy nhỏ bay tới bàn Trí |
| Được duyệt Done | Pháo giấy trên đầu, "+70 XP" bay lên, nếu lên level thì cả phòng thấy |
| Thẻ trễ hạn | Đồng hồ đỏ nhỏ lơ lửng trên bàn người đó (không công khai tên trên bảng chung) |
| Boss bị hạ | Robot IPL nhảy múa, ticker chạy chữ toàn phòng |
| Bấm E vào bàn team | Mở **Agent của team** (xem `03-agent-workflow.md`) |
| Bấm E vào IPL Bot | Mở **Agent Leader**: báo cáo tổng, cảnh báo, đề xuất phân việc |

Phần thưởng vật trang trí 3D (mở khóa khi hạ Boss) nên làm theo danh sách cố định 10–12 món trong `rules.js`, bật/tắt bằng cờ `unlocked`. Không cần cửa hàng hay tiền ảo ở giai đoạn 1, vì thêm 1 nền kinh tế là thêm cả 1 hệ thống cần cân bằng.

---

## 6. Huy hiệu (badge) khởi điểm

| Badge | Điều kiện | Team |
|---|---|---|
| 🕷️ Bug Hunter | 10 task kỹ thuật SEO (template `seo.fix-*`) Done | SEO |
| ✍️ Ngòi bút vàng | 20 bài viết Done, không bị trả lại lần nào | SEO |
| 🎨 Pixel Perfect | 15 task design duyệt ngay lần đầu | Media |
| 🎬 Viral | 1 video đạt ngưỡng view do Trí nhập | Media |
| ⚡ Phản hồi thần tốc | 30 ticket CSKH xử lý trong SLA | CSKH |
| 🌟 5 sao | 10 review 5★ được ghi nhận | CSKH |
| 🤝 Cầu nối | 5 combo liên team | Tất cả |
| 🧹 Dọn kho | Không còn thẻ trễ hạn 5 ngày liền | Tất cả |

Badge "Viral" và "5 sao" dựa trên số liệu ngoài (view, review), giai đoạn 1 Trí nhập tay khi duyệt. Tự động hóa phải đợi kết nối API Facebook/Google, không nằm trong phạm vi web tĩnh.

---

## 7. Đo xem game có hiệu quả không

Sau 4 tuần, xem 4 chỉ số (Agent Leader tự tổng hợp):
1. **Tỷ lệ task trễ hạn** giảm hay tăng.
2. **Thời gian trung bình To do → Done** theo size.
3. **Số task bị trả lại từ Review**: tăng mạnh nghĩa là mọi người đang vội để lấy XP.
4. **Số người cập nhật board mỗi ngày**: dưới 6/8 người nghĩa là board đang thành gánh nặng.

Nếu (3) tăng hoặc (4) giảm: cắt bớt luật, hạ hệ số, chứ đừng thêm phần thưởng.
