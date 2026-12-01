/**
 * Định dạng ngày hiển thị chuẩn tiếng Việt:
 * - formatDayMonth("2026-11-27") -> "27/11"
 * - formatFullDate("2026-11-27") -> "27/11/2026"
 */

export function formatDayMonth(iso?: string | null): string {
  if (!iso || typeof iso !== 'string') return '--/--';
  const clean = iso.trim().slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  const [, month, day] = parts;
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}`;
}

export function formatFullDate(iso?: string | null): string {
  if (!iso || typeof iso !== 'string') return '--/--/----';
  const clean = iso.trim().slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  const [year, month, day] = parts;
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
}

export function getTodayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function getVietnameseWeekday(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.slice(0, 10) + 'T00:00:00');
  if (isNaN(d.getTime())) return '';
  const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return days[d.getDay()];
}

export function diffDaysFromToday(targetISO: string): number {
  const today = new Date(getTodayISO() + 'T00:00:00');
  const target = new Date(targetISO.slice(0, 10) + 'T00:00:00');
  if (isNaN(target.getTime())) return 0;
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}
