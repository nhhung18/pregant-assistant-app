/**
 * Chuẩn tham chiếu tăng trưởng thai nhi INTERGROWTH-21st.
 * Không tự bịa hệ số y khoa. Khi mảng tham chiếu còn trống,
 * giao diện sẽ hiển thị "Chưa tính được percentile".
 */

export type FetalMetricKey = 'efw' | 'bpd' | 'hc' | 'ac' | 'fl';

export interface IntergrowthWeekCentiles {
  week: number;
  p3: number;
  p10: number;
  p50: number;
  p90: number;
  p97: number;
}

// TODO: nhập phương trình INTERGROWTH-21st đã kiểm chứng
export const INTERGROWTH_REFERENCE: Record<FetalMetricKey, IntergrowthWeekCentiles[]> = {
  efw: [],
  bpd: [],
  hc: [],
  ac: [],
  fl: [],
};
