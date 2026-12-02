# Quy chuẩn Code & Checklist cho Agent

## 0. Boilerplate component chuẩn

Mọi tab/modal mới đều bắt đầu từ template này:

```tsx
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IconName } from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';

// Spring animation chuẩn toàn app (iOS 26 feel)
const IOS_SPRING = { type: 'spring' as const, stiffness: 440, damping: 32, mass: 0.72 } as const;

export default function MyFeatureTab() {
  const { weeks, days, trimester } = usePregnancyDating();  // tuổi thai hiện tại
  const addXxx = usePregnancyStore((s) => s.addXxx);        // action từ store
  const xxxList = usePregnancyStore((s) => s.xxxList);       // data từ store

  const [localState, setLocalState] = useState(false);       // state UI cục bộ

  return (
    <div className="...">
      {/* Dùng Liquid Glass classes, không hardcode màu */}
    </div>
  );
}
```

**`usePregnancyDating()` trả về `PregnancyDatingResult`:**

| Field | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `weeks` | `number` | Tuần tuổi thai (0–42) |
| `days` | `number` | Ngày lẻ trong tuần (0–6) |
| `trimester` | `1\|2\|3` | Tam cá nguyệt |
| `trimesterLabel` | `string` | "Tam cá nguyệt 1/2/3" |
| `eddDate` | `string` | Ngày dự sinh ISO (`YYYY-MM-DD`) |
| `lmpDate` | `string` | Ngày KCC ISO |
| `remainingDays` | `number` | Số ngày còn lại đến dự sinh |
| `progressPercent` | `number` | Tiến trình thai kỳ (0–100) |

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
- **Animation:**
  - Dùng `motion` từ `'motion/react'` (không phải `'framer-motion'`).
  - Spring chuẩn toàn app: `{ type: 'spring', stiffness: 440, damping: 32, mass: 0.72 }` — copy từ component có sẵn, không tự đặt số khác.
  - Dùng `AnimatePresence` để animate mount/unmount.
- **Icons:** `lucide-react` — tìm icon tại https://lucide.dev/icons.
- **Ngày tháng:** Dùng `getTodayISO()` từ `'../utils/formatDate'` để lấy ngày hôm nay dạng `YYYY-MM-DD`; dùng `formatFullDate()` để hiển thị.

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
