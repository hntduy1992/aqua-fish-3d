# Nuôi Cá Kiểng 3D 🐠

Game web nuôi cá kiểng 3D chạy thẳng trên trình duyệt — bản dựng đầu tiên (v1 scaffold).
Không cần build, không cần cài thêm gì ngoài một trình duyệt hiện đại và kết nối mạng
(để tải thư viện Three.js từ CDN).

## Cách chạy

Mở trực tiếp file `index.html` bằng double-click thường **không được**, vì trình duyệt
chặn nạp module JS từ `file://`. Hãy chạy một máy chủ tĩnh đơn giản trong thư mục này:

```bash
cd ca-kieng-3d
python3 -m http.server 8000
```

Rồi mở trình duyệt tới địa chỉ: <http://localhost:8000>

(Trên Windows có thể dùng `py -m http.server 8000`.)

## Điều khiển

- **Kéo chuột trái**: xoay quanh bể cá
- **Lăn chuột / pinch**: phóng to – thu nhỏ
- **Kéo chuột phải**: di chuyển góc nhìn (pan)
- **Bấm vào một con cá**: xem tên, loài, kích cỡ của nó ở bảng góc phải
- **Nút "Cho ăn"**: thả 5 viên thức ăn (tốn 5 xu) — con cá gần nhất sẽ bơi tới ăn,
  ăn xong cá lớn lên một chút

## Phạm vi v1 (đã có)

- Bể kính 3D: nước trong mờ, đáy cát, cây thủy sinh, đá, bong bóng bay lên
- 4 loài cá dựng từ hình khối Three.js: cá bảy màu (guppy), cá vàng, cá Koi
  (trắng điểm đỏ), cá Betta xanh — thân, đuôi vẫy, vây, mắt
- Cá tự bơi lang thang mượt trong bể, đổi hướng mềm, nhấp nhô nhẹ
- Camera OrbitControls: xoay / zoom / pan
- HUD hiển thị số xu và số cá; chọn cá xem thông tin

## Cấu trúc thư mục

```
ca-kieng-3d/
├── index.html        # Trang chính + importmap Three.js 0.160.0 (CDN jsdelivr)
├── css/
│   └── style.css     # Giao diện HUD / bảng thông tin
└── js/
    ├── main.js       # Khởi tạo cảnh, vòng lặp, thức ăn, chọn cá
    ├── fish.js       # Lớp Fish + định nghĩa các loài cá
    ├── tank.js       # Bể kính, nước, cát, cây/đá, bong bóng
    └── ui.js         # HUD, nút Cho ăn, bảng thông tin cá
```

## Lộ trình tiếp theo (chưa làm)

- Cửa hàng: mua thêm cá, mua thức ăn, trang trí, nâng cấp bể — trừ xu trong game
- Cá sinh sản khi đủ lớn; cá con lớn dần theo thời gian thật
- Lưu tiến trình (trước mắt localStorage, sau đó tài khoản + máy chủ để chơi online)
- Ghé thăm hồ của người chơi khác, bảng xếp hạng
- Thêm loài cá, hiệu ứng ánh sáng mặt nước, âm thanh nhẹ

## Ghi chú kỹ thuật

- Three.js phiên bản cố định **0.160.0** qua importmap (jsdelivr CDN).
- Mọi mô hình đều dựng bằng hình khối cơ bản (sphere/cone/dodecahedron) —
  chưa dùng model 3D ngoài, nên tải nhanh và dễ sửa.
