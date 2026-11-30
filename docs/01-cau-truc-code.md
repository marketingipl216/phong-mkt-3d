# 01 — Cấu trúc code đề xuất: Agent theo team + Task board game hóa

> Trạng thái: **đề xuất, chưa code**. Mục tiêu: thêm 2 tính năng (Agent theo team, Task board To do/Doing/Done) vào phòng 3D hiện tại mà **vẫn giữ web tĩnh + Firebase Realtime DB, không npm, không build step**, chạy local bằng `Chay-Phong-MKT-3D.bat` trước khi đẩy lên Vercel.

---

## 1. Hiện trạng code (đã đọc) và các vấn đề cần sửa trước

| File | Dòng | Vai trò hiện tại |
|---|---|---|
| `js/game.js` | ~1.800 | Gần như toàn bộ app: scene, điều khiển, UI drawer, modal POI, bot, task, lưu localStorage |
| `js/world3d.js` | ~1.130 | Dựng phòng 3D |
| `js/minifigure3d.js` | ~450 | Nhân vật LEGO |
| `js/multiplayer.js` | ~410 | Đồng bộ: BroadcastChannel (local) hoặc Firebase REST + SSE (cloud) |
| `js/data.js` | ~450 | 8 thành viên, POI, vật cản, task mẫu |

Những điểm **sẽ gây lỗi ngay** nếu cứ thế đắp task board lên:

1. **Task đang nằm trong từng member và bị ghi đè cả mảng.** `publishMemberData()` PUT nguyên `members/{id}` gồm `tasks: [...]`. Khi Trí giao việc cho Dương đúng lúc Dương tick 1 task, ai ghi sau thắng, task kia **mất**. Task board với leader giao việc thì chuyện 2 người sửa cùng lúc là thường xuyên, không phải hiếm.
2. **Sự kiện chỉ có 1 ô `lastEvent`.** Hai sự kiện gần nhau (2 người cùng hoàn thành task) thì 1 cái bị nuốt. Với gamification (thông báo +XP, level up) điều này lộ ra rất rõ.
3. **`game.js` đã quá lớn.** Nhét thêm board + XP + agent vào sẽ lên 3.000+ dòng, sửa một chỗ vỡ chỗ khác.
4. **Không có xác thực.** Rules Firebase đang mở `/rooms/$roomId` cho mọi người đọc/ghi. Với 8 người nội bộ thì chấp nhận được, nhưng phải nói rõ: **ai biết link đều có thể tự cộng XP hoặc xóa task**. Xem mục 6.
5. **Local và cloud dùng chung database.** Trong folder local, `js/cloud-config.js` đang để `databaseURL: ""` (bản trên repo đã gắn URL Firebase, 2 bản đang lệch nhau). Khi gắn URL vào local để test, mọi thao tác test sẽ ghi thẳng vào phòng `ipl-mkt-main` mà cả team đang dùng. Cần phòng test riêng (mục 7).

---

## 2. Nguyên tắc

- **Không framework, không bundler.** Giữ ES Modules thuần + import map như hiện tại. Thêm module mới, không viết lại cái cũ.
- **Mỗi tính năng 1 thư mục, giao tiếp qua 1 store chung**, không gọi chéo DOM của nhau.
- **Task là thực thể độc lập**, có id riêng, ghi từng trường bằng `PATCH`, không ghi cả mảng.
- **XP được tính ra từ dữ liệu task, không lưu thành con số cộng dồn.** Tính lại được, không lệch khi mất mạng, khó gian lận hơn.
- **Agent giai đoạn 1 là "agent quy trình" chạy bằng luật (rule-based) trong trình duyệt**, không gọi AI. Gọi AI (LLM) là giai đoạn 2, cần thêm 1 serverless function vì API key không được nằm trong web tĩnh.

---

## 3. Cây thư mục đề xuất

```
Phòng MKT virtual/
├─ index.html                  (+ 1 nút "📋 Board" trên toolbar, + <div id="boardRoot">)
├─ css/
│  ├─ styles.css               (giữ nguyên)
│  └─ board.css                (MỚI: kanban, thẻ task, XP bar, toast level-up)
├─ js/
│  ├─ game.js                  (giữ, chỉ thêm ~40 dòng: import + gắn hook)
│  ├─ world3d.js, minifigure3d.js   (giữ)
│  ├─ multiplayer.js           (sửa nhỏ: thêm events dạng push, thêm stream board)
│  ├─ data.js                  (giữ thành viên/POI; bỏ dần `tasks` mẫu trong member)
│  ├─ cloud-config.js          (thêm `devRoom`)
│  │
│  ├─ core/
│  │  ├─ store.js              (MỚI: state + pub/sub, ~80 dòng)
│  │  ├─ db.js                 (MỚI: wrapper REST Firebase: get/patch/push/remove + SSE theo path)
│  │  └─ util.js               (MỚI: escapeHtml, id, ngày giờ VN — tách từ game.js)
│  │
│  ├─ board/
│  │  ├─ board-model.js        (MỚI: schema task, chuyển cột hợp lệ, validate)
│  │  ├─ board-sync.js         (MỚI: đọc/ghi rooms/{room}/board qua db.js)
│  │  └─ board-ui.js           (MỚI: render kanban 4 cột, kéo thả HTML5, form tạo task)
│  │
│  ├─ game/
│  │  ├─ rules.js              (MỚI: bảng điểm, level, badge — CHỈ dữ liệu)
│  │  ├─ scoring.js            (MỚI: hàm thuần tính XP/level/streak/badge từ danh sách task)
│  │  └─ fx.js                 (MỚI: hiệu ứng 3D khi +XP/level up, gọi lại triggerReaction3D)
│  │
│  └─ agents/
│     ├─ registry.js           (MỚI: danh sách 4 agent, map team → agent)
│     ├─ seo.agent.js          (MỚI: template task, checklist, KPI, gợi ý)
│     ├─ media.agent.js
│     ├─ cskh.agent.js
│     ├─ lead.agent.js         (agent điều phối: tổng hợp, cảnh báo trễ hạn, đề xuất phân việc)
│     └─ agent-ui.js           (MỚI: panel chat/nút lệnh khi bấm E vào bàn team hoặc IPL Bot)
│
├─ api/                        (CHỈ giai đoạn 2, khi gắn AI)
│  └─ agent.js                 (Vercel Serverless Function, giữ API key ở env)
│
└─ docs/                       (các file đề xuất này)
```

Ước lượng khối lượng giai đoạn 1: khoảng **1.200–1.600 dòng JS mới + ~300 dòng CSS**, `game.js` chỉ thay đổi vài chục dòng.

### Vì sao không dùng React/Vite?
Board 4 cột với vài chục thẻ hoàn toàn render được bằng `innerHTML` + template string như code hiện tại đang làm. Thêm Vite nghĩa là thêm `npm install`, thêm build trên Vercel, file `.bat` không còn chạy thẳng được. Lợi ích không bù được chi phí ở quy mô 8 người. Khi nào board vượt ~300 thẻ đang mở cùng lúc hoặc có nhiều màn hình phức tạp, lúc đó mới cân nhắc lại.

---

## 4. Mô hình dữ liệu Firebase

```
rooms/{roomId}/
├─ presence/{memberId}          (giữ như cũ — vị trí, ngồi/đứng; cập nhật dày)
├─ members/{memberId}           (giữ: status, statusMessage — BỎ trường tasks)
├─ events/{pushId}              (MỚI, thay cho lastEvent: chat, reaction, levelUp…; dọn sau 24h)
├─ board/
│  ├─ tasks/{taskId}
│  │   title, desc
│  │   team: "seo"|"media"|"cskh"|"lead"
│  │   assignee: "duong"            (1 người chịu trách nhiệm chính)
│  │   helpers: {"chinh": true}     (người phối hợp — dùng cho combo liên team)
│  │   reporter: "tri"
│  │   status: "todo"|"doing"|"review"|"done"
│  │   priority: "low"|"normal"|"high"|"urgent"
│  │   size: "S"|"M"|"L"|"XL"       (quyết định XP gốc)
│  │   due: "2026-12-05"
│  │   templateId: "seo.audit-page" (task sinh từ agent nào, template nào)
│  │   checklist/{itemId}: { text, done }
│  │   links: { doc, ticket, url }
│  │   createdAt, startedAt, reviewAt, doneAt, updatedAt
│  │   approvedBy: "tri"            (ai duyệt sang Done)
│  │   archived: false
│  └─ meta/ { sprint: "2026-W49", bossHp, bossName }
└─ game/
   ├─ kudos/{pushId}  { from, to, taskId, ts }     (tặng "tim" cho đồng đội, giới hạn/ngày)
   └─ seasons/{seasonId}/snapshot                 (chốt bảng điểm cuối tháng)
```

**Cách ghi để không đè nhau:**
- Tạo task: `POST rooms/{room}/board/tasks.json` → Firebase tự sinh id theo thời gian.
- Kéo sang cột khác: `PATCH tasks/{id}.json` với `{status, startedAt/reviewAt/doneAt, updatedAt}` — chỉ đụng các trường đó.
- Tick checklist: `PATCH tasks/{id}/checklist/{itemId}.json` với `{done:true}`.
- Hai người sửa 2 trường khác nhau của cùng 1 task sẽ không mất dữ liệu. Hai người kéo cùng 1 thẻ cùng lúc thì người sau thắng, chấp nhận được (có thể thêm ETag `if-match` của Firebase REST nếu muốn chặn hẳn, nhưng chưa cần).

**Không lưu `xp` thành số.** `scoring.js` nhận danh sách task đã `done` + `kudos` và trả ra XP, level, streak, badge cho từng người và từng team. Mỗi client tự tính giống nhau nên không cần server.

**Stream:** hiện `multiplayer.js` mở 1 SSE cho cả `rooms/{room}`. Khi có board, nên tách 2 luồng: 1 cho `presence + members + events`, 1 cho `board`. Lý do: lần kết nối đầu SSE trả **toàn bộ** dữ liệu dưới path; board tích lũy theo tháng sẽ làm mỗi lần mở phòng tải thêm. Task `done` quá 30 ngày đánh `archived: true` và chuyển sang `rooms/{room}/archive/` mỗi đầu tháng (nút trong panel Leader).

Giới hạn gói Spark miễn phí (100 kết nối đồng thời, 1 GB lưu trữ, 10 GB tải xuống/tháng) dư sức cho 8 người nếu dọn `events` và archive như trên.

---

## 5. Luồng chạy giữa các module

```
board-ui  ──(người dùng kéo thẻ)──►  board-model.canMove(task, to, user)
                                         │ hợp lệ
                                         ▼
                                     board-sync.patch()  ──►  Firebase
                                                                │ SSE
store  ◄──────────────── board-sync.onChange ◄───────────────────┘
  │
  ├─► board-ui.render()
  ├─► scoring.compute(tasks) ──► HUD XP/level, bảng KPI (POI "standee")
  ├─► fx: nếu level tăng → triggerReaction3D + bong bóng 3D
  └─► agents/*.onTaskEvent() ──► gợi ý bước tiếp / sinh task follow-up
```

`game.js` chỉ cần: import `store`, gọi `initBoard()`, `initAgents()`, và cho `fx.js` mượn 2 hàm `triggerReaction3D`, `showSpeech3D`. POI `standee` (KPI) chuyển sang đọc từ `scoring` thay vì đếm `member.tasks`.

---

## 6. Phân quyền: thẳng thắn về giới hạn

Web tĩnh + Firebase rules mở thì **không có phân quyền thật**. "Đóng vai Trí" là chọn từ dropdown, ai cũng chọn được. Ba mức để chọn:

| Mức | Cách làm | Đủ dùng khi |
|---|---|---|
| A. Tin nhau | Luật chỉ chặn ở giao diện (chỉ vai Leader thấy nút Duyệt) | Giai đoạn test nội bộ, 2–4 tuần đầu |
| B. PIN theo người | Mỗi người 1 PIN 4 số lưu hash trong `data.js`; chọn vai phải nhập PIN | Muốn chặn "lỡ tay" và đùa nghịch, vẫn không cần server |
| C. Firebase Auth | Đăng nhập Google, rules kiểm `auth.uid`, chỉ uid của Trí được ghi `approvedBy` | Khi XP gắn với thưởng thật (tiền, ngày nghỉ) |

**Đề xuất:** làm A ngay, B trong giai đoạn 1 (nửa ngày công). **Nếu XP quy ra thưởng vật chất thì bắt buộc C**, nếu không sẽ có tranh cãi.

---

## 7. Chạy local trước khi deploy

1. Đồng bộ `js/cloud-config.js` local với bản trên repo (đang lệch: local để trống URL).
2. Thêm vào `cloud-config.js`:
   ```js
   devRoom: "ipl-mkt-dev"   // tự dùng khi chạy ở 127.0.0.1 / localhost
   ```
   `resolveRoomId()` thấy hostname là `127.0.0.1` hoặc `localhost` thì dùng `devRoom`. Test thoải mái không làm bẩn phòng thật.
3. Mở `Chay-Phong-MKT-3D.bat` → `http://127.0.0.1:8787/`. Mở 2–3 tab, mỗi tab đóng 1 vai (Trí, Dương, Chinh) để thử giao việc, kéo thẻ, duyệt.
4. Thêm file `test/scoring.test.html`: mở trong trình duyệt, chạy các ca tính XP/level/streak bằng `console.assert`. Không cần Jest.
5. Giai đoạn 2 (có `api/agent.js`): file `.bat` không chạy được serverless function. Cần cài Node + `npx vercel dev`. Đây là lý do nên **để AI sang giai đoạn 2**.
6. Chỉ khi chạy local ổn mới commit và push → Vercel tự deploy.

---

## 8. Lộ trình

| Giai đoạn | Nội dung | Phụ thuộc |
|---|---|---|
| 0 (½ ngày) | Tách `util.js`, `db.js`, `store.js`; đổi `lastEvent` → `events/`; phòng dev | — |
| 1a (2 ngày) | Board 4 cột, tạo/giao/kéo/duyệt task, chuyển task cũ trong `data.js` sang board | 0 |
| 1b (1–2 ngày) | `rules.js` + `scoring.js` + HUD XP + hiệu ứng 3D + bảng xếp hạng team | 1a |
| 1c (2 ngày) | 4 agent rule-based: template task, checklist DoD, cảnh báo, báo cáo tuần | 1a |
| 2 (2–3 ngày) | `api/agent.js` gọi LLM: viết brief, gợi ý outline, tóm tắt feedback khách | 1c + API key |
| 3 | Firebase Auth nếu XP gắn thưởng thật | quyết định của Trí |

Chi tiết gameplay: `02-gameplay.md`. Chi tiết từng agent: `03-agent-workflow.md`.
