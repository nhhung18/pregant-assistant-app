# Quy chuẩn Code & Checklist cho Agent

## 1. Frontend (React + TypeScript)

- **Đặt tên:**
  - Component & file component: `PascalCase.tsx` (ví dụ `JournalTab.tsx`, `SosModal.tsx`).
  - Hooks: `camelCase` bắt đầu bằng `use` (ví dụ `usePregnancyDating.ts`).
  - Utils & data: `camelCase.ts` (ví dụ `obstetricEngine.ts`).
- **TypeScript:**
  - Không dùng `any` nếu có thể định nghĩa interface/type rõ ràng.
  - Mọi thay đổi phải pass `npm run lint` (`tsc --noEmit`).
- **State & Logic:**
  - Logic tính toán sản khoa phải đặt trong `src/utils/` (pure functions) để dễ viết unit test, không nhét công thức phức tạp trực tiếp vào JSX.
  - State dùng chung toàn app đặt trong `src/store/usePregnancyStore.ts`; state cục bộ của UI (đóng/mở modal, input tạm) dùng `useState`.

## 2. Backend (FastAPI + PostgreSQL)

- **Cấu trúc & Chuẩn Python:**
  - Dùng type hints đầy đủ (Python 3.11+) và Pydantic v2 cho toàn bộ request/response schema.
  - Tách biệt rõ `routers/` (HTTP layer) — `services/` (business logic, AI calls) — `models/` (SQLAlchemy ORM).
- **PostgreSQL & Migrations:**
  - Mọi thay đổi schema bảng phải đi qua Alembic migration, không sửa DB thủ công bằng SQL rời rạc.
  - Dùng async session (`asyncpg` + SQLAlchemy 2.0 `AsyncSession`), không block event loop của FastAPI.
  - Luôn dùng parameterized queries qua ORM/SQLAlchemy, tuyệt đối không nối chuỗi SQL.
- **Bảo mật & Dữ liệu nhạy cảm:**
  - Không commit `.env`, `GEMINI_API_KEY`, hay `DATABASE_URL` chứa mật khẩu thật lên git.
  - Không log payload chứa ảnh y tế hoặc thông tin cá nhân nhạy cảm ra console/file log.

## 3. Checklist trước khi Agent báo hoàn thành task

- [ ] Đã kiểm tra tác động lên Light Mode & Dark Mode (nếu sửa UI).
- [ ] Đã giữ nguyên/đảm bảo disclaimer y khoa và kiểm tra consent (nếu liên quan dữ liệu sức khỏe/AI).
- [ ] Đã chạy `npm run lint` (`tsc --noEmit`) và `npm run build` không lỗi (nếu sửa Frontend).
- [ ] Đã chạy test liên quan nếu chạm vào `src/utils/obstetricEngine.ts` hoặc `src/utils/fetalGrowth.ts`.
- [ ] Không để lại code thừa, `console.log` debug, hoặc file tạm ngoài phạm vi task.
