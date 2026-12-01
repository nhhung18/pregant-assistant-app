import { estimateEfwHadlock, getPercentile, getCentileCurve } from './fetalGrowth';

/**
 * Unit test cơ bản cho estimateEfwHadlock (tương thích Vitest / trình kiểm thử chuẩn).
 */
export function runFetalGrowthUnitTests(): boolean {
  // 1. Khi thiếu tham số hoặc tham số <= 0 thì trả về null
  const invalidRes = estimateEfwHadlock(70, null, 240, 52);
  if (invalidRes !== null) {
    throw new Error('Expected null when a Hadlock parameter is missing');
  }

  // 2. Với số đo hợp lý ở khoảng tuần 28 (BPD=71mm, HC=260mm, AC=240mm, FL=53mm)
  // kết quả EFW nằm trong khoảng hợp lý (~1100 - 1300g)
  const efw28 = estimateEfwHadlock(71, 260, 240, 53);
  if (efw28 === null || efw28 < 900 || efw28 > 1500) {
    throw new Error(`Unexpected Hadlock EFW value: ${efw28}`);
  }

  // 3. Khi bảng INTERGROWTH_REFERENCE đang để trống chờ bác sĩ duyệt,
  // getPercentile trả về null và getCentileCurve trả về mảng rỗng
  if (getPercentile('efw', efw28, 28, 0) !== null) {
    throw new Error('Expected null percentile when reference table is empty');
  }
  if (getCentileCurve('efw', 50).length !== 0) {
    throw new Error('Expected empty centile curve when reference table is empty');
  }

  return true;
}
