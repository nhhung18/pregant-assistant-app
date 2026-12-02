# CLAUDE.md — An Tâm Pregnancy Assistant

> Đây là file hướng dẫn chính cho AI Agent (Claude Code và các agent khác). Đọc file này TRƯỚC KHI làm bất kỳ thay đổi nào.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Zustand + `idb-keyval` (IndexedDB), `lucide-react`, `motion`, Three.js, `vite-plugin-pwa`.
- **Backend (Mục tiêu):** FastAPI (Python), Uvicorn, Pydantic v2, `google-genai`. File `server.ts` (Express) ở root là prototype cũ — **không mở rộng thêm**, mọi API mới vào `backend/` FastAPI.
- **Database:** PostgreSQL (async SQLAlchemy + Alembic).

## Cấu trúc thư mục quan trọng

```
src/
├── components/     # UI tabs & modals (PascalCase.tsx)
├── data/           # Dữ liệu tham chiếu (intergrowthReference, dangerSigns, pregnancyData)
├── hooks/          # Custom hooks (usePregnancyDating.ts)
├── store/          # Zustand store: usePregnancyStore.ts (nguồn chân lý phía client)
├── three/          # Three.js 3D fetus rendering
├── utils/          # Pure functions (obstetricEngine, fetalGrowth, formatDate, audioSynth)
└── index.css       # CSS tokens & Liquid Glass utility classes
docs/
├── architecture.md   # Kiến trúc hệ thống, luồng dữ liệu
├── conventions.md    # Coding conventions & checklist hoàn thành
└── design-system.md  # Màu sắc, Liquid Glass classes, tone of voice
AGENTS.md             # Nguyên tắc làm việc chi tiết cho agent
```

## Nguyên tắc bắt buộc

1. **Đọc trước khi sửa** — kiểm tra `usePregnancyStore.ts`, `obstetricEngine.ts`, `src/index.css` trước khi viết code mới.
2. **UI tiếng Việt** — toàn bộ copy, label, thông báo lỗi dùng tiếng Việt thân thiện, xưng hô "Mẹ" / "bé".
3. **Dùng Liquid Glass classes** — xem bảng class trong `docs/design-system.md`. **Không hardcode** màu hay backdrop-filter tương tự.
4. **An toàn y khoa** — không đưa ra chẩn đoán khẳng định, kiểm tra `consentHealthData === true` trước khi xử lý ảnh siêu âm.
5. **Phạm vi gọn gàng** — chỉ sửa phần liên quan đến task, không tự ý refactor hàng loạt.
6. **Xác minh trước khi done** — chạy `npm run lint` (`tsc --noEmit`) và `npm run build` sau mọi thay đổi frontend.

## Quy trình nhanh khi thêm feature

1. **Store** — thêm field vào interface + action trong `usePregnancyStore.ts`, cập nhật `partialize`.
2. **Logic** — pure function trong `src/utils/`, thêm unit test nếu cần.
3. **UI** — dùng Liquid Glass classes (xem `docs/design-system.md`), `IOS_SPRING`, `usePregnancyDating()`.
4. **Verify** — `npm run lint && npm run build`, kiểm tra Light/Dark mode.

Chi tiết từng bước → `AGENTS.md` mục 3.

## Tài liệu tham khảo

- Kiến trúc + store data model + navigation pattern: `docs/architecture.md`
- Design system & Liquid Glass classes: `docs/design-system.md`
- Boilerplate component + animation + checklist: `docs/conventions.md`
- FastAPI backend setup, schemas, migration: `docs/backend.md`
- Nguyên tắc agent đầy đủ + feature checklist: `AGENTS.md`
