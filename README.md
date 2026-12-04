# Nuôi Cá Kiểng 3D 🐠

Game web nuôi cá kiểng 3D chạy thẳng trên trình duyệt — **bản v2**.
Không cần build, không cần cài thêm gì ngoài một trình duyệt hiện đại và kết nối mạng
(để tải thư viện Three.js từ CDN).

## Cách chạy

Mở trực tiếp file `index.html` bằng double-click thường **không được**, vì trình duyệt
chặn nạp module JS từ `file://`. Hãy chạy một máy chủ tĩnh đơn giản trong thư mục này:

```bash
cd aqua-fish-3d
python3 -m http.server 8000
```

Rồi mở trình duyệt tới địa chỉ: <http://localhost:8000>

(Trên Windows có thể dùng `py -m http.server 8000`.)

## Điều khiển & cách chơi

- **Kéo chuột trái**: xoay quanh bể cá
- **Lăn chuột / pinch**: phóng to – thu nhỏ
- **Kéo chuột phải**: di chuyển góc nhìn (pan)
- **Bấm vào một con cá**: xem tên, loài, giai đoạn lớn, kích cỡ, độ no của nó ở bảng góc phải
- **Nút "Cho ăn"**: thả 5 viên thức ăn (tốn 5 xu) — con cá gần nhất sẽ bơi tới ăn,
  ăn xong cá lớn lên một chút và no lại
- **Nút "Cửa hàng"**: mở bảng mua cá — cá mới mua là **cá con** (nhỏ), giá theo loài:
  bảy màu 15 xu, cá vàng 25 xu, Betta 40 xu, Koi 60 xu. Bắt đầu game có 100 xu.
- **Nút "Bán cá"** (trong bảng thông tin của từng con): bán con cá đang chọn —
  giá bán = giá gốc của loài × hệ số tăng trưởng, nên cá càng lớn bán càng được giá
- **Nút "Chơi lại từ đầu"**: xóa toàn bộ tiến trình đã lưu và bắt đầu lại (có hỏi xác nhận)

## Tính năng v2 (mới)

- **Cửa hàng cá**: mua thêm cá con của 4 loài, trừ xu ngay khi mua
- **Bán cá**: bán từng con theo kích cỡ hiện tại — nuôi lớn rồi bán để kiếm xu
- **Giai đoạn lớn**: cá con bắt đầu ở kích cỡ ~0.5, lớn dần theo thời gian và khi ăn;
  bảng thông tin hiện giai đoạn **Cá con / Đang lớn / Trưởng thành**
- **Độ no (đói)**: cá đói dần theo thời gian; cá đói (độ no dưới 30%) bơi chậm lại —
  cho ăn là cá no lại. Nhẹ nhàng: cá **không chết đói** ở bản này
- **Lưu tiến trình tự động**: xu, danh sách cá (loài, tên, kích cỡ, độ no, số viên đã ăn)
  được lưu vào `localStorage` của trình duyệt và tải lại khi mở game lần sau

## Phạm vi v1 (đã có từ trước)

- Bể kính 3D: nước trong mờ, đáy cát, cây thủy sinh, đá, bong bóng bay lên
- 4 loài cá dựng từ hình khối Three.js: cá bảy màu (guppy), cá vàng, cá Koi
  (trắng điểm đỏ), cá Betta xanh — thân, đuôi vẫy, vây, mắt
- Cá tự bơi lang thang mượt trong bể, đổi hướng mềm, nhấp nhô nhẹ
- Camera OrbitControls: xoay / zoom / pan
- HUD hiển thị số xu và số cá; chọn cá xem thông tin

## Cấu trúc thư mục

```
aqua-fish-3d/
├── index.html        # Trang chính + importmap Three.js 0.160.0 (CDN jsdelivr)
├── css/
│   └── style.css     # Giao diện HUD / cửa hàng / bảng thông tin
└── js/
    ├── main.js       # Khởi tạo cảnh, vòng lặp, thức ăn, chọn cá, mua/bán, lưu game
    ├── fish.js       # Lớp Fish + định nghĩa các loài cá (giá, tăng trưởng, độ no)
    ├── tank.js       # Bể kính, nước, cát, cây/đá, bong bóng
    └── ui.js         # HUD, cửa hàng, bảng thông tin cá, nút bán / chơi lại
```

## Lộ trình tiếp theo (chưa làm)

- Cá sinh sản khi đủ lớn; cá con lớn dần theo thời gian thật
- Mua thức ăn, trang trí, nâng cấp bể bằng xu trong game
- Tài khoản + máy chủ để lưu tiến trình online, chơi nhiều thiết bị
- Ghé thăm hồ của người chơi khác, bảng xếp hạng
- Thêm loài cá, hiệu ứng ánh sáng mặt nước, âm thanh nhẹ
- Xa hơn: vị trí quảng cáo sản phẩm thủy sản (thuốc cá, thức ăn, dụng cụ hồ cá)
  khi game có người chơi

## Ghi chú kỹ thuật

- Three.js phiên bản cố định **0.160.0** qua importmap (jsdelivr CDN).
- Mọi mô hình đều dựng bằng hình khối cơ bản (sphere/cone/dodecahedron) —
  chưa dùng model 3D ngoài, nên tải nhanh và dễ sửa.
- Tiến trình lưu ở `localStorage` (khóa `aqua-fish-3d-save-v2`) — xóa dữ liệu
  trình duyệt hoặc bấm "Chơi lại từ đầu" sẽ làm mất tiến trình.
