# Design System & Tone of Voice

## 1. Triết lý giao diện

- **Phong cách:** **Liquid Glass / Soft Pastel** — dịu mắt, ấm áp, an tâm cho mẹ bầu, hỗ trợ đầy đủ **Light Mode** và **Dark Mode** (`.dark`).
- **Font chữ:** `"Be Vietnam Pro"` (đã cài qua `@fontsource/be-vietnam-pro`), tối ưu hiển thị dấu tiếng Việt.

## 2. Bảng màu (Tokens trong `src/index.css`)

| Token | Light Mode | Dark Mode | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| `--color-primary` | `#F8A4B8` | `#F8A4B8` | Màu nhấn chính (CTA, icon active, highlight) |
| `--color-primary-light` | `#FDE2E9` | `#35232D` | Nền badge, pill, hover nhẹ |
| `--color-primary-dark` | `#E8899E` | `#E8899E` | Trạng thái nhấn / border nổi bật |
| `--color-secondary` | `#D4B8E0` | `#B998C8` | Màu phụ (lavender dịu) |
| `--color-bg-soft` | `#FFF5F7` | `#1E141A` | Nền trang tổng thể |
| `--color-bg-card` | `#FFFFFF` | `#2A1D24` | Nền card / panel |
| `--color-text-main` | `#4A3540` | `#FDF2F5` | Chữ chính |
| `--color-text-muted` | `#8B7080` | `#C5AAB8` | Chữ phụ, mô tả, timestamp |
| `--color-success` | `#7DC9A0` | `#7DC9A0` | Trạng thái bình thường / hoàn thành |
| `--color-warning` | `#F5C87A` | `#F5C87A` | Cảnh báo nhẹ, cần chú ý |
| `--color-danger` | `#E88B8B` | `#E88B8B` | Dấu hiệu nguy hiểm / lỗi nghiêm trọng |

## 3. Liquid Glass Utility Classes (`src/index.css`)

**Bắt buộc dùng các class có sẵn — không tự viết backdrop-filter hay box-shadow tương tự từ đầu.**

| Class | Dùng cho |
| :--- | :--- |
| `.liquid-glass-canvas` | Nền trang toàn cục (background gradient cố định) |
| `.soft-shadow` | Đổ bóng nhẹ dạng hồng cho card/panel |
| `.liquid-glass-card` | Card chính, panel nổi bật (backdrop-filter blur) |
| `.liquid-glass-subcard` | Panel lồng bên trong card, inset surface |
| `.liquid-glass-input` | Ô nhập liệu (input, textarea, select) |
| `.liquid-glass-bar` | Header, top bar, sidebar chrome |
| `.liquid-glass-nav` | Bottom navigation bar nổi, audio pill |
| `.liquid-glass-active-pill` | Pill chỉ tab đang active (kiểu iOS 26) |
| `.liquid-glass-modal` | Sheet / modal / drawer nổi trên nền |
| `.liquid-glass-backdrop` | Overlay mờ phía sau modal |
| `.liquid-glass-rose` | Banner/accent có màu hồng nổi bật |
| `.liquid-glass-btn` | Nút thứ cấp (secondary), nút ghost |
| `.liquid-glass-btn-primary` | Nút chính (CTA), màu hồng đậm |
| `.liquid-skeleton-shimmer` | Skeleton loading placeholder |
| `.no-scrollbar` | Ẩn thanh cuộn |
| `.audio-wave-bar` / `.audio-wave-paused` | Thanh sóng equalizer audio |

## 4. Quy tắc UI khi vibe code

- **Dùng CSS variables & Tailwind utilities nhất quán:** Ưu tiên dùng token có sẵn (`--color-*`) và Liquid Glass classes ở trên, tránh hardcode màu hoặc viết lại backdrop-filter từ đầu.
- **Mobile-first & Touch-friendly:** Các nút bấm chính, tab bar, nút đếm thai máy/cơn gò cần kích thước chạm thoải mái (tối thiểu `44px` chiều cao).
- **Trạng thái rõ ràng:** Mọi tác vụ bất đồng bộ (gọi API đọc phiếu siêu âm, lưu dữ liệu) phải có trạng thái Loading, Empty state thân thiện và Error message dễ hiểu.
- **Tương phản Dark Mode:** Mọi component mới đều phải kiểm tra hiển thị ở cả Light và `.dark`.

## 5. Tone & Voice (Ngôn ngữ nội dung)

- **Tiếng Việt chuẩn, ấm áp, trấn an:** Xưng hô `"Mẹ"` và `"bé"` (hoặc `"Mẹ kiểm tra lại..."`).
- **Không gây hoang mang:** Khi hiển thị cảnh báo hoặc số liệu bất thường, dùng giọng văn bình tĩnh, khuyên tham khảo bác sĩ sản khoa thay vì kết luận bệnh lý.
- **Đơn vị rõ ràng:** Tuổi thai (`tuần + ngày`), cân nặng (`g` hoặc `kg`), sinh trắc (`mm`), nước ối (`cm`), nhịp tim thai (`lần/phút`).
