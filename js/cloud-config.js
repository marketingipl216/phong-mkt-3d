/**
 * Cấu hình kết nối Cloud Multiplayer (Firebase Realtime Database - Gói miễn phí Spark)
 *
 * HƯỚNG DẪN NHANH (2 phút):
 * 1. Vào https://console.firebase.google.com -> Create project -> Build -> Realtime Database -> Create Database.
 * 2. Chọn Test mode (hoặc đặt rules cho phép read/write trong phòng IPL).
 * 3. Copy URL dạng: https://your-project-id-default-rtdb.asia-southeast1.firebasedatabase.app
 * 4. Dán URL đó vào `databaseURL` bên dưới (hoặc dán trực tiếp trong nút "☁️ Cloud" trên web).
 *
 * Nếu để trống `databaseURL`, app vẫn tự chạy mượt chế độ Local Sync (mở 2 tab trình duyệt
 * trên cùng máy sẽ thấy 2 nhân vật đi lại & chat real-time với nhau ngay lập tức!).
 */
export const CLOUD_CONFIG = {
  // Ví dụ: "https://ipl-mkt-office-default-rtdb.asia-southeast1.firebasedatabase.app"
  databaseURL: "https://ipl-mkt-office-default-rtdb.asia-southeast1.firebasedatabase.app",
  defaultRoom: "ipl-mkt-main"
};
