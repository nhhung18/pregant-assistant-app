# Model 3D thai nhi chuyên nghiệp (tuỳ chọn)

Mặc định app dùng mô hình thai nhi dựng bằng code (`src/three/fetusSdf.ts`).
Để dùng model do hoạ sĩ làm (chân thực hơn), đặt file `.glb` vào thư mục này và tạo
`manifest.json` (copy từ `manifest.example.json`):

```json
{
  "models": [
    { "fromWeek": 20, "toWeek": 40, "url": "/models/fetus/fetus-30w.glb",
      "rotation": [0, 0, 0], "cordAnchor": [0, -0.2, 0.15], "fill": 0.95 }
  ]
}
```

- `fromWeek`/`toWeek`: khoảng tuần thai dùng model (tuần 5–8 luôn dùng phôi dựng sẵn).
- Model nên đặt: đầu hướng +Y, mặt hướng +Z, tư thế cuộn tròn trong bụng mẹ.
- `rotation` (radian): xoay thêm nếu model chưa đúng hướng.
- `cordAnchor`: điểm gắn dây rốn (toạ độ model sau khi xoay). Bỏ trống = tự ước lượng.
- `fill`: tỉ lệ khối cầu bao em bé so với túi ối (0–1).
- Nếu model có animation, clip đầu tiên sẽ tự chạy.
- Nên nén bằng `gltfpack -i in.glb -o out.glb -cc -tc` (Meshopt + KTX2 được hỗ trợ Meshopt;
  texture nên ≤ 2048px để chạy mượt trên điện thoại).
- Tuần không có trong manifest (hoặc không có manifest) sẽ dùng mô hình dựng bằng code.

Lưu ý bản quyền: chỉ dùng model có giấy phép thương mại phù hợp
(mua trên CGTrader/TurboSquid/Sketchfab Store hoặc đặt hoạ sĩ làm riêng).
