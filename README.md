# Nuôi Cá Kiểng 3D 🐠

Game web nuôi cá kiểng 3D chạy thẳng trên trình duyệt — **bản v3**.
Không cần build, không cần cài thêm gì ngoài một trình duyệt hiện đại và kết nối mạng
(để tải thư viện Three.js từ CDN).

## Cách chạy

Mở trực tiếp file `index.html` bằng double-click thường **không được**, vì trình duyệt
chặn nạp module JS từ `file://`. Hãy chạy một máy chủ tĩnh đơn giản trong thư mục này:

```bash
cd aqua-fish-3d
npm install   # cài gói "serve" (chỉ cần lần đầu)
npm start     # mở máy chủ ở http://localhost:3000
```

Rồi mở trình duyệt tới địa chỉ: <http://localhost:3000>

Không dùng npm cũng được, ví dụ với Python: `python3 -m http.server 8000`
rồi mở <http://localhost:8000> (trên Windows: `py -m http.server 8000`).

## Điều khiển & cách chơi

- **Kéo chuột trái**: xoay quanh bể cá
- **Lăn chuột / pinch**: phóng to – thu nhỏ
- **Kéo chuột phải**: di chuyển góc nhìn (pan)
- **Bấm vào một con cá**: xem tên, loài, giai đoạn lớn, kích cỡ, độ no của nó ở bảng góc phải
- **Nút "Cho ăn"**: thả 5 viên thức ăn (tốn 5 xu) — con cá gần nhất sẽ bơi tới ăn,
  ăn xong cá lớn lên một chút và no lại
- **Nút "Cửa hàng"**: mở bảng mua sắm gồm 2 tab:
  - **Tab Cá**: mua cá con của 4 loài, giá theo loài: bảy màu 15 xu, cá vàng 25 xu,
    Betta 40 xu, Koi 60 xu. Bắt đầu game có 100 xu.
  - **Tab Trang trí**: mua cây thủy sinh (20 xu), tảng đá lớn (25 xu), hang đá (40 xu),
    lâu đài mini (80 xu) và nền cát hồng (50 xu) cho hồ
- **Nút "Bán cá"** (trong bảng thông tin của từng con): bán con cá đang chọn —
  giá bán = giá gốc của loài × hệ số tăng trưởng, nên cá càng lớn bán càng được giá
- **Nút "☀️ Ngày / 🌙 Đêm / 🔄 Tự động"**: chuyển chế độ sáng của hồ — bấm để luân phiên
  Ngày → Đêm → Tự động (tự chuyển ngày/đêm theo chu kỳ) → Ngày…
- **Nút "Chơi lại từ đầu"**: xóa toàn bộ tiến trình đã lưu và bắt đầu lại (có hỏi xác nhận)

## Tính năng v3 (mới)

- **Sinh sản**: hai cá **trưởng thành cùng loài** (hệ số tăng trưởng ≥ 1.0) và đều
  **no đủ** (độ no ≥ 60%) có cơ hội sinh **1 cá con** (kích cỡ bắt đầu 0.35, được đặt
  tên tự động) kèm hiệu ứng trái tim 💗 và thông báo "🐣 … vừa sinh cá con!".
  Mỗi loài tối thiểu 60 giây mới sinh tiếp một lần; hồ chứa tối đa **20 con** —
  khi đầy hồ sẽ có thông báo nhắc bán bớt cá.
- **Cửa hàng trang trí** (tab riêng trong Cửa hàng): cây thủy sinh và tảng đá lớn
  mua được nhiều cái (tối đa 10 mỗi loại, nút hiện số đã có); hang đá, lâu đài mini
  và nền cát hồng chỉ mua 1 lần (nút chuyển thành "Đã có"). Trang trí xuất hiện ngay
  trong hồ; nền cát hồng đổi màu toàn bộ đáy cát. Mọi trang trí đã mua được lưu lại.
- **Chu kỳ ngày/đêm**: chuyển tay bằng nút trên HUD hoặc để chế độ **Tự động** —
  ánh sáng, màu nước và màu nền dịu dần giữa ngày và đêm (đêm có ánh xanh dịu).
  Lựa chọn ngày/đêm của người chơi được lưu lại cho lần mở sau.

## Tính năng v2

- **Cửa hàng cá**: mua thêm cá con của 4 loài, trừ xu ngay khi mua
- **Bán cá**: bán từng con theo kích cỡ hiện tại — nuôi lớn rồi bán để kiếm xu
- **Giai đoạn lớn**: cá con bắt đầu ở kích cỡ ~0.5, lớn dần theo thời gian và khi ăn;
  bảng thông tin hiện giai đoạn **Cá con / Đang lớn / Trưởng thành**
- **Độ no (đói)**: cá đói dần theo thời gian; cá đói (độ no dưới 30%) bơi chậm lại —
  cho ăn là cá no lại. Nhẹ nhàng: cá **không chết đói**
- **Lưu tiến trình tự động**: xu, danh sách cá và (từ v3) trang trí + chế độ ngày/đêm
  được lưu vào `localStorage` của trình duyệt và tải lại khi mở game lần sau

## Phạm vi v1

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
├── package.json      # npm start -> serve . -l 3000
├── css/
│   └── style.css     # Giao diện HUD / cửa hàng / bảng thông tin / thông báo
└── js/
    ├── main.js       # Khởi tạo cảnh, vòng lặp, thức ăn, chọn cá, mua/bán,
    │                 # sinh sản, trang trí, ngày/đêm, lưu game
    ├── fish.js       # Lớp Fish + định nghĩa các loài cá (giá, tăng trưởng, độ no)
    ├── tank.js       # Bể kính, nước, cát, bong bóng + danh mục & mô hình trang trí
    └── ui.js         # HUD, cửa hàng 2 tab, bảng thông tin cá, thông báo, nút ngày/đêm
```

## Lộ trình tiếp theo (chưa làm)

- Thêm các loại thủy sinh: thêm loài cá, tép, ốc và cây thủy sinh đa dạng hơn
- Mua thức ăn, nâng cấp bể bằng xu trong game
- Tài khoản + máy chủ để lưu tiến trình online, chơi nhiều thiết bị
- Ghé thăm hồ của người chơi khác, bảng xếp hạng
- Hiệu ứng ánh sáng mặt nước, âm thanh nhẹ
- Xa hơn: vị trí quảng cáo sản phẩm thủy sản (thuốc cá, thức ăn, dụng cụ hồ cá)
  khi game có người chơi

## Ghi chú kỹ thuật

- Three.js phiên bản cố định **0.160.0** qua importmap (jsdelivr CDN).
- Mọi mô hình đều dựng bằng hình khối cơ bản (sphere/cone/torus/dodecahedron…) —
  chưa dùng model 3D ngoài, nên tải nhanh và dễ sửa.
- Tiến trình lưu ở `localStorage` (khóa `aqua-fish-3d-save-v3`). Bản lưu v2
  (khóa `aqua-fish-3d-save-v2`) được **tự động di trú** sang v3 ở lần mở đầu tiên —
  xu và cá được giữ nguyên. Xóa dữ liệu trình duyệt hoặc bấm "Chơi lại từ đầu"
  sẽ làm mất tiến trình.
