# Backend Guide — FastAPI + PostgreSQL

> Hướng dẫn dành cho Agent khi xây dựng hoặc mở rộng backend FastAPI của **An Tâm Pregnancy Assistant**.
>
> **Trạng thái hiện tại:** `server.ts` (Express + TypeScript) đang xử lý `POST /api/read-ultrasound`.
> Mục tiêu: migrate sang `backend/` (FastAPI + Python), **không thêm endpoint mới vào `server.ts`**.

---

## 1. Cài đặt & Chạy backend local

### Yêu cầu
- Python **3.11+**
- [`uv`](https://docs.astral.sh/uv/) (trình quản lý package/venv khuyên dùng) hoặc `pip`
- PostgreSQL đang chạy local (port 5432)

### Khởi tạo lần đầu

```bash
cd backend

# Cài dependencies bằng uv
uv sync

# Hoặc dùng pip
pip install -e ".[dev]"

# Tạo file .env từ mẫu
cp .env.example .env
# → Điền GEMINI_API_KEY và DATABASE_URL vào .env

# Chạy Alembic migration lần đầu
uv run alembic upgrade head

# Khởi động dev server
uv run uvicorn app.main:app --reload --port 8000
```

### Biến môi trường (`.env`)

```dotenv
GEMINI_API_KEY=your_gemini_key_here
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/antam
ENVIRONMENT=development     # development | production
CORS_ORIGINS=http://localhost:5173
```

> **Không commit `.env`** — đã có trong `.gitignore`.

### Vite proxy (dev)

Trong `vite.config.ts`, thêm proxy để frontend gọi `/api/*` sang FastAPI:

```ts
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
```

---

## 2. Cấu trúc thư mục `backend/`

```text
backend/
├── app/
│   ├── main.py                 # FastAPI app: CORS, lifespan, router mounting
│   ├── core/
│   │   ├── config.py           # Pydantic Settings (đọc .env)
│   │   └── database.py         # Async SQLAlchemy engine + AsyncSession dependency
│   ├── models/                 # SQLAlchemy ORM models (PostgreSQL tables)
│   │   └── __init__.py
│   ├── schemas/                # Pydantic v2 request/response schemas
│   │   └── ultrasound.py
│   ├── routers/                # API route handlers (HTTP layer only)
│   │   ├── __init__.py
│   │   ├── health.py           # GET /api/health
│   │   └── ultrasound.py       # POST /api/read-ultrasound
│   └── services/               # Business logic, Gemini calls (không phụ thuộc HTTP)
│       └── gemini_ocr.py
├── alembic/
│   ├── env.py
│   └── versions/               # Migration files (auto-generated)
├── tests/
│   └── test_ultrasound.py
├── pyproject.toml              # Dependencies + tool config
├── alembic.ini
└── .env.example
```

---

## 3. `app/main.py` — Boilerplate

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routers import health, ultrasound


@asynccontextmanager
async def lifespan(app: FastAPI):
    # startup: khởi tạo DB pool, v.v.
    yield
    # shutdown: cleanup


app = FastAPI(title="An Tâm API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(ultrasound.router, prefix="/api")
```

---

## 4. `app/core/config.py`

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    GEMINI_API_KEY: str
    DATABASE_URL: str
    ENVIRONMENT: str = "development"
    CORS_ORIGINS: list[str] = ["http://localhost:5173"]

    model_config = {"env_file": ".env"}


settings = Settings()
```

---

## 5. `app/core/database.py`

```python
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session
```

---

## 6. Endpoint `POST /api/read-ultrasound`

### Mục đích
Nhận ảnh phiếu siêu âm base64 từ frontend, gọi Gemini OCR, trả về JSON sinh trắc thai nhi.

### Pydantic Schemas (`app/schemas/ultrasound.py`)

```python
from pydantic import BaseModel
from typing import Optional


class UltrasoundRequest(BaseModel):
    imageBase64: str            # base64 string (có thể có prefix data:image/...;base64,)
    mimeType: str = "image/jpeg"
    consentHealthData: bool
    consentAiImprovement: bool = False


class UltrasoundField(BaseModel):
    key: str
    value: Optional[str] = None
    confidence: float
    note: Optional[str] = None


class UnitsDetected(BaseModel):
    bpd: Optional[str] = None
    hc: Optional[str] = None
    ac: Optional[str] = None
    fl: Optional[str] = None
    efw: Optional[str] = None
    afi: Optional[str] = None


class UltrasoundResponse(BaseModel):
    examDate: Optional[str] = None      # YYYY-MM-DD
    gaWeeks: Optional[float] = None
    gaDays: Optional[float] = None
    bpdMm: Optional[float] = None
    hcMm: Optional[float] = None
    acMm: Optional[float] = None
    flMm: Optional[float] = None
    efwGrams: Optional[float] = None
    fetalHeartRate: Optional[float] = None
    afiCm: Optional[float] = None
    unitsDetected: UnitsDetected
    fields: list[UltrasoundField]
    retainedForAiImprovement: bool = False
```

### Router (`app/routers/ultrasound.py`)

```python
from fastapi import APIRouter, HTTPException
from app.schemas.ultrasound import UltrasoundRequest, UltrasoundResponse
from app.services.gemini_ocr import extract_ultrasound_data

router = APIRouter()


@router.post("/read-ultrasound", response_model=UltrasoundResponse)
async def read_ultrasound(payload: UltrasoundRequest):
    if not payload.consentHealthData:
        raise HTTPException(
            status_code=403,
            detail="Mẹ cần đồng ý cho phép xử lý dữ liệu sức khỏe thai kỳ trước khi sử dụng tính năng đọc phiếu siêu âm.",
        )

    result = await extract_ultrasound_data(
        image_base64=payload.imageBase64,
        mime_type=payload.mimeType,
    )
    result["retainedForAiImprovement"] = False  # Privacy: không giữ lại ảnh
    return result
```

### Service (`app/services/gemini_ocr.py`)

```python
import json
from google import genai
from google.genai import types
from app.core.config import settings

PROMPT = """Bạn là công cụ OCR cho phiếu siêu âm thai tiếng Việt/Anh.
Quy tắc: chỉ trích xuất số IN/VIẾT trên phiếu, không suy đoán, không chẩn đoán.
Trường không đọc được → null. Sinh trắc (BPD/HC/AC/FL) đơn vị mm.
Nếu phiếu ghi cm → quy đổi sang mm, ghi note bằng tiếng Việt thân thiện."""


async def extract_ultrasound_data(image_base64: str, mime_type: str) -> dict:
    clean_b64 = image_base64.split(",")[1] if "," in image_base64 else image_base64

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    response = await client.aio.models.generate_content(
        model="gemini-2.5-flash",
        contents=[
            types.Part.from_bytes(data=__import__("base64").b64decode(clean_b64), mime_type=mime_type),
            types.Part.from_text(PROMPT),
        ],
        config=types.GenerateContentConfig(response_mime_type="application/json"),
    )
    return json.loads(response.text or "{}")
```

---

## 7. Quy trình Alembic Migration

```bash
# Tạo migration mới sau khi thêm/sửa SQLAlchemy model
uv run alembic revision --autogenerate -m "add_xxx_table"

# Xem migration sẽ làm gì (dry-run)
uv run alembic upgrade head --sql

# Áp dụng migration
uv run alembic upgrade head

# Rollback 1 bước
uv run alembic downgrade -1
```

> **Quy tắc:** Mọi thay đổi schema PostgreSQL đều phải đi qua Alembic. Không sửa DB bằng SQL thủ công.

---

## 8. Checklist khi thêm endpoint mới

- [ ] Viết Pydantic schema (request + response) trong `app/schemas/`.
- [ ] Viết business logic trong `app/services/` (không phụ thuộc HTTP).
- [ ] Viết route handler trong `app/routers/` (gọi service, raise `HTTPException`).
- [ ] Mount router trong `app/main.py`.
- [ ] Viết test trong `tests/`.
- [ ] Nếu thêm bảng DB: tạo ORM model trong `app/models/`, chạy `alembic revision --autogenerate`.
- [ ] Chạy `uv run pytest` trước khi done.

---

## 9. Lệnh thường dùng

```bash
# Chạy dev server (auto-reload)
uv run uvicorn app.main:app --reload --port 8000

# Xem API docs (Swagger UI)
open http://localhost:8000/docs

# Xem OpenAPI spec
open http://localhost:8000/openapi.json

# Chạy tests
uv run pytest

# Type-check
uv run mypy app/

# Lint
uv run ruff check app/
```
