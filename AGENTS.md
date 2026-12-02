# AGENTS.md — An Tâm Pregnancy Assistant

Hướng dẫn bắt buộc cho AI Agent khi phát triển, sửa lỗi hoặc mở rộng dự án **An Tâm Pregnancy Assistant** (`an-tam-pregnancy-app`).

## 1. Tech Stack chính thức

- **Frontend:** React 19, TypeScript, Vite 8 (`@vitejs/plugin-react`), Tailwind CSS v4 (`@tailwindcss/vite`), Zustand (`idb-keyval` cho local persistence), `lucide-react`, `motion`, Three.js, `vite-plugin-pwa`.
- **Backend (Mục tiêu):** **FastAPI (Python)** chạy bằng Uvicorn, Pydantic v2, `google-genai` (Python SDK) cho các tác vụ AI/OCR.
  - *Lưu ý chuyển đổi:* File `server.ts` (Express) ở root là bản prototype cũ đang xử lý `POST /api/read-ultrasound`. Khi xây dựng hoặc migrate backend, ưu tiên triển khai trên `backend/` với FastAPI và cập nhật Vite proxy (`/api`) trỏ về FastAPI; không mở rộng thêm tính năng mới vào `server.ts`.
- **Database:** **PostgreSQL** (kết nối từ FastAPI qua SQLAlchemy async / `asyncpg`, quản lý schema migration bằng Alembic).

## 2. Nguyên tắc làm việc của Agent

1. **Đọc trước khi sửa:** Luôn kiểm tra file liên quan (`src/store/usePregnancyStore.ts`, `src/utils/obstetricEngine.ts`, `src/index.css`, v.v.) trước khi viết code mới để tái sử dụng logic sẵn có.
2. **An toàn y khoa & Quyền riêng tư (Bắt buộc):**
   - Ứng dụng hỗ trợ theo dõi thai kỳ — **không** đưa ra chẩn đoán y khoa khẳng định; luôn giữ disclaimer và ngôn ngữ tham khảo nhẹ nhàng.
   - Các API xử lý dữ liệu sức khỏe nhạy cảm (ví dụ đọc phiếu siêu âm) phải kiểm tra cờ đồng ý (`consentHealthData === true`) trước khi xử lý.
   - **Không** log hoặc lưu trữ ảnh phiếu siêu âm gốc trên disk/database khi không có sự đồng ý rõ ràng của người dùng.
3. **Ngôn ngữ giao diện:** Toàn bộ UI copy, thông báo lỗi hiển thị cho người dùng, nhãn và ghi chú mặc định dùng **tiếng Việt** tự nhiên, thân thiện, xưng hô gần gũi ("Mẹ", "bé").
4. **Phạm vi thay đổi gọn gàng:** Chỉ sửa những phần liên quan đến yêu cầu hiện tại. Không tự ý refactor hàng loạt hoặc đổi cấu trúc thư mục khi chưa được yêu cầu.
5. **Xác minh trước khi kết thúc:**
   - Với Frontend: chạy `npm run lint` (`tsc --noEmit`) và `npm run build` (hoặc test liên quan như `obstetricEngine.test.ts`, `fetalGrowth.test.ts`) sau khi sửa code.
   - Với Backend (khi đã có `backend/`): chạy linter/typecheck và pytest cho các endpoint đã sửa.

## 3. Tài liệu tham khảo nội bộ

- Tổng quan & lệnh chạy: `README.md`
- Kiến trúc hệ thống & luồng dữ liệu: `docs/architecture.md`
- Design system & UI tokens: `docs/design-system.md`
- Quy chuẩn code & checklist: `docs/conventions.md`
