# Phòng MKT 3D Virtual — IPL LEGO Interactive Cloud Office

Phòng làm việc ảo **3D LEGO (Three.js WebGL)** dành cho team Marketing **IPL** (*Rise Up — Grow Stronger*), hỗ trợ **chọn nhân vật, điều khiển đi lại 3D (WASD / Click-to-Move), xoay camera 360°, chat bong bóng trên đầu, quản lý đầu việc & đồng bộ Cloud thời gian thực** khi deploy lên **GitHub → Vercel**.

## Thành viên team MKT (8 nhân vật 3D LEGO)
- **Leader**: Trí *(ngồi quay ngược vào phòng quan sát toàn team)*
- **SEO Team**: Dương (Technical SEO), Thảo (Content), Mai (Content)
- **Media Team**: Nữ (Design), Chinh (Social & Video)
- **CSKH Team**: Việt (CSKH Tech), Hoàng (CSKH)

## Tòa nhà IPL Group 6 tầng (mở rộng)
| Tầng | Phòng |
|---|---|
| 6 | Sân thượng |
| 5 | Sports (bóng đá, pickleball, cầu lông, cờ, gym) + Party Room |
| 4 | Phòng MKT, Chợ Tech Studio, KT-HCNS, Phòng họp lớn (online, 50 chỗ) |
| 3 | IPL Tân Bình, IPL Quận 5, IPL Thủ Đức, Phòng họp nhỏ (<15) |
| 2 | Phòng Tổng Giám đốc (sàn kính nhìn xuống sảnh iCare), iRecovery, iSolution, Pantry |
| 1 | iCare Tân Bình (iComputer + iMobile), iCare Quận 5, iCare Thủ Đức, sảnh + khu giữ xe |

- **Phím 1–6** chọn tầng, **phím 0** xem toàn tòa nhà (tách lớp). Bảng camera bên phải có nút tầng + danh sách phòng của tầng.
- **Click sàn ở tầng khác** → nhân vật tự đi tới thang máy, lên/xuống tầng rồi đi tiếp. Đứng cạnh thang máy bấm **E** để chọn tầng.
- **Danh bạ nhân vật** (góc trái trên): tìm theo tên/chức vụ/phòng ban; 🎮 đóng vai, 📍 bay camera tới người đó.
- Nhân viên mặc áo màu thương hiệu (IPL xanh, iCare đỏ, iRecovery xanh lá, iSolution vàng) có in logo; tên trùng được phân biệt bằng nhãn phòng ban.
- Ngoại hình nhân sự mới đang để **trung tính** (không suy giới tính từ tên). Sửa trong `js/org.js` → `STAFF_ROWS` / `appearance`.
- Dữ liệu tổ chức (phòng, nhân sự, tầng): `js/org.js`. Dựng tòa nhà: `js/building3d.js`. Tìm đường xuyên tầng: `js/nav.js`. Gộp hình tĩnh: `js/batch.js`.

### Hiệu năng
- Chỉ tầng đang xem được vẽ (các tầng khác `visible = false` → 0 draw call); người ở tầng ẩn vẫn sinh hoạt nhưng bỏ hoạt ảnh.
- Đồ nội thất tĩnh của mỗi tầng mới được gộp thành 2–3 lưới (màu theo đỉnh), nhân vật dùng chung hình học/vật liệu.
- Tìm đường A* dùng lưới tính sẵn theo tầng + heap.

## Tính năng chính
- **Đồ họa 3D LEGO xoay 360°**: Sàn gạch LEGO xanh pastel có nút gạch, lối đi xanh navy, tường logo **IPL**, bảng **WIKI TEAM**, standee **Together We Grow**, kệ cúp, máy quay studio và **Robot IPL** vẫy tay.
- **Điều khiển như game mô phỏng**:
  - Chọn đóng vai bất kỳ nhân vật nào trên thanh `🎮 Đóng vai`.
  - Dùng phím **`W A S D` / Mũi tên** hoặc **Click trực tiếp xuống sàn** để đi lại tránh bàn ghế.
  - Kéo chuột để **xoay camera 360°**, cuộn để **Zoom**, bật **`🎯 Bám theo`** để camera đi theo nhân vật, hoặc bấm **`🪑 Về bàn ngồi`**.
  - Đi tới gần đồng nghiệp hoặc vật dụng trong phòng (Robot, WIKI, KPI, Studio, Kệ cúp) → bấm **`E`** để tương tác.
- **Tương tác nhóm & Họp nhanh**:
  - Nhập tin nhắn ở thanh chat dưới đáy để hiện bong bóng thoại 3D ngay trên đầu nhân vật.
  - Bấm **`📢 Họp nhanh`** để Trí gọi cả phòng đứng dậy đi ra giữa phòng họp sync 3D.
  - Bấm **`🌙`** để chuyển chế độ tăng ca tối với màn hình máy tính bật sáng.
- **Phòng Pantry (bên trái phòng MKT, cửa cạnh kệ thành tích)**: tủ lạnh 2 cánh, bồn rửa, bếp từ, lò vi sóng, nồi cơm, máy pha cà phê, cây nước nóng lạnh, bàn ăn 6 ghế, góc sofa và **Quầy Trà Sữa IPL** (4 vị). Bấm nút **`🧋 Pantry`** để xem nhanh.
- **Tương tác kiểu life-sim**:
  - Mỗi nhân vật có 5 nhu cầu (**Năng lượng, No bụng, Nước, Giao lưu, Vui vẻ**) giảm dần theo thời gian; tâm trạng hiện trên đầu (😄 🙂 😐 😣) và trong bảng nhu cầu góc trái.
  - Bấm vào đồ vật (từ xa cũng được) → chọn hành động → nhân vật tự đi tới, làm (uống, ăn, nấu, rửa ly, nghỉ sofa, lướt điện thoại...) và thanh nhu cầu tăng dần. Có **hàng đợi hành động** (bấm ✕ để hủy), chuỗi hành động (lấy hộp cơm → hâm lò vi sóng → ngồi ăn), xếp hàng khi quầy trà sữa đông.
  - Tương tác người ↔ người: trò chuyện, kể chuyện cười (có thể "nhạt"), khen, than thở deadline, đập tay, rủ đi trà sữa, rủ ăn trưa → **điểm quan hệ** (Xã giao → Đồng nghiệp → Thân thiết → Bạn thân).
  - Nhân vật không ai điều khiển **tự chủ**: khát thì đi uống nước, đói thì xuống Pantry, buồn thì rủ đồng nghiệp nói chuyện, xong việc tự về bàn làm việc.
  - Emote nhanh: vươn vai, nhảy mừng, suy nghĩ, cười, gọi điện, về bàn làm việc tập trung (tính **điểm làm việc** theo tâm trạng). Nút **x4** để tua nhanh thời gian.
- **Cloud Multiplayer (nhiều người vào chung 1 link)**:
  - **Chế độ mặc định (Local Sync)**: Mở 2 tab trình duyệt trên cùng máy sẽ tự đồng bộ 2 nhân vật đi lại & chat real-time ngay lập tức.
  - **Chế độ Cloud Realtime (Firebase)**: Đồng bộ xuyên máy tính/điện thoại cho toàn team qua link Vercel.

---

## Party Room 🍻 (bên phải Chợ Tech Studio)

- Phòng 24×26m: bàn tiệc lớn 12 ghế, bếp nướng + bếp từ, tủ lạnh beer, quầy bia rượu, bàn bida, sân khấu karaoke, khu hút thuốc có vách kính.
- 8 nhân vật khách hoạt động độc lập và chỉ đi lại trong Party Room (không sang phòng MKT / Chợ Tech): Anh Tú (Giám đốc), Anh Lỳ (GĐ IPL Q5), Vinh (Lead iCare Q5), Minh (Lead iCare TB), Tân (Lead IPL TB), Đạt (Lead IPL Q5), Khương (Lead iRecovery), Hòa (Lead iMobile TB). Vinh, Minh, Khương, Hòa mặc đồng phục iCare60.
- Khách tự ngồi nhậu, lấy beer, nướng thịt, ra quầy bar, đánh bida theo cặp, hát karaoke, ra khu hút thuốc, và định kỳ cả bàn hô "1-2-3 DÔ".
- Người chơi click một nhân vật khách: Mời beer, Hô "1-2-3 DÔ", Đồng khởi cùng uống bia, Rủ đánh bida, Rủ hát karaoke. Click đồ vật trong phòng để ngồi bàn, lấy beer, nướng thịt, hát solo...
- Code: `js/party3d.js` (dựng phòng), `js/party.js` (AI khách + tương tác), dữ liệu trong `js/data.js` (PARTY, PARTY_GUESTS). Đổi tên/chức danh/trang phục trong `PARTY_GUESTS`.

## Hướng dẫn đẩy lên GitHub → Vercel (0 bước build!)

Dự án viết bằng **ES Modules thuần + Import Map CDN (Three.js)** nên **không cần `npm install` hay build step**.

### Bước 1: Đẩy code lên GitHub
```bash
git init
git add .
git commit -m "feat: IPL MKT 3D LEGO Virtual Office"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

### Bước 2: Deploy lên Vercel (10 giây)
1. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo GitHub vừa đẩy.
2. Ở mục **Framework Preset**, để mặc định **`Other`** (không cần Build Command, Output Directory để trống).
3. Bấm **Deploy** → nhận ngay link dạng `https://ipl-mkt-office.vercel.app`.

### Bước 3: Bật Cloud Multiplayer miễn phí cho cả 8 người (2 phút)
1. Truy cập [Firebase Console](https://console.firebase.google.com) → **Create a project**.
2. Vào menu **Build → Realtime Database → Create Database** (chọn khu vực Singapore `asia-southeast1` cho tốc độ nhanh nhất ở VN) → chọn **Start in test mode**.
3. Copy đường dẫn Database URL (dạng `https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app`).
4. Có 2 cách gắn URL:
   - **Cách 1 (khuyên dùng cho team)**: Dán vào `databaseURL` trong file `js/cloud-config.js` rồi commit push lên GitHub → Vercel tự cập nhật, từ đó mọi người chỉ cần vào đúng 1 link Vercel là tự kết nối chung phòng!
   - **Cách 2 (test nhanh ngay trên web)**: Bấm nút **`☁️ Local Sync`** trên thanh công cụ → dán URL → bấm **Kết nối** → bấm **Copy link** gửi cho đồng đội.
