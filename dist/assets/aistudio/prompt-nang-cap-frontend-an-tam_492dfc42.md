# Prompt nâng cấp frontend An Tâm cho Google AI Studio

Cách dùng: dán **Phần 0 (Quy tắc chung)** ở đầu MỖI prompt, rồi dán **một** giai đoạn. Chạy xong, kiểm tra app, lưu bản (commit), rồi mới chuyển sang giai đoạn tiếp theo. Đừng dán tất cả một lúc: AI sẽ viết lại quá nhiều file và dễ làm hỏng phần đang chạy.

---

## Phần 0 · Quy tắc chung (dán ở đầu mỗi prompt)

```
Bạn đang nâng cấp ứng dụng PWA "An Tâm — Trợ lý thai kỳ" (React 19 + Vite + Tailwind 4 + Zustand + motion). Tuân thủ nghiêm các quy tắc sau:

1. GIỮ NGUYÊN ngôn ngữ thiết kế liquid glass hồng pastel đang có trong src/index.css. Chỉ dùng các class sẵn có: liquid-glass-canvas, liquid-glass-card, liquid-glass-subcard, liquid-glass-bar, liquid-glass-nav, liquid-glass-btn, liquid-glass-btn-primary, liquid-glass-active-pill, liquid-glass-input, liquid-glass-modal. Màu chữ chính #4A3540, chữ phụ #7A6170, hồng nhấn #E8899E / #D96B84 / #C95B75. Font Be Vietnam Pro. Không tự tạo phong cách mới, không dùng màu đậm đặc.
2. Toàn bộ chữ trên giao diện bằng tiếng Việt, gọi người dùng là "mẹ". Ngày hiển thị dạng dd/MM/yyyy hoặc dd/MM. Không viết tắt kiểu tiếng Anh (không "28w3d", dùng "28 tuần 3 ngày").
3. Chỉ sửa những file cần cho yêu cầu của giai đoạn này. Không đổi tên, không xóa tính năng ngoài phạm vi yêu cầu. Giữ cấu trúc store Zustand + persist IndexedDB hiện tại. Nếu thêm trường mới vào store, tăng version của persist và viết migrate để dữ liệu cũ không bị mất.
4. KHÔNG tự bịa số liệu y khoa, ngưỡng, phương trình hay nguồn tham khảo. Chỗ nào tôi chưa cung cấp số liệu thì để hằng số có chú thích `// TODO: cần bác sĩ duyệt` và hiển thị nhãn "Đang chờ bác sĩ duyệt" trên giao diện. Không ghi tên tổ chức (WHO, Bộ Y tế, bệnh viện…) làm nguồn nếu tôi không yêu cầu.
5. Văn bản cảnh báo y khoa phải dùng ĐÚNG câu chữ tôi đưa, không tự diễn đạt lại.
6. Mọi nút chạm tối thiểu 44px. Nút chỉ có icon phải có aria-label. Dùng thẻ <button>, <a>, <input>, <label> thật.
7. Không dùng dữ liệu giả có tên người, số điện thoại, tên bệnh viện thật.
8. Sau khi sửa, đảm bảo `npm run lint` (tsc --noEmit) và `npm run build` chạy không lỗi.
```

---

## Giai đoạn 1 · Sửa lỗi an toàn y khoa và dữ liệu

```
Giai đoạn 1: sửa lỗi an toàn và dữ liệu. Không thay đổi bố cục các trang ngoài những chỗ nêu dưới đây.

1. Đếm thai máy: hiện có 2 bản trùng logic (ToolsTab.tsx và FeatureModals.tsx). Gộp thành MỘT component dùng chung `KickCounter.tsx`. Mục tiêu 10 cử động trong 2 giờ, bỏ lựa chọn "1 tiếng (5 lần)".
   - Khi hết thời gian mà chưa đủ 10 cử động, thay toàn bộ cảnh báo cũ (đang khuyên uống nước mát, nằm nghiêng đếm lại) bằng khung cảnh báo đỏ với ĐÚNG nội dung:
     Tiêu đề: "Bé cử động ít hơn mọi ngày?"
     Nội dung: "Mẹ đừng chờ đến mai. Hãy gọi bác sĩ hoặc đến bệnh viện ngay để được kiểm tra tim thai."
     Dòng nhỏ: "Không nên tự uống nước lạnh hay ăn đồ ngọt để "đánh thức" bé rồi chờ đếm lại."
     Hai nút: "Gọi bác sĩ" (tel: số bác sĩ trong hồ sơ; nếu trống thì mở màn hình SOS) và "Gọi 115" (tel:115).
   - Khi đủ 10 cử động, KHÔNG viết "dấu hiệu bé rất khỏe mạnh". Dùng: "Đã ghi lại: 10 cử động sau {x} phút. Nếu có lúc nào mẹ thấy bé cử động khác thường, hãy đi khám ngay, kể cả khi vừa đếm đủ."
   - Bỏ chữ "Chuẩn Cardiff / WHO" ở mọi nơi.

2. Đếm cơn co: gộp 2 bản trùng thành MỘT component `ContractionTimer.tsx`.
   - Bỏ điều kiện `shouldGoHospital` chỉ dựa vào 1 cơn co. Thay bằng: lấy các cơn trong 60 phút gần nhất; nếu có ít nhất 6 cơn, khoảng cách trung bình ≤ 5 phút và thời gian trung bình ≥ 60 giây thì hiện banner: "Cơn co đã đều theo quy tắc 5-1-1. Mẹ mang túi đồ đi sinh và vào viện nhé." (đặt ngưỡng thành hằng số có `// TODO: cần bác sĩ duyệt`).
   - Nếu tuổi thai hiện tại < 37 tuần và đã ghi từ 2 cơn co trở lên trong 60 phút, hiện banner đỏ ưu tiên cao hơn: "Mẹ đang ở tuần {tuần}: hãy đến bệnh viện ngay. Cơn co đều đặn trước 37 tuần có thể là dấu hiệu sinh non. Mẹ không cần chờ đủ quy tắc 5-1-1." kèm nút "Gọi bác sĩ" và "Chỉ đường".
   - Hiển thị khối "60 phút gần nhất": số cơn, cách nhau trung bình, dài trung bình, và bảng 3 cơn gần nhất (Bắt đầu | Kéo dài | Cách cơn trước).
   - Thêm khối cố định: "Đi viện ngay, không cần đếm, nếu: vỡ ối hoặc rỉ nước âm đạo; ra máu âm đạo; đau bụng liên tục không dứt; bé cử động ít hơn thường ngày."

3. Đặt lịch khám giả lập (AppointmentTab.tsx): app chưa kết nối bệnh viện nên KHÔNG được giả vờ đặt lịch.
   - Bỏ danh sách chọn bệnh viện có tên thật, bỏ mã hẹn "AT-xxxx", bỏ nút "Mã QR Check-in".
   - Đổi chức năng thành "Ghi lịch hẹn": mẹ tự nhập ngày, giờ, nơi khám (ô văn bản tự do), ghi chú. Dòng chú thích: "Lịch do mẹ tự ghi. App nhắc mẹ trước 1 ngày."
   - Bỏ chữ "4D" trong "Siêu âm hình thái học 4D" ở mọi nơi.
   - Đổi tiêu đề "8 mốc khám thai chuẩn Bộ Y tế & BV Từ Dũ" thành "8 mốc khám thai".

4. Dữ liệu mẫu: trong usePregnancyStore.ts, trạng thái ban đầu phải RỖNG: `hasCompletedOnboarding: false`, không có hồ sơ "Minh Anh", không có bác sĩ, số điện thoại, bệnh viện, lần khám, nhật ký, vitamin, câu hỏi mẫu. Thông báo trong App.tsx hiện đang hard-code: bỏ đi, chỉ sinh thông báo từ dữ liệu thật (lịch hẹn trong 24 giờ tới, vitamin chưa uống, chưa đếm thai máy hôm nay nếu ≥ 28 tuần). Nếu muốn giữ chế độ xem thử, tạo hàm `loadDemoData()` riêng, và khi đang ở chế độ này thì hiện nhãn "Dữ liệu mẫu" cố định trên header.

5. Xóa dữ liệu: `resetAllData()` phải xóa TOÀN BỘ: profile, kickSessions, contractions, journalEntries, symptomLogs, checkupVisits, toolHistory, vitamins, doctorQuestions, favoriteBabyNames, checkedBagItemIds, completedCourseIds, waterCupsToday, activeAudio; sau đó gọi `usePregnancyStore.persist.clearStorage()`. Không gán lại hồ sơ mẫu.

6. Xuất / khôi phục JSON: xuất TOÀN BỘ các trường ở mục 5 kèm `schemaVersion` và `exportedAt`. `importFullData` khôi phục đầy đủ các trường đó, kiểm tra `schemaVersion`, báo lỗi rõ ràng nếu file không hợp lệ.

7. Tuổi thai thống nhất: tạo hook `src/hooks/usePregnancyDating.ts` gọi `calcPregnancy(profile.datingInputDate, profile.datingMethod, profile.ivfDay, profile.cycleLength)` và thay TẤT CẢ các chỗ đang gọi `calcPregnancy` trực tiếp (DiscoverTab, JournalTab, ProfileTab, OnboardingModal, FeatureModals, ToolsTab dòng QR, HomeTab, AppointmentTab, App) bằng hook này, để mọi màn hình hiện cùng một tuần thai.

8. Định dạng ngày: tạo `src/utils/formatDate.ts` với `formatDayMonth(iso) -> "dd/MM"` và `formatFullDate(iso) -> "dd/MM/yyyy"`. Sửa HomeTab (đang hiện "11/27") và mọi chỗ tự cắt chuỗi ngày.

9. Kỹ thuật:
   - package.json: devDependency `esbuild ^0.25` xung đột với Vite 8 (cần ^0.27 || ^0.28). Bỏ esbuild khỏi devDependencies hoặc nâng lên ^0.28 để `npm install` chạy không cần --legacy-peer-deps.
   - Bỏ công cụ "Ngày rụng trứng & Thụ thai" khỏi danh sách công cụ (người dùng đã mang thai).
```

---

## Giai đoạn 2 · Tab Khám thai, nhật ký khám và biểu đồ tăng trưởng (lõi khác biệt)

```
Giai đoạn 2: xây phần lõi "Khám thai". Đây là tính năng quan trọng nhất của app.

A. Mô hình dữ liệu (usePregnancyStore.ts, tăng persist version + migrate):
   - Tách `CheckupVisit` thành:
     `Appointment { id, dateISO, timeStr, place, note, checklistDone: string[] }` (lịch hẹn mẹ tự ghi)
     `CheckupResult { id, dateISO, gaWeeks, gaDays, place, momWeightKg?, bpSystolic?, bpDiastolic?, bpdMm?, hcMm?, acMm?, flMm?, efwGrams?, fetalHeartRate?, afiCm?, doctorAdvice, photoDataUrl?, source: 'manual' | 'ai' | 'doctor', confirmedByMom: boolean }`
   - Migrate dữ liệu cũ: lần khám `isUpcoming` → Appointment, còn lại → CheckupResult (source 'manual').

B. Module tăng trưởng thai `src/utils/fetalGrowth.ts`:
   - Hàm `estimateEfwHadlock(bpd, hc, ac, fl)` (công thức Hadlock 4 tham số, đơn vị cm trong công thức, trả về gram).
   - Hàm `getPercentile(metric: 'efw'|'bpd'|'hc'|'ac'|'fl', value, gaWeeks, gaDays)` và `getCentileCurve(metric, centile: 3|10|50|90|97)` trả về mảng {week, value} từ tuần 14 đến 40.
   - Chuẩn tham chiếu: INTERGROWTH-21st. KHÔNG tự bịa hệ số. Tạo interface rõ ràng và để bảng/phương trình tham chiếu trong file `src/data/intergrowthReference.ts` với nội dung tạm là mảng rỗng + `// TODO: nhập phương trình INTERGROWTH-21st đã kiểm chứng`. Khi chưa có dữ liệu tham chiếu, giao diện hiện "Chưa tính được percentile" thay vì số giả.
   - Xóa bảng `FETAL_GROWTH_REFERENCE` cũ trong obstetricEngine.ts (không có nguồn).
   - Viết unit test cơ bản cho estimateEfwHadlock (vitest).

C. Điều hướng: đổi tab thứ 2 ở thanh dưới từ "Đặt lịch" thành "Khám thai" (icon dạng nhịp tim/đường xung). Tab này gồm:
   1. Header: "Khám thai" + tuổi thai, nút chính "+ Lần khám" (liquid-glass-btn-primary).
   2. Thẻ "Lịch hẹn sắp tới": ô ngày (thứ + số ngày), tên buổi khám, giờ · nơi khám, "Còn X ngày", checklist chuẩn bị (checkbox), chú thích "Lịch do mẹ tự ghi. App nhắc mẹ trước 1 ngày.", nút "Ghi lịch hẹn".
   3. Thẻ "8 mốc khám thai": dòng thời gian ngang 8 chấm (6–8, 11–13, 16–18, 20–22, 24–28, 30–32, 35–37, 38–40). Chấm xanh có dấu tích = đã có CheckupResult trong khoảng tuần đó; chấm vàng có dấu "?" = mốc đã qua nhưng chưa có lần khám nào; chấm hồng lớn = mốc tiếp theo; chấm rỗng = tương lai. Dưới dòng thời gian: mô tả ngắn mốc tiếp theo. Nếu có mốc vàng, hiện hộp vàng: "Mốc tuần {a}–{b} chưa có lần khám nào được ghi. Mẹ đã đi khám mốc này chưa?" + nút "Đã khám, ghi lại" và "Bỏ qua". KHÔNG đánh dấu "Đã qua ✓" chỉ vì tuổi thai đã vượt mốc.
   4. Thẻ "Các lần đã khám": mỗi dòng "Tuần X · dd/MM", dòng phụ "EFW … g · HA …/…", bên phải percentile EFW (nếu tính được). Bấm vào mở Chi tiết.

D. Màn hình "Thêm lần khám" (toàn màn hình, có nút quay lại, nút "Lưu lần khám" dính đáy):
   - Thẻ nổi bật đầu trang "Chụp phiếu siêu âm — AI điền số giúp mẹ, mẹ kiểm tra lại trước khi lưu" (giai đoạn này chỉ để nút, chức năng làm ở giai đoạn 5), dòng "hoặc nhập tay".
   - Thẻ "Thông tin chung": Ngày khám, Tuần thai (tự tính từ ngày khám, sửa được), Nơi khám/bác sĩ.
   - Thẻ "Chỉ số của mẹ": Cân nặng (kg), HA tâm thu, HA tâm trương (mmHg).
   - Thẻ "Kết quả siêu âm" (đơn vị mm): BPD · đường kính lưỡng đỉnh, HC · chu vi đầu, AC · chu vi bụng, FL · chiều dài xương đùi (lưới 2 cột); EFW (g, để trống thì app tự ước tính), Tim thai (lần/phút), AFI (cm).
   - Kiểm tra hợp lệ: nếu một số đo lệch rất xa khoảng hợp lý so với tuổi thai (ví dụ nhỏ hơn 1/5 hoặc lớn hơn 3 lần giá trị trung vị), viền ô màu đỏ nhạt và hiện gợi ý: "{Chỉ số} = {giá trị} mm nhỏ/lớn bất thường ở tuần {X}. Phiếu của mẹ có thể ghi bằng cm?" (không chặn lưu).
   - Thẻ "Lời dặn của bác sĩ": textarea + nút "Đính kèm ảnh phiếu khám" (lưu ảnh nén ≤ 1200px).

E. Màn hình "Chi tiết lần khám":
   - Header: "Khám tuần X", ngày · nơi khám, nút icon "Xuất PDF".
   - Hộp tóm tắt (xanh nhạt nếu tất cả trong P10–P90): "{n}/{m} chỉ số siêu âm nằm trong khoảng thường gặp. So với các thai cùng {X} tuần. Bác sĩ là người đánh giá cuối cùng." Nếu có chỉ số ngoài P10–P90: hộp vàng "Có {k} chỉ số nằm ngoài khoảng thường gặp. Mẹ hãy hỏi bác sĩ ở lần khám tới." KHÔNG dùng chữ "bình thường/bất thường".
   - Mỗi chỉ số: tên + giá trị, thanh ngang với vùng P10–P90 màu xanh nhạt, hai đầu hồng nhạt, chấm hồng tại vị trí percentile, nhãn P10 / P{x} / P90. Dòng cuối thẻ: "Theo chuẩn INTERGROWTH-21st · Tim thai … · AFI …".
   - Thẻ "Hiểu kết quả của mẹ": văn bản tĩnh (giai đoạn này chưa dùng AI): "P{x} nghĩa là bé lớn hơn khoảng {x} trên 100 thai cùng tuổi. Bác sĩ thường chú ý khi chỉ số dưới P10 hoặc trên P90, hoặc khi bé tụt nhiều bậc giữa hai lần khám."
   - Thẻ "Mẹ": huyết áp (so với ngưỡng 140/90, hằng số có TODO duyệt), cân nặng và mức tăng so với trước mang thai.
   - Thẻ "Lời dặn của bác sĩ" + ảnh phiếu gốc; thẻ "Câu hỏi cho lần khám tới" (dùng doctorQuestions sẵn có).

F. Màn hình "Biểu đồ tăng trưởng":
   - Hàng chip chọn chỉ số: Cân nặng, BPD, HC, AC, FL, Huyết áp mẹ (chip đang chọn dùng liquid-glass-active-pill).
   - Tiêu đề tóm tắt xu hướng, ví dụ "Bé phát triển đều, quanh P45–P52" (tính từ dữ liệu), dòng phụ "3 lần khám · tuần 20 đến tuần 29".
   - Biểu đồ SVG tự vẽ (không thêm thư viện chart): trục X tuần 20–40, trục Y theo đơn vị; vùng P10–P90 tô xanh nhạt; đường P50 xanh đậm hơn; P3/P97 nét đứt hồng; đường + chấm hồng là các lần khám của bé; nhãn bong bóng ở điểm mới nhất "{giá trị} · P{x}". Có aria-label mô tả biểu đồ. Chú giải bên dưới. Nút nhỏ "Theo chuẩn INTERGROWTH-21st".
   - Huyết áp mẹ: biểu đồ đường tâm thu/tâm trương với vạch ngang 140 và 90.
   - Danh sách các lần khám (Tuần · giá trị · percentile), thẻ thông tin: "Một con số đơn lẻ ít ý nghĩa bằng xu hướng qua nhiều lần khám. Nếu bé tụt từ trên P50 xuống dưới P10, app sẽ nhắc mẹ hỏi bác sĩ ở lần khám tới."
```

---

## Giai đoạn 3 · Trang chủ, SOS, Công cụ, Nhật ký, Khám phá

```
Giai đoạn 3: sắp xếp lại các tab hiện có và thêm màn hình SOS.

1. Trang chủ (HomeTab) theo thứ tự:
   a. Thẻ tuổi thai: "Chào mẹ {tên}", số lớn "{X} tuần {Y} ngày", thanh tiến độ ngang (gradient #F8A4B8 → #E8899E), dòng "Tam cá nguyệt {n}" và "Dự sinh dd/MM/yyyy · còn {n} ngày". Bỏ vòng tròn "28w3d".
   b. Nút nổi bật "Dấu hiệu cần đi viện ngay" (nền đỏ rất nhạt, viền đỏ nhạt, icon cảnh báo, dòng phụ "Thai máy giảm, ra máu, đau đầu dữ dội…") mở màn hình SOS.
   c. Thẻ "Việc hôm nay": tối đa 3 dòng sinh từ dữ liệu thật: lịch hẹn sắp tới ("Khám thai sau {n} ngày"), đếm thai máy (nếu ≥ 28 tuần: "Chưa đếm hôm nay · hôm qua {k} lần / {p} phút" + chữ "Bắt đầu"), thuốc theo đơn ("Đã uống {a}/{b} · còn 1 lúc HH:mm").
   d. Thẻ "Lần khám gần nhất": 3 ô nhỏ (Cân nặng thai + percentile, Huyết áp mẹ, Mẹ tăng … kg) + 2 nút "Xem biểu đồ" và "+ Thêm lần khám". Nếu chưa có lần khám: lời mời thêm lần khám đầu tiên.
   e. Thẻ "Bé ở tuần {X}": nội dung tuần hiện tại, rút gọn còn một đoạn, so sánh cân nặng ghi "khoảng 1 kg (trung bình)" thay vì số gram chính xác; dòng nhỏ "Bác sĩ duyệt: … · Nguồn: …" (để trống thì hiện "Đang chờ bác sĩ duyệt").
   Bỏ khối danh sách dấu hiệu nguy hiểm đang chìm giữa trang (đã chuyển sang SOS) và bỏ lưới "Tiện ích nhanh" (đã có ở tab Công cụ).

2. Màn hình SOS (mở từ trang chủ, từ cảnh báo thai máy/cơn co, và từ menu bên):
   - Header nền đỏ #B23B3B: nút đóng, tiêu đề "Mẹ cần giúp ngay?", nút trắng lớn "Gọi bác sĩ {tên}" (tel:), nút viền trắng "Gọi cấp cứu 115".
   - Thẻ bệnh viện đã lưu trong hồ sơ + nút "Chỉ đường" (mở Google Maps với tên bệnh viện).
   - Thẻ viền đỏ "Đi viện ngay nếu mẹ có": Ra máu âm đạo; Vỡ ối hoặc rỉ nước âm đạo; Bé cử động ít hơn hoặc khác thường ngày; Đau đầu dữ dội, mờ mắt, hoa mắt; Đau bụng dữ dội hoặc liên tục; Co giật, ngất; Sốt cao, khó thở.
   - Thẻ viền vàng "Gọi bác sĩ trong ngày nếu": Phù mặt, phù tay tăng nhanh; Nôn nhiều, không ăn uống được; Tiểu buốt, tiểu rát.
   - Nút "Gửi vị trí cho người thân" (Web Share API kèm link Google Maps vị trí hiện tại).
   - Đặt các danh sách này trong `src/data/dangerSigns.ts` với chú thích `// TODO: cần bác sĩ duyệt`.

3. Tab Công cụ: bỏ danh sách thẻ to một cột. Thay bằng:
   - Nhóm "Nên dùng ở tuần {X}": 2 thẻ lớn gợi ý theo tuần thai (≥ 28 tuần: Đếm thai máy + Theo dõi tăng cân; 24–28: Đường huyết OGTT; ≥ 36: Đếm cơn co; quý 1: Nguy cơ tiền sản giật). Thẻ đầu dùng liquid-glass-btn-primary.
   - Các nhóm dạng lưới 2 cột ô nhỏ (cao ~60px, icon + tên + dòng trạng thái): "Theo dõi hằng ngày" (Thuốc theo đơn, Huyết áp tại nhà, Uống nước, Tuổi thai & dự sinh), "Xét nghiệm và sàng lọc" (Đường huyết OGTT, Nguy cơ tiền sản giật), "Chuẩn bị sinh" (Đếm cơn co, Túi đồ đi sinh), "Tra cứu và khác" (Câu hỏi cho bác sĩ, Bài tập nhẹ, Đặt tên cho bé).
   - Đổi tên "Theo dõi tăng cân IOM" thành "Theo dõi tăng cân". Đổi "Lịch uống Vitamin & Thuốc bổ" thành "Thuốc theo đơn", và trong form chỉ cho mẹ tự nhập theo đơn, không gợi ý tên thuốc hay liều.
   - Thay màn hình "Kết nối Bác sĩ / Phòng khám" (đang giả lập nhận kết quả) bằng thông báo "Sắp có: kết nối với phòng khám dùng ứng dụng dành cho bác sĩ" và bỏ nút giả lập.

4. Tab Nhật ký:
   - Header "Nhật ký" + số kỷ niệm, nút "+ Viết" (liquid-glass-btn-primary) mở form viết dạng modal (liquid-glass-modal). Bỏ form luôn hiện ở đầu trang.
   - Thanh tab 3 phần bằng nhau, nhãn ngắn: "Kỷ niệm" | "Triệu chứng" | "Cảm xúc" (không bị cắt chữ ở màn 360px).
   - Thẻ "Tâm trạng tuần này": 7 vòng tròn màu theo tâm trạng từng ngày, ngày hôm nay là vòng nét đứt có dấu "+".
   - Danh sách kỷ niệm: thẻ có ảnh (nếu có), dòng "TUẦN X · dd/MM/yyyy", tiêu đề, nội dung.

5. Tab Khám phá:
   - Gộp 2 hàng bộ lọc thành 1 hàng chip cuộn ngang: Tất cả, Dinh dưỡng, Vận động, Tâm lý, Chuẩn bị sinh.
   - Thẻ nổi bật "Dành cho tuần {X}" ở đầu; bỏ bài bị lặp lại.
   - Mỗi bài có dòng "{tên bác sĩ} duyệt · {nguồn}" màu xanh; bài chưa duyệt hiện "Đang chờ bác sĩ duyệt".
   - Đầu trang có thanh chuyển 2 phần "Bài viết | Cộng đồng" (phần Cộng đồng hiện "Sắp ra mắt").
```

---

## Giai đoạn 4 · Onboarding đồng ý dữ liệu, quyền riêng tư, xuất PDF

```
Giai đoạn 4.

1. Onboarding: thêm bước cuối "Dữ liệu của mẹ, mẹ quyết định" (thanh tiến độ 3/3):
   - 4 cam kết có dấu tích xanh: "Lưu trên điện thoại của mẹ, được mã hóa khi sao lưu"; "Không bán dữ liệu, không dùng để chạy quảng cáo"; "Mẹ xuất hoặc xóa toàn bộ dữ liệu bất cứ lúc nào"; "Chỉ chia sẻ với người mẹ cho phép, thu hồi được".
   - Hộp: "An Tâm giúp mẹ theo dõi, không chẩn đoán bệnh. Khi lo lắng, mẹ hãy đi khám, kể cả khi app không báo gì."
   - Checkbox bắt buộc: "Tôi đồng ý để An Tâm xử lý dữ liệu sức khỏe thai kỳ của tôi nhằm theo dõi và nhắc nhở." + link "Đọc chính sách". Nút "Bắt đầu với hồ sơ của mẹ" bị vô hiệu cho tới khi tick.
   - Checkbox không bắt buộc, mặc định TẮT: "Cho phép dùng phiếu siêu âm đã ẩn danh để cải thiện AI đọc phiếu".
   - Nút phụ "Xem thử với dữ liệu mẫu" (gọi loadDemoData ở giai đoạn 1).
   - Lưu `consent: { healthData: boolean, aiImprovement: boolean, acceptedAt: string, policyVersion: string }` vào store.
   - Bổ sung vào bước nhập tuổi thai: lựa chọn "Theo siêu âm quý 1 / ngày dự sinh bác sĩ ghi" bên cạnh kỳ kinh cuối và IVF.

2. Màn hình "Chia sẻ và quyền riêng tư" (thay mục Cài đặt sao lưu hiện tại, mở từ menu bên):
   - Thẻ "Người thân đang xem" (giai đoạn này hiển thị trạng thái rỗng "Chưa chia sẻ với ai" + nút "+ Mời người thân" có nhãn "Sắp có").
   - Thẻ "Bác sĩ, phòng khám": "Chưa kết nối…" + nút vô hiệu "Kết nối bằng mã QR (sắp có)".
   - Thẻ "Dữ liệu của mẹ": Nơi lưu (Trên điện thoại), Xuất hồ sơ PDF, Sao lưu toàn bộ (JSON), Khôi phục từ file, công tắc "Dùng phiếu đã ẩn danh để cải thiện AI" (đồng bộ với consent).
   - Thẻ viền đỏ "Xóa toàn bộ dữ liệu": "Xóa hồ sơ, các lần khám, ảnh phiếu, đếm thai máy, đếm cơn co, thuốc, câu hỏi cho bác sĩ, nhật ký và các quyền chia sẻ. Không thể khôi phục." Nút đỏ mở modal xác nhận có nút "Tải bản sao lưu trước" và yêu cầu gõ chữ "XÓA" mới cho xóa.

3. Xuất hồ sơ PDF:
   - Màn hình xem trước trang A4 thu nhỏ + danh sách checkbox chọn nội dung: Thông tin của mẹ (bật), Các lần khám và chỉ số (bật), Biểu đồ tăng trưởng (bật), Đếm thai máy 7 ngày (tắt), Nhật ký cảm xúc (tắt, ghi "riêng tư, mặc định tắt").
   - Nội dung PDF: tiêu đề "Hồ sơ thai kỳ", ngày xuất, thông tin mẹ (tên, năm sinh, dự sinh, tuổi thai, PARA, ghi chú y tế), bảng các lần khám (Tuần | EFW | Percentile | Huyết áp), biểu đồ EFW, câu hỏi cho bác sĩ, chân trang: "Percentile theo INTERGROWTH-21st. Số liệu do mẹ nhập hoặc AI đọc từ phiếu và đã được mẹ xác nhận. Tài liệu tham khảo, không thay thế hồ sơ của cơ sở y tế."
   - Làm bằng một route/trang in riêng với CSS @media print (khổ A4, nền trắng, không hiệu ứng kính) và window.print(); không thêm thư viện PDF nặng.
   - Hai nút dính đáy: "Chia sẻ" (Web Share API nếu có) và "Tải PDF".
```

---

## Giai đoạn 5 · Chụp phiếu siêu âm bằng AI (Gemini)

```
Giai đoạn 5: AI đọc phiếu siêu âm. Gọi Gemini ở PHÍA SERVER (app đã khai báo MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API). Không để API key trong code phía trình duyệt.

1. Màn hình "Chụp phiếu siêu âm" (nền tối #1C1418, toàn màn hình):
   - Header: nút đóng, tiêu đề, nút đèn flash.
   - Khung ngắm 4 góc bo màu #F3A9BB, dòng hướng dẫn "Đặt cả phiếu trong khung, đủ sáng, không bị lóa".
   - Đáy: nút "Chọn ảnh từ thư viện", nút chụp tròn lớn, chỉ báo "Trang 1/1".
   - Dùng <input type="file" accept="image/*" capture="environment">, nén ảnh ≤ 1600px trước khi gửi.

2. Server endpoint `/api/read-ultrasound`:
   - Gửi ảnh cho Gemini, yêu cầu trả JSON theo schema cố định (dùng responseSchema): { examDate, gaWeeks, gaDays, bpdMm, hcMm, acMm, flMm, efwGrams, fetalHeartRate, afiCm, unitsDetected: {...}, fields: [{ key, value, confidence: 0..1, note }] }.
   - Prompt cho Gemini: chỉ trích xuất số in trên phiếu, KHÔNG suy đoán, không nhận xét y khoa; trường nào không đọc được trả null; quy đổi về mm nếu phiếu ghi cm và ghi rõ trong note.

3. Màn hình "Kiểm tra số AI đọc":
   - Ảnh thu nhỏ của phiếu + dòng: "AI đọc được {n} mục. {k} mục cần mẹ so lại với phiếu. Mẹ chạm vào ô để sửa."
   - Danh sách các trường, mỗi trường một ô nhập có thể sửa. Trường có confidence < 0.8 hoặc có note: nền vàng nhạt, viền vàng đậm, kèm câu giải thích (ví dụ "Chữ trên ảnh bị mờ. Mẹ xem phiếu là 252 hay 232?" hoặc "Phiếu không ghi đơn vị. Mẹ xác nhận đơn vị là cm nhé.").
   - Đáy: checkbox "Tôi đã so các số trên với phiếu" và nút "Lưu lần khám" bị vô hiệu cho tới khi tick. Lưu với source: 'ai', confirmedByMom: true, kèm ảnh phiếu gốc.
   - KHÔNG BAO GIỜ tự lưu kết quả AI khi mẹ chưa xác nhận.

4. Chỉ gửi ảnh lên server khi consent.healthData = true. Nếu consent.aiImprovement = false, server không được lưu ảnh sau khi xử lý (ghi rõ trong code và chính sách).
```

---

## Ghi chú cho anh (không dán vào AI Studio)

- **Nội dung y khoa cần bác sĩ duyệt** trước khi phát hành: các câu cảnh báo ở giai đoạn 1, danh sách dấu hiệu nguy hiểm ở giai đoạn 3, ngưỡng huyết áp và quy tắc 5-1-1. Em đã viết sẵn câu chữ để AI không tự diễn đạt lại, nhưng câu chữ đó vẫn cần bác sĩ xem.
- **Phương trình INTERGROWTH-21st** em cố ý không đưa vào prompt. Các mô hình AI hay bịa hệ số cho loại công thức này. Anh nên lấy phương trình từ bài báo gốc hoặc từ thư viện đã kiểm chứng, nhập vào `intergrowthReference.ts`, rồi nhờ bác sĩ đối chiếu với vài phiếu thật.
- **Cộng đồng và "Bầu ăn được không?"** chưa có trong prompt. Cộng đồng cần backend (tài khoản, kiểm duyệt). "Bầu ăn được không?" cần nội dung đã duyệt trước. Nên làm sau khi 5 giai đoạn trên chạy ổn.
- **Mỗi giai đoạn nên commit riêng.** Nếu AI Studio làm hỏng, anh quay lại được bản trước.
