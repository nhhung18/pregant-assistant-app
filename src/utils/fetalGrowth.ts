import {
  FetalMetricKey,
  INTERGROWTH_REFERENCE,
  IntergrowthWeekCentiles,
} from '../data/intergrowthReference';

/**
 * Ước tính cân nặng thai nhi (EFW) theo công thức Hadlock 4 tham số (1985):
 * log10(EFW) = 1.3596 - 0.00386 * AC * FL + 0.0064 * HC + 0.00061 * BPD * AC + 0.0424 * AC + 0.174 * FL
 * Lưu ý: Các tham số đầu vào truyền vào hàm theo đơn vị mm,
 * được đổi sang cm (chia 10) trong công thức, kết quả trả về là gram (làm tròn số nguyên).
 *//** // TODO: cần bác sĩ duyệt */
export function estimateEfwHadlock(
  bpdMm?: number | null,
  hcMm?: number | null,
  acMm?: number | null,
  flMm?: number | null
): number | null {
  if (
    typeof bpdMm !== 'number' ||
    typeof hcMm !== 'number' ||
    typeof acMm !== 'number' ||
    typeof flMm !== 'number' ||
    bpdMm <= 0 ||
    hcMm <= 0 ||
    acMm <= 0 ||
    flMm <= 0
  ) {
    return null;
  }

  const bpdCm = bpdMm / 10;
  const hcCm = hcMm / 10;
  const acCm = acMm / 10;
  const flCm = flMm / 10;

  const log10Efw =
    1.3596 -
    0.00386 * acCm * flCm +
    0.0064 * hcCm +
    0.00061 * bpdCm * acCm +
    0.0424 * acCm +
    0.174 * flCm;

  const grams = Math.pow(10, log10Efw);
  if (!Number.isFinite(grams) || grams <= 0) return null;
  return Math.round(grams);
}

function getRowForWeek(metric: FetalMetricKey, gaWeeks: number): IntergrowthWeekCentiles | null {
  const list = INTERGROWTH_REFERENCE[metric];
  if (!list || list.length === 0) return null;
  const exact = list.find((r) => r.week === gaWeeks);
  if (exact) return exact;
  return null;
}

/**
 * Tính bách phân vị (percentile) từ chuẩn tham chiếu INTERGROWTH-21st.
 * Khi bảng tham chiếu chưa được bác sĩ nhập, trả về null để giao diện hiện "Chưa tính được percentile".
 */
export function getPercentile(
  metric: FetalMetricKey,
  value: number | undefined | null,
  gaWeeks: number,
  _gaDays: number = 0
): number | null {
  if (typeof value !== 'number' || value <= 0) return null;
  const row = getRowForWeek(metric, gaWeeks);
  if (!row) return null;

  if (value <= row.p3) return 3;
  if (value <= row.p10) {
    return Math.round(3 + ((value - row.p3) / Math.max(1, row.p10 - row.p3)) * 7);
  }
  if (value <= row.p50) {
    return Math.round(10 + ((value - row.p10) / Math.max(1, row.p50 - row.p10)) * 40);
  }
  if (value <= row.p90) {
    return Math.round(50 + ((value - row.p50) / Math.max(1, row.p90 - row.p50)) * 40);
  }
  if (value <= row.p97) {
    return Math.round(90 + ((value - row.p90) / Math.max(1, row.p97 - row.p90)) * 7);
  }
  return 98;
}

/**
 * Trả về đường cong bách phân vị { week, value } từ tuần 14 đến 40.
 * Khi chưa có dữ liệu INTERGROWTH-21st, trả về mảng rỗng.
 */
export function getCentileCurve(
  metric: FetalMetricKey,
  centile: 3 | 10 | 50 | 90 | 97
): { week: number; value: number }[] {
  const list = INTERGROWTH_REFERENCE[metric];
  if (!list || list.length === 0) return [];
  const key = `p${centile}` as keyof IntergrowthWeekCentiles;
  return list
    .filter((r) => r.week >= 14 && r.week <= 40)
    .map((r) => ({
      week: r.week,
      value: Number(r[key]),
    }));
}

/**
 * Kiểm tra gợi ý đơn vị đo (mm vs cm) khi mẹ nhập tay hoặc AI đọc phiếu.
 * Nếu giá trị nhỏ hơn 1/5 hoặc lớn hơn 3 lần ngưỡng tham khảo ước chừng theo tuần,
 * trả về chuỗi gợi ý để mẹ kiểm tra lại (không chặn lưu).
 */
export function checkBiometryUnitHint(
  label: string,
  valueMm: number | undefined,
  gaWeeks: number
): string | null {
  if (typeof valueMm !== 'number' || valueMm <= 0) return null;
  // TODO: cần bác sĩ duyệt ngưỡng kiểm tra nhầm đơn vị cm/mm
  const roughRefMm =
    label === 'BPD'
      ? Math.max(20, gaWeeks * 2.4)
      : label === 'FL'
      ? Math.max(12, gaWeeks * 1.8)
      : label === 'HC'
      ? Math.max(80, gaWeeks * 8.5)
      : Math.max(70, gaWeeks * 8.0);

  if (valueMm < roughRefMm / 5) {
    return `${label} = ${valueMm} mm nhỏ bất thường ở tuần ${gaWeeks}. Phiếu của mẹ có thể ghi bằng cm?`;
  }
  if (valueMm > roughRefMm * 3) {
    return `${label} = ${valueMm} mm lớn bất thường ở tuần ${gaWeeks}. Phiếu của mẹ có thể ghi bằng cm?`;
  }
  return null;
}
