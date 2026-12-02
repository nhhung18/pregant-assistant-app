# Kiến trúc hệ thống — An Tâm Pregnancy Assistant

## 1. Tổng quan kiến trúc

Hệ thống theo mô hình **Local-first PWA + FastAPI Backend + PostgreSQL**:

```text
[React 19 PWA (Vite + Zustand + idb-keyval)]
        │
        │  HTTPS / REST JSON (/api/*)
        ▼
[FastAPI Backend (Python + Uvicorn)]
   ├── AI / OCR Service (Google Gemini API)
   └── Data & Sync API  ──► [PostgreSQL]
```

## 2. Frontend (`src/`)

- **State Management (`src/store/usePregnancyStore.ts`):**
  - Dùng Zustand làm nguồn chân lý phía client, persist xuống IndexedDB thông qua `idb-keyval` để hoạt động mượt mà offline (PWA).
- **Domain Logic (`src/utils/`):**
  - `obstetricEngine.ts`: Tính toán tuổi thai (GA), ngày dự sinh (EDD), tam cá nguyệt và các mốc sản khoa.
  - `fetalGrowth.ts`: Đối chiếu chỉ số sinh trắc thai nhi (BPD, HC, AC, FL, EFW) theo chuẩn tham chiếu Intergrowth-21st.
  - `formatDate.ts`: Tiện ích định dạng ngày tháng.
  - `audioSynth.ts`: Tổng hợp âm thanh nhịp tim thai (Web Audio API).
- **Dữ liệu tham chiếu (`src/data/`):**
  - `intergrowthReference.ts`: Bảng chuẩn tham chiếu sinh trắc Intergrowth-21st (dùng bởi `fetalGrowth.ts`).
  - `dangerSigns.ts`: Danh sách dấu hiệu cảnh báo cần liên hệ bác sĩ/cơ sở y tế.
  - `pregnancyData.ts`: Dữ liệu tham chiếu thai kỳ tổng hợp (mốc phát triển theo tuần, v.v.).
- **Custom Hooks (`src/hooks/`):**
  - `usePregnancyDating.ts`: Hook tính tuổi thai và ngày dự sinh từ dữ liệu store.
- **3D Visualization (`src/three/` & `src/components/BabyWomb3D.tsx`):**
  - Render thai nhi 3D trong tử cung theo tuần tuổi thai bằng Three.js + Web Worker (`fetusSdf.worker.ts`).
- **UI Tabs & Modals (`src/components/`):**
  - Tabs chính: `HomeTab`, `JournalTab`, `ToolsTab`, `DiscoverTab`, `AppointmentTab`, `NotificationsTab`, `ProfileTab`.
  - Modals/Tools chuyên biệt: `UltrasoundCameraModal`, `KickCounter`, `ContractionTimer`, `PdfExportModal`, `SosModal`, `OnboardingModal`.

## 3. Backend (`backend/` — FastAPI + PostgreSQL)

> **Trạng thái chuyển đổi:** Hiện có `server.ts` (Express) chứa endpoint `POST /api/read-ultrasound`. Toàn bộ backend mới sẽ phát triển bằng **FastAPI** kết hợp **PostgreSQL**.

### Tổ chức đề xuất cho `backend/`

```text
backend/
├── app/
│   ├── main.py             # FastAPI app, CORS, lifespan, router mounting
│   ├── core/
│   │   ├── config.py       # Pydantic Settings (DATABASE_URL, GEMINI_API_KEY)
│   │   └── database.py     # Async SQLAlchemy engine & session dependency
│   ├── models/             # SQLAlchemy ORM models (PostgreSQL tables)
│   ├── schemas/            # Pydantic v2 request/response schemas
│   ├── routers/            # API routes (/api/read-ultrasound, /api/health, ...)
│   └── services/           # Business logic & Gemini integration
├── alembic/                # Database migrations cho PostgreSQL
├── pyproject.toml          # Dependencies (uv / pip)
└── alembic.ini
```

### Quy ước API

- Tất cả API endpoint đặt dưới prefix `/api/`.
- Validate input/output nghiêm ngặt bằng Pydantic v2.
- Endpoint `/api/read-ultrasound`:
  - Kiểm tra `consentHealthData === true` (trả về `403` nếu chưa đồng ý).
  - Xử lý ảnh base64 trong bộ nhớ (in-memory), **không lưu ảnh gốc xuống disk hay PostgreSQL**.
  - Trả về JSON cấu trúc chuẩn (`examDate`, `gaWeeks`, `gaDays`, `bpdMm`, `hcMm`, `acMm`, `flMm`, `efwGrams`, `fetalHeartRate`, `afiCm`, `unitsDetected`, `fields`).
