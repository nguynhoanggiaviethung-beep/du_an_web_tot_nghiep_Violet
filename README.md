🎓 A Little Wish for You — Interactive Graduation Card Wall

Website tạo thiệp chúc mừng tốt nghiệp và bảng lưu niệm trực tuyến (The Wall) mang phong cách Whimsical Y2K Scrapbook & Retro Windows.

📁 1. Cấu trúc thư mục dự án

Đảm bảo thư mục dự án của bạn (ví dụ lưu tại D:\Projects\a-little-wish-for-you) có đầy đủ các tệp và thư mục sau:

a-little-wish-for-you/
├── README.md               # Tài liệu hướng dẫn sử dụng & vận hành
├── index.html              # Trang chủ (Retro Desktop & Mini Pinboard)
├── create.html             # Trình tạo thiệp (Canvas 1080x1350 + Khung PNG)
├── wall.html               # Bảng ghim thiệp công khai (The Wall)
├── admin.html              # Trang quản trị duyệt thiệp & xuất file backup
├── css/
│   └── tokens.css          # Bảng màu Y2K, font chữ, hiệu ứng khung cửa sổ
├── js/
│   └── creator.js          # Logic xử lý kéo thả, đè khung PNG, sticker & xuất ảnh
├── assets/
│   └── frames/             # Thư mục chứa các file khung ảnh PNG tự thiết kế
└── functions/              # (Giai đoạn nối Backend) API Cloudflare Pages Functions


🚀 2. Cách chạy thử trên máy tính cá nhân (Local)

Bạn có thể chạy thử giao diện ngay lập tức mà chưa cần cài đặt máy chủ:

Cách 1 (Mở trực tiếp):

Vào thư mục dự án trên máy tính (D:\Projects\a-little-wish-for-you).

Bấm đúp chuột vào file index.html để mở bằng trình duyệt (Chrome, Edge, Safari...).

Bấm vào các biểu tượng hoặc nút Create a Card / Visit The Wall để trải nghiệm luồng tạo thiệp và tải ảnh PNG.

Cách 2 (Dùng Live Server trên VS Code — Khuyên dùng):

Mở thư mục dự án bằng Visual Studio Code.

Cài đặt extension Live Server (nếu chưa có).

Chuột phải vào file index.html $\rightarrow$ chọn Open with Live Server.

Trình duyệt sẽ tự động mở tại địa chỉ http://127.0.0.1:5500/index.html và tự tải lại mỗi khi bạn sửa code.

🎨 3. Cách thêm khung ảnh PNG tự thiết kế

Hệ thống trình tạo thiệp hoạt động theo cơ chế chồng lớp (Layering) chuẩn kích thước 1080 × 1350 px (tỷ lệ 4:5):

Ảnh người dùng tải lên nằm ở lớp dưới.

Khung ảnh của bạn nằm đè lên trên viền ảnh.

Các bước tích hợp khung của bạn:

Thiết kế khung ảnh trên Photoshop/Illustrator/Canva với kích thước chuẩn 1080 × 1350 px, vùng chứa ảnh để nền trong suốt (Transparent) và xuất ra định dạng .png.

Chép các file ảnh đó vào thư mục assets/frames/ (ví dụ: frame-y2k-star.png, frame-retro-win.png).

Mở file js/creator.js, tìm đoạn khai báo FRAMES ở đầu file và thay thế bằng hàm tải ảnh thật:

function loadCustomFrame(url) {
  const img = new Image();
  img.src = url;
  img.onload = () => render();
  return img;
}

const FRAMES = {
  none: null,
  'y2k-star': loadCustomFrame('assets/frames/frame-y2k-star.png'),
  'retro-win': loadCustomFrame('assets/frames/frame-retro-win.png')
};


☁️ 4. Cấu hình hạ tầng miễn phí trên Cloudflare

Để lưu trữ lời chúc và hình ảnh từ mọi người 24/7 hoàn toàn miễn phí:

A. Tạo Cơ sở dữ liệu D1 (Lưu lời chúc & metadata)

Đăng nhập Cloudflare Dashboard.

Vào Storage & Databases $\rightarrow$ D1 SQL Database $\rightarrow$ Create Database.

Đặt tên là graduation-wish-db (chọn khu vực Asia Pacific (APAC)).

Vào tab Console của database vừa tạo, dán đoạn mã SQL sau và bấm Execute:

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  sender_name TEXT,
  display_anonymously INTEGER DEFAULT 0,
  instagram_handle TEXT,
  message TEXT NOT NULL,
  design_json TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'PUBLIC',
  status TEXT NOT NULL DEFAULT 'PENDING',
  allow_story INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_assets (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL,
  asset_type TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);


B. Tạo Kho lưu trữ ảnh R2 (Lưu ảnh gốc & ảnh thiệp PNG)

Vào Storage & Databases $\rightarrow$ R2 Object Storage.

Bấm Create bucket, đặt tên là graduation-cards.

(Lưu ý: Cloudflare miễn phí vĩnh viễn 10 GB lưu trữ R2 và 5 GB D1 mỗi tháng).

🌐 5. Đưa website lên mạng (Deploy lên Cloudflare Pages)

Tạo một repository mới trên GitHub và đẩy toàn bộ thư mục code a-little-wish-for-you lên đó.

Trên Cloudflare Dashboard, chọn Workers & Pages $\rightarrow$ Create $\rightarrow$ chọn tab Pages $\rightarrow$ Connect to Git.

Chọn repository GitHub của bạn và bấm Begin setup:

Framework preset: None

Build command: (Để trống)

Build output directory: /

Bấm Save and Deploy. Sau khoảng 30 giây, Cloudflare sẽ cấp cho bạn đường link truy cập công khai dạng https://a-little-wish-for-you.pages.dev hoạt động 24/7 trên cả điện thoại lẫn máy tính.

🛡️ 6. Quy tắc quản trị & Sao lưu (Backup)

Kiểm duyệt nội dung: Mọi thiệp gửi lên đều mặc định ở trạng thái PENDING. Bạn vào trang admin.html để duyệt (APPROVED) thì thiệp PUBLIC mới xuất hiện trên wall.html.

Bảo mật thiệp riêng tư: Các thiệp chọn chế độ PRIVATE tuyệt đối không xuất hiện trên trang công khai.

Sao lưu định kỳ: Sử dụng nút Export Backup (JSON/CSV) trong trang quản trị để tải toàn bộ lời chúc và hình ảnh về ổ cứng cá nhân lưu giữ lâu dài.