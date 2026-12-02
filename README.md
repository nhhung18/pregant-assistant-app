# MD Care — Trợ lý Theo dõi Thai kỳ

Ứng dụng web/PWA hỗ trợ mẹ bầu theo dõi tuổi thai, sinh trắc thai nhi, nhật ký khám thai, đếm cử động thai, đo cơn gò, đọc phiếu siêu âm bằng AI và trực quan hóa thai nhi 3D.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Zustand + IndexedDB (`idb-keyval`), Three.js, `motion`, `lucide-react`, `vite-plugin-pwa`.
- **Backend:** FastAPI (Python), Uvicorn, Pydantic v2, `google-genai`. *(Đang chuyển đổi từ prototype `server.ts` Express sang FastAPI).*
- **Database:** PostgreSQL (kết nối qua SQLAlchemy / Alembic ở tầng FastAPI).

## Cấu trúc thư mục chính

```text
├── src/
│   ├── components/     # Các tab & modal giao diện (Home, Journal, Tools, Discover, ...)
│   ├── data/           # Dữ liệu tham chiếu sản khoa (Intergrowth-21st, danger signs, ...)
│   ├── hooks/          # Custom React hooks (usePregnancyDating, ...)
│   ├── store/          # Zustand store (usePregnancyStore.ts) + IndexedDB persistence
│   ├── three/          # Render mô hình thai nhi 3D (Three.js / SDF / GLB)
│   ├── utils/          # Logic tính toán sản khoa, tăng trưởng thai nhi, audio, formatDate
│   └── index.css       # Tailwind v4 & CSS variables (Liquid Glass theme, Light/Dark)
├── docs/               # Tài liệu kiến trúc, design system, conventions & plans
├── backend/            # (Mục tiêu) FastAPI service + PostgreSQL models/migrations
├── server.ts           # Prototype Express server cũ (sẽ thay thế bởi FastAPI)
├── AGENTS.md           # Quy tắc dành cho AI Agent khi vibe code
└── package.json
```

## Lệnh phát triển (Frontend)

```bash
# Cài dependencies
npm install

# Kiểm tra TypeScript
npm run lint

# Build production
npm run build

# Preview bản build
npm run preview
```

> **Lưu ý:** Hiện tại `npm run dev` đang chạy `tsx server.ts` (prototype Express cũ). Khi `backend/` (FastAPI) sẵn sàng, cấu hình Vite dev server (`npm exec vite`) kết hợp proxy `/api` sang FastAPI (mặc định `http://localhost:8000`).

## Biến môi trường cần thiết

- `GEMINI_API_KEY`: API key cho Gemini (dùng ở backend để đọc phiếu siêu âm).
- `DATABASE_URL`: Chuỗi kết nối PostgreSQL cho FastAPI (ví dụ `postgresql+asyncpg://user:pass@localhost:5432/antam`).
