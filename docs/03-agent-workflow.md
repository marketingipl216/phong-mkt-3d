# 03 — Mỗi agent cần gì để hoàn thiện quy trình

> Trạng thái: **đề xuất, chưa code**.
> Giả định về hoạt động IPL lấy từ code hiện tại (website + SEO, Fanpage, Zalo OA, hotline, livestream Chợ Tech bán thiết bị IT & giải pháp doanh nghiệp). Chỗ nào là phỏng đoán tôi ghi rõ. **KPI là con số khởi điểm**, Trí cần thay bằng số thật của IPL.

---

## 0. "Agent" ở đây nghĩa là gì

Có 2 cách hiểu, và chúng khác nhau rất nhiều về chi phí:

| | Agent quy trình (giai đoạn 1) | Agent AI (giai đoạn 2) |
|---|---|---|
| Bản chất | Bộ luật + template chạy trong trình duyệt | Gọi mô hình ngôn ngữ qua `api/agent.js` |
| Làm được | Sinh task từ template, gắn checklist, nhắc hạn, chặn chuyển cột sai, tổng hợp báo cáo, gợi ý người nhận việc | Viết brief, gợi ý outline bài, gợi ý caption, tóm tắt feedback khách, soạn câu trả lời mẫu |
| Chi phí | 0 | Tiền API theo lượt + cần serverless function |
| Chạy bằng `.bat` local | Có | Không, cần `npx vercel dev` |

**Đề xuất:** làm giai đoạn 1 cho cả 4 agent trước. Phần lớn giá trị nằm ở **quy trình chuẩn hóa** (template + checklist + KPI), không nằm ở AI. Có quy trình rồi, AI chỉ là lớp tăng tốc gắn vào từng bước.

### Cấu trúc 1 agent trong code
Mỗi file `js/agents/*.agent.js` export 1 object cùng dạng:

```js
export default {
  id: "seo",
  name: "SEO Agent",
  team: "seo",
  members: ["duong", "thao", "mai"],
  poi: { x: -4, z: -8, radius: 3 },        // bấm E gần bàn SEO để mở
  inputs: [...],                            // dữ liệu cần (mục "Input" bên dưới)
  templates: [ { id, title, size, owner, checklist:[...], next:[...] } ],
  kpis: [ { id, label, target, unit, source: "board"|"manual" } ],
  rules: [ { when: "task.overdue", do: "warn" }, ... ],   // luật tự động
  commands: [ { id: "weekly-report", label: "📊 Báo cáo tuần", run(ctx) {...} } ],
  ai: [ { id: "outline", label: "Gợi ý outline", prompt: "..." } ]  // giai đoạn 2
};
```

`templates[].next` là chìa khóa của workflow: khi 1 task Done, agent tự **đề xuất** (không tự tạo) task kế tiếp cho đúng người, kể cả sang team khác. Trí hoặc assignee bấm "Tạo" mới thành task thật.

---

## 1. Agent Leader (Trí) — Điều phối

**Vai trò:** không làm thay ai, chỉ giữ nhịp: giao việc, duyệt, phát hiện tắc nghẽn, báo cáo.
**Vị trí 3D:** IPL Bot (robot góc phòng) + bàn Trí.

### Input cần có
- Mục tiêu tháng/tuần của phòng (Trí nhập: ví dụ "traffic organic +10%", "ra 2 video sản phẩm/tuần").
- Lịch chiến dịch/sự kiện (khai trương, khuyến mãi, livestream Chợ Tech).
- Toàn bộ board (tự có).
- Ngày nghỉ của thành viên (để không giao việc vào ngày nghỉ, tính khiên streak).

### Workflow
```
Thứ 2 sáng   Đặt mục tiêu tuần + Boss HP ─► Agent đề xuất phân việc theo tải hiện tại
Hằng ngày    9h: tóm tắt "ai đang kẹt, thẻ nào sắp trễ"   17h: nhắc thẻ đang chờ Review
Thứ 6 chiều  Báo cáo tuần tự động ─► Trí thêm nhận xét ─► chốt Boss
Cuối tháng   Chốt mùa giải, archive task cũ, xem 4 chỉ số sức khỏe game (02-gameplay §7)
```

### Luật tự động
- Thẻ nằm ở **Review > 24 giờ** → nhắc Trí (bong bóng trên đầu Trí + chấm đỏ trên IPL Bot).
- Một người có **> 3 thẻ Doing** hoặc **> 2 thẻ trễ** → cảnh báo quá tải, gợi ý chuyển bớt.
- Team không có thẻ Done nào 2 ngày liền → gợi ý Trí hỏi thăm.
- Khi giao việc: agent hiện tải hiện tại của từng người (số thẻ Doing + tổng size To do) để Trí chọn người.

### Checklist duyệt (Trí dùng khi kéo Review → Done)
- [ ] Đúng yêu cầu ghi trong mô tả
- [ ] Có link sản phẩm cuối (bài, file thiết kế, video, ticket)
- [ ] Size đã đúng với công sức thực tế (sửa nếu cần trước khi duyệt)

### KPI của Leader
| KPI | Mục tiêu khởi điểm | Nguồn |
|---|---|---|
| Thời gian trung bình ở Review | < 12 giờ làm việc | board |
| Tỷ lệ task trễ hạn toàn phòng | < 15% | board |
| Boss tuần bị hạ | ≥ 3/4 tuần | board |
| Mục tiêu tháng (traffic, lead…) | Trí nhập | manual |

### Công cụ
Board (có sẵn), Google Sheets báo cáo (giai đoạn 2 có thể xuất CSV), lịch chung.

### AI (giai đoạn 2)
- Viết báo cáo tuần dạng văn bản từ dữ liệu board.
- Gợi ý chia 1 mục tiêu lớn thành 5–10 task có size và người nhận.

---

## 2. SEO Agent — Dương (Technical), Thảo + Mai (Content)

**Vị trí 3D:** bàn SEO (Dương, Thảo + Mai).

### Input cần có
- Danh sách website/landing page IPL đang quản lý.
- **Bộ từ khóa mục tiêu** theo nhóm dịch vụ/sản phẩm (file Sheets): từ khóa chính, phụ, URL đích, thứ hạng hiện tại.
- Quyền truy cập Google Search Console, GA4 (Dương).
- Guideline viết bài: giọng văn IPL, quy tắc SEO onpage (key chính ở H1, trong ~180 ký tự đầu sapo, H2 đầu tiên và kết luận), độ dài theo loại bài.
- Feedback khách từ CSKH Agent (nguồn chủ đề bài viết, xem §5).

### Workflow chính

**Luồng A: Bài viết SEO (Thảo/Mai)**
```
Chọn từ khóa ─► Brief (outline + search intent) ─► Viết ─► Dương check onpage
   ─► [Media: ảnh minh họa/banner] ─► Đăng ─► Index request ─► Theo dõi thứ hạng 30 ngày
```

**Luồng B: Technical SEO (Dương)**
```
Audit định kỳ (tháng) ─► Danh sách lỗi theo mức độ ─► Mỗi lỗi = 1 task fix
   ─► Fix/nhờ dev ─► Kiểm tra lại trên GSC ─► Ghi nhận trong báo cáo
```

### Template task (rút gọn)
| Template | Size | Người | Checklist DoD | Đề xuất task tiếp |
|---|---|---|---|---|
| `seo.keyword-brief` | S | Thảo/Mai | Từ khóa chính + 3–5 phụ · search intent · 3 bài đối thủ top · outline H2/H3 | `seo.write-article` |
| `seo.write-article` | M | Thảo/Mai | Key chính ở H1 · key trong 180 ký tự đầu sapo · key ở H2 đầu & kết luận · meta title ≤ 60 ký tự · meta description ≤ 155 · ≥ 3 internal link · ảnh có alt · đọc lại chính tả | `media.article-images`, `seo.onpage-check` |
| `seo.onpage-check` | S | Dương | Heading đúng cấp · schema phù hợp · canonical · tốc độ trang không tụt · không trùng nội dung | `seo.publish-index` |
| `seo.publish-index` | S | Thảo/Mai | Đăng đúng URL · gửi index trên GSC · thêm vào sheet theo dõi | `seo.rank-check-30d` (hẹn 30 ngày) |
| `seo.audit-site` | L | Dương | Crawl toàn site · Core Web Vitals · lỗi 4xx/5xx · redirect chain · sitemap/robots · xếp lỗi theo mức độ | nhiều `seo.fix-*` |
| `seo.fix-*` | S/M | Dương | Mô tả lỗi · cách sửa · kiểm tra lại | — |
| `seo.refresh-article` | M | Thảo/Mai | Bài có thứ hạng tụt > 5 bậc · cập nhật số liệu · thêm phần còn thiếu so với top 3 | `seo.onpage-check` |

### Luật tự động
- Bài đăng được 30 ngày → tự đề xuất task kiểm tra thứ hạng.
- Thẻ `seo.write-article` Done mà chưa có `media.article-images` đi kèm → nhắc.
- Audit tháng chưa có thẻ trước ngày 5 → nhắc Dương.

### KPI
| KPI | Mục tiêu khởi điểm | Nguồn |
|---|---|---|
| Bài mới/tuần (Thảo + Mai) | 6–8 bài | board |
| Tỷ lệ bài duyệt ngay lần đầu | ≥ 70% | board |
| Từ khóa top 3 / top 10 | Trí đặt | manual (GSC/công cụ rank) |
| Traffic organic tháng | Trí đặt | manual (GA4) |
| Health score kỹ thuật | ≥ 90 | manual (công cụ audit) |
| Thời gian fix lỗi mức cao | ≤ 3 ngày | board |

### Công cụ
Google Search Console, GA4, công cụ crawl (Screaming Frog hoặc tương đương), PageSpeed Insights, Google Sheets bộ từ khóa, CMS website. **Không tự động lấy được số liệu GSC/GA4 từ web tĩnh** nếu không có server + OAuth; giai đoạn 1 nhập tay vào ô KPI.

### AI (giai đoạn 2)
Gợi ý outline từ từ khóa, kiểm tra nhanh bài nháp có đủ điều kiện onpage, gợi ý meta title/description.

---

## 3. Media Agent — Nữ (Design), Chinh (Social + Video)

**Vị trí 3D:** bàn Media + Góc Studio (POI `studio`) + phòng Chợ Tech Live (POI `chotech`).

### Input cần có
- **Brand guideline IPL**: logo, màu, font, tỷ lệ khung chuẩn (1:1, 4:5, 9:16, 16:9), mẫu template.
- **Lịch nội dung (content calendar)** tháng: chủ đề, kênh, ngày đăng.
- Kênh đang chạy: Fanpage, Zalo OA, TikTok/YouTube (phỏng đoán, cần xác nhận), lịch livestream Chợ Tech.
- Brief từ người yêu cầu (SEO cần ảnh bài viết, Trí cần banner chiến dịch).
- Kho ảnh sản phẩm/văn phòng.

### Workflow chính
```
Brief ─► (Nữ) Thiết kế bản nháp ─► Trí/người yêu cầu duyệt ─► Sửa (tối đa 2 vòng)
                                                              │
(Chinh) Kịch bản video ─► Quay ─► Dựng ─► Duyệt ─► Lên lịch đăng ─► Đo 48h/7 ngày
```

**Giới hạn 2 vòng sửa** là luật cứng: vòng thứ 3 phải có Trí xác nhận. Mục đích là chặn kiểu "sửa mãi không xong", nỗi đau phổ biến nhất của team design.

### Template task (rút gọn)
| Template | Size | Người | Checklist DoD | Đề xuất task tiếp |
|---|---|---|---|---|
| `media.brief` | S | Người yêu cầu | Mục đích · kênh · kích thước · nội dung chữ · deadline · ví dụ tham khảo | `media.design` hoặc `media.video-script` |
| `media.article-images` | S | Nữ | Ảnh bìa đúng kích thước · logo · nén dung lượng < 200 KB · đặt tên file không dấu | — |
| `media.design` | M | Nữ | Đúng guideline màu/font · đủ các tỷ lệ yêu cầu · xuất file gốc + file đăng · ghi số vòng sửa | `media.social-post` |
| `media.video-script` | S | Chinh | Hook 3 giây đầu · thông điệp chính · CTA · thời lượng · danh sách cảnh | `media.video-edit` |
| `media.video-edit` | L | Chinh | Phụ đề · logo/outro · nhạc có bản quyền · xuất 9:16 và 16:9 nếu cần | `media.social-post` |
| `media.social-post` | S | Chinh | Caption · hashtag · lên lịch đúng giờ · link ghim | `media.post-report-7d` |
| `media.livestream` | L | Chinh (+ Việt hỗ trợ kỹ thuật) | Kịch bản · test âm thanh/ánh sáng · danh sách sản phẩm · người trực comment | `media.post-report-7d` |
| `media.post-report-7d` | S | Chinh | Reach · tương tác · click · ghi bài học | — |

### Luật tự động
- Task design đã sửa 2 vòng mà bị trả lại lần 3 → bắt buộc Trí xác nhận, gắn nhãn "cần họp brief".
- Content calendar có bài trong 3 ngày tới mà chưa có thẻ `media.design`/`media.social-post` → nhắc.
- Livestream trong 24 giờ tới → nhắc checklist kỹ thuật cho Chinh và Việt.

### KPI
| KPI | Mục tiêu khởi điểm | Nguồn |
|---|---|---|
| Ấn phẩm design/tuần | 10–15 | board |
| Video/tuần | 2–3 | board |
| Tỷ lệ duyệt trong ≤ 2 vòng sửa | ≥ 85% | board |
| Đăng đúng lịch | ≥ 90% | board |
| Reach / tương tác trung bình | Trí đặt | manual (Meta Business Suite) |

### Công cụ
Canva / Figma / Adobe (Nữ), CapCut / Premiere (Chinh), Meta Business Suite để lên lịch, Google Drive làm kho file. Board chỉ lưu **link** file, không lưu file (Firebase Realtime DB không hợp để chứa ảnh/video).

### AI (giai đoạn 2)
Gợi ý 3 hook video từ brief, gợi ý caption theo giọng IPL, kiểm tra brief có thiếu thông tin không trước khi Nữ nhận việc.

---

## 4. CSKH Agent — Việt (kỹ thuật), Hoàng (chăm sóc)

**Vị trí 3D:** bàn CSKH.

### Input cần có
- **Kênh tiếp nhận**: hotline, Fanpage inbox, Zalo OA, form website, review Google.
- **SLA**: code hiện tại ghi "Tech SLA < 15p" ở WIKI. Cần Trí xác nhận SLA cho từng kênh và từng mức độ.
- **Thư viện câu trả lời mẫu** (FAQ, chính sách bảo hành/đổi trả, giá dịch vụ).
- Danh sách khách cần chăm sóc sau bán (từ hệ thống bán hàng hoặc sheet).
- Quy tắc phân loại: câu hỏi kỹ thuật → Việt, tư vấn/khiếu nại/chăm sóc → Hoàng.

### Phạm vi: board không thay hệ thống ticket
Đây là điểm cần nói thẳng. Tin nhắn khách hàng đến theo phút, hàng chục cái mỗi ngày. **Tạo 1 thẻ cho mỗi tin nhắn sẽ làm board vỡ** và biến CSKH thành người nhập liệu. Board chỉ nên chứa:
- Ca xử lý **kéo dài** hoặc **cần team khác** (lỗi kỹ thuật cần Dương, khiếu nại cần Trí).
- Việc **chủ động** (gọi chăm sóc, khảo sát, cập nhật FAQ).
- **Tổng kết theo ca** (1 thẻ/ca: số tin, số đúng SLA, CSAT) để có XP cho khối việc lặt vặt. Đây là lý do có hệ số CSKH ×1,15 trong gameplay.

### Workflow chính
```
Tiếp nhận ─► Phân loại (Kỹ thuật → Việt / Chăm sóc → Hoàng) ─► Xử lý trong SLA
    │                                                          │
    └─ Cần team khác? ─► tạo thẻ liên team                     ▼
                                                     Hỏi đánh giá / CSAT
                                                               │
                         Cuối tuần: tổng hợp feedback ─► SEO Agent (chủ đề bài) + Media Agent (ý tưởng nội dung)
```

### Template task (rút gọn)
| Template | Size | Người | Checklist DoD | Đề xuất task tiếp |
|---|---|---|---|---|
| `cskh.shift-summary` | S | Việt/Hoàng | Số tin/cuộc gọi · số xử lý trong SLA · số chuyển tiếp · CSAT ca | — |
| `cskh.tech-case` | M | Việt | Mô tả lỗi · bước đã thử · kết quả · đã báo khách | `seo.fix-*` nếu lỗi do website |
| `cskh.complaint` | M | Hoàng | Ghi nhận · xin lỗi trong SLA · phương án · Trí xác nhận nếu đền bù · gọi lại sau 3 ngày | `cskh.follow-up` |
| `cskh.follow-up` | S | Hoàng | Gọi/nhắn hỏi thăm · ghi phản hồi · mời đánh giá | — |
| `cskh.review-reply` | S | Hoàng | Trả lời mọi review Google/Fanpage trong 24h · review xấu báo Trí | — |
| `cskh.feedback-digest` | M | Hoàng (+Việt) | Top 5 câu hỏi lặp lại tuần · top 3 lời khen · top 3 phàn nàn | `seo.keyword-brief`, `media.brief` |
| `cskh.faq-update` | S | Việt | Thêm câu hỏi mới vào thư viện mẫu · báo cả team | — |

### Luật tự động
- `cskh.complaint` mở > 24h chưa có phương án → cảnh báo Trí.
- Thứ 6 chưa có `cskh.feedback-digest` → nhắc Hoàng.
- Cùng 1 câu hỏi xuất hiện trong 3 digest liên tiếp → đề xuất `cskh.faq-update` và `seo.keyword-brief` (đó là nhu cầu thật của khách, rất đáng viết bài).

### KPI
| KPI | Mục tiêu khởi điểm | Nguồn |
|---|---|---|
| Tỷ lệ phản hồi trong SLA | ≥ 95% | manual (tổng kết ca) |
| CSAT trung bình | ≥ 4,7/5 | manual |
| Thời gian đóng khiếu nại | ≤ 3 ngày | board |
| Feedback digest đúng hạn | 4/4 tuần | board |
| Số chủ đề CSKH chuyển thành bài SEO/nội dung | ≥ 2/tháng | board |

### Công cụ
Hotline, Meta Business Suite inbox, Zalo OA, Google Business Profile, sheet khách hàng. Board không kết nối trực tiếp các kênh này ở giai đoạn 1.

### AI (giai đoạn 2)
Gợi ý câu trả lời từ thư viện mẫu, tóm tắt feedback tuần thành digest, phân loại tin nhắn kỹ thuật/chăm sóc. **Không để AI tự gửi tin cho khách**; luôn có người bấm gửi.

---

## 5. Luồng liên team (nơi "combo" trong gameplay phát huy)

| Kích hoạt | Từ | Sang | Task đề xuất |
|---|---|---|---|
| Bài viết Done | SEO | Media | `media.article-images` |
| Lỗi website khách báo | CSKH | SEO (Dương) | `seo.fix-*` |
| Feedback digest có câu hỏi lặp lại | CSKH | SEO | `seo.keyword-brief` |
| Feedback digest có lời khen/câu chuyện hay | CSKH | Media | `media.brief` (video testimonial) |
| Livestream sắp diễn ra | Media | CSKH (Việt) | hỗ trợ kỹ thuật + trực comment |
| Chiến dịch mới | Leader | cả 3 | bộ task chiến dịch (1 template "campaign" sinh 6–10 task) |

Mọi task đề xuất sang team khác **đều phải được người nhận hoặc Trí xác nhận** trước khi vào To do. Agent không được tự nhét việc vào cột của người khác, vì đó là cách nhanh nhất làm mọi người ghét hệ thống.

---

## 6. Việc cần Trí/IPL cung cấp trước khi code agent

Đây là các chỗ tôi **không đoán được** từ code, cần người trong team điền:

1. SLA chính thức từng kênh CSKH.
2. Mục tiêu KPI tháng thật (traffic, số bài, số video, CSAT…).
3. Kênh social nào đang chạy thật (TikTok? YouTube?).
4. Có muốn XP gắn với thưởng thật không (quyết định mức phân quyền, xem `01-cau-truc-code.md` §6).
5. Đồng ý 4 cột (có Review) hay giữ 3 cột.
6. Ai được ủy quyền duyệt thay Trí.
7. Brand guideline và guideline viết bài (file hoặc link) để đưa vào checklist.
