# Doppler & Urine Checkup Expansion — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a mom record and review umbilical-artery Doppler indices and urine dipstick results at each prenatal checkup, with the same manual-entry + AI-scan + abnormality-flag treatment the app already gives fetal biometry.

**Architecture:** Extend the existing `CheckupResult` record with optional Doppler and urine fields; add pure flag functions (Doppler, urine) beside the other obstetric threshold logic following the project's "cần bác sĩ duyệt" constant convention; surface the fields in the add-checkup form and detail view in `AppointmentTab.tsx`; extend the ultrasound AI scan to extract Doppler values (urine stays manual — it is a separate lab slip, not on the ultrasound image).

**Tech Stack:** React 19 + TypeScript, Zustand (persist via idb-keyval), Tailwind v4. No test runner is installed — pure logic is verified by hand-rolled `run*UnitTests()` functions executed with `tsx`, matching `src/utils/fetalGrowth.test.ts`; types by `npm run lint` (`tsc --noEmit`); UI by `npm run dev` in a browser.

**Spec:** anh Hà's requirement list captured in conversation (2026-12-01): "Đọc chỉ số từ kết quả siêu âm: Cân nặng, Doppler mạch (Kiểm tra bất thường)" and "Một số kết quả sau khi đi khám như siêu âm, nước tiểu → tự nhập vào app để tự theo dõi". No standalone spec file exists; the design decisions this plan locks in are listed under Global Constraints.

## Global Constraints

- All clinical thresholds are placeholders pending doctor approval: every new threshold constant carries a `// TODO: cần bác sĩ duyệt` comment and conservative, non-diagnostic wording, exactly like `OGTT_THRESHOLD_*` in `src/utils/obstetricEngine.ts`.
- Warning copy never diagnoses; it states the value touched/exceeded a reference threshold and tells the mom to consult her doctor (match tone of existing BP 140/90 copy in `AppointmentTab.tsx`).
- All new `CheckupResult` fields are optional (`?`) so existing persisted records and the v2 schema stay valid without a migration.
- New fields are added to `exportFullDataJSON`/`importFullData` coverage implicitly via the full `checkupResults` array already being exported — no per-field work needed.
- UI strings are Vietnamese, matching surrounding copy.

## Review Focus

- Doppler flag called with a GA before 30 weeks: S/D naturally runs higher early, so a fixed threshold must not fire a false "bất thường" in the 2nd trimester → pinned in Task 1 test `flagUmbilicalDoppler` early-GA case.
- Urine level entered as the empty/`neg` value: must read as "không có" and never flag → pinned in Task 2 test `flagUrineDipstick` negative case.
- AI scan returning a Doppler field as `null` (not present on the slip): must leave the form field blank, not write `0` or `NaN` → pinned in Task 3 test for the null-coalescing map.
- A checkup saved with no Doppler and no urine fields: detail view must render exactly as before (no empty Doppler/urine sections) → pinned in Task 1 flag functions returning `abnormal:false` + Task 2/3 conditional rendering checked in browser.
- Doppler value typed with a comma decimal ("1,4"): `Number("1,4")` is `NaN`; the existing `numOrUndef` helper already drops it to `undefined` — reuse that helper, do not hand-roll parsing → verified by reusing `numOrUndef` in Task 2.

---

### Task 1: Doppler + urine types and flag logic

**Files:**
- Modify: `src/store/usePregnancyStore.ts` (the `CheckupResult` interface, ~L118-138)
- Modify: `src/utils/obstetricEngine.ts` (append new types, constants, functions)
- Create: `src/utils/obstetricEngine.test.ts`
- Create: `scripts/run-tests.ts`

**Interfaces:**
- Produces:
  - `type UrineDipstickLevel = 'neg' | 'trace' | '1+' | '2+' | '3+' | '4+'`
  - `interface DopplerFlag { abnormal: boolean; message: string }`
  - `interface UrineFlag { proteinPositive: boolean; glucosePositive: boolean; message: string }`
  - `function flagUmbilicalDoppler(gaWeeks: number, umbASd?: number, umbAPi?: number): DopplerFlag`
  - `function flagUrineDipstick(protein?: UrineDipstickLevel, glucose?: UrineDipstickLevel): UrineFlag`
  - `CheckupResult` gains optional: `umbASd?: number; umbAPi?: number; umbARi?: number; mcaPi?: number; urineProtein?: UrineDipstickLevel; urineGlucose?: UrineDipstickLevel`
  - `function runObstetricEngineUnitTests(): boolean`

- [ ] **Step 1: Write the failing test** in `src/utils/obstetricEngine.test.ts`, exporting `runObstetricEngineUnitTests()` in the throw-on-failure style of `fetalGrowth.test.ts`, asserting:

```ts
// Doppler: no values → not abnormal
assert(flagUmbilicalDoppler(32).abnormal === false);
// Doppler: S/D 2.1 at week 24 (early, naturally higher) → not abnormal
assert(flagUmbilicalDoppler(24, 2.1).abnormal === false);
// Doppler: S/D 3.6 at week 34 → abnormal, message mentions bác sĩ
const d = flagUmbilicalDoppler(34, 3.6);
assert(d.abnormal === true && /bác sĩ/.test(d.message));
// Doppler: PI 1.6 at week 34 → abnormal
assert(flagUmbilicalDoppler(34, undefined, 1.6).abnormal === true);
// Urine: nothing / neg → not positive
assert(flagUrineDipstick().proteinPositive === false);
assert(flagUrineDipstick('neg', 'neg').glucosePositive === false);
// Urine: protein 2+ → proteinPositive, message mentions bác sĩ
const u = flagUrineDipstick('2+');
assert(u.proteinPositive === true && /bác sĩ/.test(u.message));
```

- [ ] **Step 2: Create `scripts/run-tests.ts`** that imports `runFetalGrowthUnitTests` and `runObstetricEngineUnitTests`, calls each inside try/catch, prints `PASS`/`FAIL <name>: <err>`, and `process.exit(1)` on any failure.

- [ ] **Step 3: Run the runner to verify the new test fails**

Run: `npx tsx scripts/run-tests.ts`
Expected: FAIL — `flagUmbilicalDoppler is not a function` (or tsc import error).

- [ ] **Step 4: Implement the types, constants, and functions** in `src/utils/obstetricEngine.ts`.

Thresholds as approved-pending constants: `DOPPLER_UMB_SD_HIGH = 3.0 // TODO: cần bác sĩ duyệt` and `DOPPLER_UMB_PI_HIGH = 1.4 // TODO: cần bác sĩ duyệt`. `flagUmbilicalDoppler` only evaluates thresholds when `gaWeeks >= 30` (before that, return `{abnormal:false, message:''}`); flags when a provided `umbASd >= DOPPLER_UMB_SD_HIGH` or `umbAPi >= DOPPLER_UMB_PI_HIGH`. `flagUrineDipstick` treats any level other than `undefined`/`'neg'`/`'trace'` as positive for that analyte.

- [ ] **Step 5: Add the new optional fields** to the `CheckupResult` interface in `src/store/usePregnancyStore.ts` (import `UrineDipstickLevel` from `../utils/obstetricEngine`).

- [ ] **Step 6: Run the runner + lint to verify pass**

Run: `npx tsx scripts/run-tests.ts && npm run lint`
Expected: `PASS` printed, tsc exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/utils/obstetricEngine.ts src/utils/obstetricEngine.test.ts scripts/run-tests.ts src/store/usePregnancyStore.ts
git commit -m "feat: add Doppler/urine checkup fields and flag logic"
```

---

### Task 2: Doppler + urine in the add-checkup form and detail view

**Files:**
- Modify: `src/components/AppointmentTab.tsx` (form state + `openAddCheckup` reset + `handleSaveCheckupResult` payload + the add-form JSX + the detail metrics/section JSX)

**Interfaces:**
- Consumes: `CheckupResult` new fields and `flagUmbilicalDoppler`, `flagUrineDipstick`, `UrineDipstickLevel` from Task 1; the existing `numOrUndef` helper inside `handleSaveCheckupResult`.
- Produces: none (UI only).

- [ ] **Step 1: Add form state** — `umbASd`, `umbAPi`, `umbARi`, `mcaPi` (string, like `bpdMm`) and `urineProtein`, `urineGlucose` (`UrineDipstickLevel`, default `'neg'`); reset all in `openAddCheckup`.

- [ ] **Step 2: Extend `handleSaveCheckupResult` payload** — add `umbASd: numOrUndef(umbASd)` (and the other three Doppler numbers via `numOrUndef`), and `urineProtein: urineProtein === 'neg' ? undefined : urineProtein` (same for `urineGlucose`).

- [ ] **Step 3: Add form inputs** — a "Doppler động mạch rốn" group with number inputs (S/D, PI, RI, MCA PI) and a "Xét nghiệm nước tiểu" group with two selects over `UrineDipstickLevel`, placed after the AFI field, following the existing input markup.

- [ ] **Step 4: Add detail-view rendering** — in the detail screen, when the selected result has any Doppler field, render a Doppler section showing the values and, if `flagUmbilicalDoppler(result.gaWeeks, result.umbASd, result.umbAPi).abnormal`, the warning card styled like the existing 140/90 BP warning; when it has `urineProtein`/`urineGlucose`, render a urine section with `flagUrineDipstick(...)` warning. Render nothing for absent fields.

- [ ] **Step 5: Verify in browser**

Run: `npm run dev`
Expected: Add a checkup at GA ≥ 30 with S/D = 3.6 and protein = 2+ → detail shows both values and both "hỏi bác sĩ" warnings; add one at GA 24 with S/D = 2.1 and urine neg → values show (Doppler) with no warning and no urine section.

- [ ] **Step 6: Run lint**

Run: `npm run lint`
Expected: exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/components/AppointmentTab.tsx
git commit -m "feat: enter and display Doppler and urine results in checkups"
```

---

### Task 3: AI scan extracts Doppler indices

**Files:**
- Modify: `src/components/UltrasoundCameraModal.tsx` (`UltrasoundAiResponse` interface, the field-definitions array ~L49-53, the top-level value map ~L160-164)
- Modify: `src/components/AppointmentTab.tsx` (the handler that receives extracted values and fills the add-form — the `scan_ai` path)

**Interfaces:**
- Consumes: the Doppler form setters from Task 2; `CheckupResult` Doppler fields from Task 1.
- Produces: none.

- [ ] **Step 1: Write the failing test** — add to `src/utils/obstetricEngine.test.ts` a `coalesceAiNumber(raw: number | null | undefined): number | undefined` helper assertion: `coalesceAiNumber(null) === undefined`, `coalesceAiNumber(1.4) === 1.4`, `coalesceAiNumber(0) === undefined` (0 is not a real Doppler reading). Implement `coalesceAiNumber` in `src/utils/obstetricEngine.ts` and export it.

- [ ] **Step 2: Run the runner to verify fail then pass**

Run: `npx tsx scripts/run-tests.ts`
Expected: FAIL (`coalesceAiNumber is not a function`), then PASS after implementing.

- [ ] **Step 3: Extend `UltrasoundAiResponse`** with `umbASd?`, `umbAPi?`, `umbARi?`, `mcaPi?` (`number | null`) and add their definitions to the field-definitions array and top-level value map so the modal surfaces them as editable extracted fields.

- [ ] **Step 4: Fill Doppler form fields from the scan result** in the `AppointmentTab` scan handler using `coalesceAiNumber`, so a `null` leaves the field blank.

- [ ] **Step 5: Verify in browser**

Run: `npm run dev`
Expected: Open AI scan, upload any image; the Doppler fields appear in the editable extracted-field list; confirming carries non-null Doppler values into the add-form and blanks for nulls.

- [ ] **Step 6: Run runner + lint**

Run: `npx tsx scripts/run-tests.ts && npm run lint`
Expected: `PASS`, tsc exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/components/UltrasoundCameraModal.tsx src/components/AppointmentTab.tsx src/utils/obstetricEngine.ts src/utils/obstetricEngine.test.ts
git commit -m "feat: extract Doppler indices from ultrasound AI scan"
```
