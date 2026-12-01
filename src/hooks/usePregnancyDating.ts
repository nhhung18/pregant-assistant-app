import { usePregnancyStore } from '../store/usePregnancyStore';
import { calcPregnancy, PregnancyDatingResult } from '../utils/obstetricEngine';

/**
 * Hook thống nhất cách tính tuổi thai trên toàn ứng dụng
 * (Giai đoạn 1.7: dùng đầy đủ datingInputDate, datingMethod, ivfDay, cycleLength).
 */
export function usePregnancyDating(): PregnancyDatingResult {
  const datingInputDate = usePregnancyStore((s) => s.profile.datingInputDate);
  const datingMethod = usePregnancyStore((s) => s.profile.datingMethod);
  const ivfDay = usePregnancyStore((s) => s.profile.ivfDay);
  const cycleLength = usePregnancyStore((s) => s.profile.cycleLength);

  return calcPregnancy(datingInputDate, datingMethod, ivfDay, cycleLength || 28);
}
