# Nuôi Cá Kiểng 3D 🐠

Game web nuôi cá kiểng 3D chạy thẳng trên trình duyệt — **bản v4**.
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
- **Bấm vào một con cá / tép / ốc**: xem tên, loài (kèm tên khoa học), giới tính,
  tuổi, giai đoạn lớn, độ no và mô tả sinh học của nó ở bảng góc phải
- **Nút "Cho ăn"**: thả 5 viên thức ăn (tốn 5 xu) — con cá gần nhất sẽ bơi tới ăn,
  ăn xong cá lớn lên một chút và no lại (tép và ốc không ăn viên thức ăn)
- **Nút "Cửa hàng"**: mở bảng mua sắm gồm 3 tab:
  - **Tab Cá**: mua cá con của 6 loài (xem bảng loài bên dưới). Bắt đầu game có 100 xu.
  - **Tab Trang trí**: mua cây thủy sinh (20 xu), tảng đá lớn (25 xu), hang đá (40 xu),
    lâu đài mini (80 xu) và nền cát hồng (50 xu) cho hồ
  - **Tab Thủy sinh khác**: mua tép anh đào (12 xu) và ốc nerita (8 xu) — sinh vật
    sống ở đáy, dọn tảo; tối đa 10 con tép + ốc trong hồ
- **Nút "Bán cá" / "Bán lại"** (trong bảng thông tin): bán con đang chọn —
  cá bán theo giá gốc × hệ số tăng trưởng (cá càng lớn càng được giá);
  tép và ốc bán lại đúng giá gốc
- **Nút "☀️ Ngày / 🌙 Đêm / 🔄 Tự động"**: chuyển chế độ sáng của hồ — bấm để luân phiên
  Ngày → Đêm → Tự động (tự chuyển ngày/đêm theo chu kỳ) → Ngày…
- **Nút "Chơi lại từ đầu"**: xóa toàn bộ tiến trình đã lưu và bắt đầu lại (có hỏi xác nhận)

## Tính năng v4 (mới)

- **Giới tính rõ ràng**: mỗi con cá là **Đực (♂)** hoặc **Cái (♀)**, gán ngẫu nhiên
  50/50 khi mua hoặc khi sinh. Khác biệt nhìn thấy ngay: cá đực màu **rực/bão hòa
  hơn** và **đuôi to, xòe hơn**; cá cái màu **nhạt hơn**, **thân tròn hơn**, đuôi nhỏ
  hơn — chênh lệch mạnh nhất ở cá Betta (đực đuôi xòe lớn, cái đuôi ngắn), giống cá
  xiêm ngoài đời. Bảng thông tin hiện "Giới tính: ♂ Đực / ♀ Cái"; mua cá xong có
  thông báo cho biết giới tính của cá mới.
- **Sinh sản theo cặp**: từ v4, sinh con cần **1 cá đực + 1 cá cái trưởng thành cùng
  loài** và cả hai đều no đủ (thay cho quy tắc "2 cá trưởng thành bất kỳ" của v3).
- **Tuổi tính theo ngày nuôi**: mỗi con cá/tép/ốc ghi nhớ ngày sinh (`bornAt`).
  Tuổi = số ngày trọn đã trôi qua kể từ lúc sinh/mua, tính bằng thời gian thực nên
  **vẫn tăng tiếp trong lúc tắt game**. Bảng thông tin hiện "Tuổi: X ngày"
  (ngày đầu hiện "Mới hôm nay"). Cá mới chơi và cá con mới sinh đều bắt đầu từ ngày 0.
- **Thêm thủy sinh**:
  - **Cá Neon** (10 xu): cá nhỏ bơi ở tầng giữa; có từ 3 con neon trở lên chúng sẽ
    bơi quây quần theo đàn (đúng tập tính cá đàn ngoài tự nhiên).
  - **Cá Thần Tiên** (45 xu): thân dẹp cao.
  - **Tép Anh Đào** và **Ốc Nerita**: bò chậm trên nền cát dọn hồ, không ăn viên
    thức ăn, chưa sinh sản trong bản này, bán lại đúng giá gốc, có tuổi theo ngày
    như cá. Giới hạn tép + ốc cộng lại tối đa **10 con** (giới hạn 20 con chỉ áp
    dụng cho cá).
  - **Hành vi theo sinh học**: betta **đực** giữ khoảng cách với betta đực khác
    (tính lãnh thổ); neon bơi theo đàn; tép/ốc ở yên tầng đáy.
- **Mô tả sinh học thật cho từng loài**: hiển thị trong cửa hàng và bảng thông tin,
  kèm tên khoa học — xem bảng loài bên dưới.

## Tính năng v3

- **Sinh sản**: cặp cá đủ điều kiện có cơ hội sinh **1 cá con** (kích cỡ bắt đầu
  0.35, đặt tên tự động) kèm hiệu ứng trái tim 💗 và thông báo "🐣 … vừa sinh cá
  con!". Mỗi loài tối thiểu 60 giây mới sinh tiếp một lần; hồ chứa tối đa **20
  con cá** — khi đầy hồ sẽ có thông báo nhắc bán bớt cá.
- **Cửa hàng trang trí** (tab riêng trong Cửa hàng): cây thủy sinh và tảng đá lớn
  mua được nhiều cái (tối đa 10 mỗi loại, nút hiện số đã có); hang đá, lâu đài mini
  và nền cát hồng chỉ mua 1 lần (nút chuyển thành "Đã có"). Trang trí xuất hiện ngay
  trong hồ; nền cát hồng đổi màu toàn bộ đáy cát. Mọi trang trí đã mua được lưu lại.
- **Chu kỳ ngày/đêm**: chuyển tay bằng nút trên HUD hoặc để chế độ **Tự động** —
  ánh sáng, màu nước và màu nền dịu dần giữa ngày và đêm (đêm có ánh xanh dịu).
  Lựa chọn ngày/đêm của người chơi được lưu lại cho lần mở sau.

## Tính năng v2

- **Cửa hàng cá**: mua thêm cá con, trừ xu ngay khi mua
- **Bán cá**: bán từng con theo kích cỡ hiện tại — nuôi lớn rồi bán để kiếm xu
- **Giai đoạn lớn**: cá con bắt đầu ở kích cỡ ~0.5, lớn dần theo thời gian và khi ăn;
  bảng thông tin hiện giai đoạn **Cá con / Đang lớn / Trưởng thành**
- **Độ no (đói)**: cá đói dần theo thời gian; cá đói (độ no dưới 30%) bơi chậm lại —
  cho ăn là cá no lại. Nhẹ nhàng: cá **không chết đói**
- **Lưu tiến trình tự động**: xu, danh sách cá và (từ v3) trang trí + chế độ ngày/đêm
  được lưu vào `localStorage` của trình duyệt và tải lại khi mở game lần sau

## Phạm vi v1

- Bể kính 3D: nước trong mờ, đáy cát, cây thủy sinh, đá, bong bóng bay lên
- Cá dựng từ hình khối Three.js: thân, đuôi vẫy, vây, mắt
- Cá tự bơi lang thang mượt trong bể, đổi hướng mềm, nhấp nhô nhẹ
- Camera OrbitControls: xoay / zoom / pan
- HUD hiển thị số xu và số cá; chọn cá xem thông tin

## Bảng loài trong game

Mô tả là sự thật sinh học của loài ngoài đời (game có đơn giản hóa hình dáng và
hành vi cho nhẹ và vui — phần mô tả chỉ ghi sự thật, không ghi phần đơn giản hóa).
Kích thước là cỡ trưởng thành thường gặp theo các nguồn tham khảo; tùy nguồn có thể
dao động nhẹ nên bảng ghi khoảng phổ biến.

| Loài (tiếng Việt) | Tên khoa học | Giá (xu) | Mô tả sinh học |
|---|---|---|---|
| Cá bảy màu (Guppy) | *Poecilia reticulata* | 15 | Quê ở vùng Caribe và bắc Nam Mỹ. Dài ~3–6 cm, hiền lành. Là cá đẻ con: cá con sinh ra đã bơi được ngay; con đực nhỏ và sặc sỡ hơn con cái. |
| Cá vàng | *Carassius auratus* | 25 | Thuần hóa từ cá diếc ở Trung Quốc hơn 1.000 năm trước. Có thể dài 20–30 cm, sống rất thọ, hiền và ăn tạp; lớn nhanh và thải nhiều nên cần hồ rộng. |
| Cá Koi | *Cyprinus carpio* | 60 | Dòng cá chép cảnh thuần hóa nổi tiếng ở Niigata, Nhật Bản. Nuôi ao có thể dài 60–90 cm, sống thọ vài chục năm, thân thiện và có thể quen người cho ăn. |
| Cá Betta (Xiêm) | *Betta splendens* | 40 | Quê ở ruộng lúa và vùng nước nông Thái Lan, Campuchia, Việt Nam. Dài ~6–7 cm. Con đực xây tổ bọt trên mặt nước để ấp trứng và rất hung dữ với con đực khác nên thường phải nuôi riêng. |
| Cá Neon | *Paracheirodon innesi* | 10 | Sống ở các suối nước đen vùng Amazon (Peru, Colombia, Brazil). Chỉ dài ~3–4 cm, rất hiền và sống theo đàn — nên nuôi theo nhóm từ 6 con trở lên, cá sẽ đỡ nhát và bơi thành đàn đẹp. |
| Cá Thần Tiên | *Pterophyllum scalare* | 45 | Thuộc họ Cichlid, quê ở lưu vực Amazon. Thân dẹp, cao ~15 cm (tính cả vây có thể ~25 cm), tính bán lãnh thổ; cặp đực–cái tự chọn bạn đời, đẻ trứng trên lá hoặc đá và cùng nhau canh trứng. |
| Tép Anh Đào | *Neocaridina davidi* | 12 | Tép nước ngọt thuần hóa từ tép hoang ở Đài Loan và Đông Á. Dài ~2–3 cm, chuyên ăn tảo và vụn thức ăn; rất nhạy với đồng (copper) trong thuốc trị bệnh cá nên hồ có tép phải tránh thuốc chứa đồng. |
| Ốc Nerita | *Vittina spp.* | 8 | Ốc sống ở vùng nước ngọt–lợ Đông Nam Á. Vỏ ~2–3 cm, là "máy dọn tảo" nổi tiếng trên kính và đá; trứng của chúng chỉ nở được ở nước lợ nên không sinh sôi bùng phát trong hồ nước ngọt. |

> **Nguồn tham khảo**: dữ kiện loài (tên khoa học, phân bố tự nhiên, kích thước
> trưởng thành, hình thức sinh sản, tập tính) đối chiếu theo **FishBase**
> (fishbase.se) và các tài liệu nuôi trồng thủy sản / thủy sinh cảnh phổ biến.
> Không trích dẫn công trình cụ thể nào; con số là khoảng thường được chấp nhận
> rộng rãi, có thể dao động tùy nguồn.

## Cấu trúc thư mục

```
aqua-fish-3d/
├── index.html        # Trang chính + importmap Three.js 0.160.0 (CDN jsdelivr)
├── package.json      # npm start -> serve . -l 3000
├── css/
│   └── style.css     # Giao diện HUD / cửa hàng / bảng thông tin / thông báo
└── js/
    ├── main.js       # Khởi tạo cảnh, vòng lặp, thức ăn, chọn cá/sinh vật,
    │                 # mua/bán, sinh sản theo cặp, trang trí, ngày/đêm, lưu game
    ├── fish.js       # Lớp Fish + định nghĩa các loài cá (giá, giới tính,
    │                 # tăng trưởng, độ no, tuổi theo ngày, mô tả sinh học)
    ├── creatures.js  # Tép / ốc bò đáy (mô hình, tuổi theo ngày, mô tả sinh học)
    ├── tank.js       # Bể kính, nước, cát, bong bóng + danh mục & mô hình trang trí
    └── ui.js         # HUD, cửa hàng 3 tab, bảng thông tin, thông báo, nút ngày/đêm
```

## Lộ trình tiếp theo (chưa làm)

- Thêm cây thủy sinh đa dạng hơn và thêm loài cá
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
- Tiến trình lưu ở `localStorage` (khóa `aqua-fish-3d-save-v4`). Bản lưu v3
  (khóa `aqua-fish-3d-save-v3`) và v2 (khóa `aqua-fish-3d-save-v2`) được **tự động
  di trú** sang v4 ở lần mở đầu tiên — xu, cá và trang trí được giữ nguyên; cá cũ
  chưa có giới tính/ngày sinh sẽ được gán giới tính ngẫu nhiên và tính tuổi từ
  ngày di trú. Xóa dữ liệu trình duyệt hoặc bấm "Chơi lại từ đầu" sẽ làm mất
  tiến trình.
