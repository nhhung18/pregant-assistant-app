import React, { useState, useMemo, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  Calendar,
  Check,
  HelpCircle,
  ChevronRight,
  ArrowLeft,
  Camera,
  FileText,
  TrendingUp,
  Trash2,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';
import { usePregnancyStore, CheckupResult } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import {
  formatDayMonth,
  formatFullDate,
  getTodayISO,
  getVietnameseWeekday,
  diffDaysFromToday,
} from '../utils/formatDate';
import {
  estimateEfwHadlock,
  getPercentile,
  getCentileCurve,
  checkBiometryUnitHint,
} from '../utils/fetalGrowth';
import {
  flagUmbilicalDoppler,
  flagUrineDipstick,
  UrineDipstickLevel,
} from '../utils/obstetricEngine';
import { FetalMetricKey } from '../data/intergrowthReference';
import { UltrasoundCameraModal } from './UltrasoundCameraModal';
import { PdfExportModal } from './PdfExportModal';

interface AppointmentTabProps {
  initialView?: 'overview' | 'add' | 'chart';
}

interface MilestoneConfig {
  id: string;
  label: string;
  weekStart: number;
  weekEnd: number;
  title: string;
}

const EIGHT_MILESTONES: MilestoneConfig[] = [
  { id: 'm1', label: '6–8', weekStart: 6, weekEnd: 8, title: 'Khám lần đầu & tim thai' },
  { id: 'm2', label: '11–13', weekStart: 11, weekEnd: 13, title: 'Đo độ mờ da gáy' },
  { id: 'm3', label: '16–18', weekStart: 16, weekEnd: 18, title: 'Khám định kỳ quý 2' },
  { id: 'm4', label: '20–22', weekStart: 20, weekEnd: 22, title: 'Siêu âm hình thái học' },
  { id: 'm5', label: '24–28', weekStart: 24, weekEnd: 28, title: 'Tầm soát đái tháo đường (OGTT)' },
  { id: 'm6', label: '30–32', weekStart: 30, weekEnd: 32, title: 'Siêu âm tăng trưởng quý 3' },
  { id: 'm7', label: '35–37', weekStart: 35, weekEnd: 37, title: 'Xét nghiệm GBS & ngôi thai' },
  { id: 'm8', label: '38–40', weekStart: 38, weekEnd: 40, title: 'Theo dõi sát trước sinh' },
];

type ChartChip = 'efw' | 'bpd' | 'hc' | 'ac' | 'fl' | 'bp';

async function compressAttachedPhoto(file: File, maxDimension = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDimension || h > maxDimension) {
          if (w >= h) {
            h = Math.round((h * maxDimension) / w);
            w = maxDimension;
          } else {
            w = Math.round((w * maxDimension) / h);
            h = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể nén ảnh'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Lỗi đọc ảnh'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Lỗi đọc ảnh'));
    reader.readAsDataURL(file);
  });
}

export function AppointmentTab({ initialView = 'overview' }: AppointmentTabProps) {
  const {
    appointments,
    addAppointment,
    deleteAppointment,
    checkupResults,
    addCheckupResult,
    deleteCheckupResult,
    skippedMilestoneIds,
    skipMilestone,
    doctorQuestions,
    addDoctorQuestion,
    toggleDoctorQuestion,
    profile,
    checkupSubView,
    selectedCheckupId,
    setCheckupSubView,
    setIsFullScreenDetailOpen,
  } = usePregnancyStore();
  const dating = usePregnancyDating();

  const [subScreen, setSubScreen] = useState<'overview' | 'add' | 'detail' | 'chart'>(
    checkupSubView === 'add'
      ? 'add'
      : checkupSubView === 'growth_chart'
      ? 'chart'
      : checkupSubView === 'detail'
      ? 'detail'
      : initialView
  );
  const [selectedResultId, setSelectedResultId] = useState<string | null>(selectedCheckupId);
  const [showAppointmentModal, setShowAppointmentModal] = useState(
    checkupSubView === 'schedule_modal'
  );
  const [showCameraModal, setShowCameraModal] = useState(checkupSubView === 'scan_ai');
  const [showPdfModal, setShowPdfModal] = useState(false);

  useEffect(() => {
    if (checkupSubView === 'add') {
      setSubScreen('add');
      setCheckupSubView('overview');
    } else if (checkupSubView === 'growth_chart') {
      setSubScreen('chart');
      setCheckupSubView('overview');
    } else if (checkupSubView === 'scan_ai') {
      setSubScreen('add');
      setShowCameraModal(true);
      setCheckupSubView('overview');
    } else if (checkupSubView === 'schedule_modal') {
      setShowAppointmentModal(true);
      setCheckupSubView('overview');
    } else if (checkupSubView === 'detail' && selectedCheckupId) {
      setSelectedResultId(selectedCheckupId);
      setSubScreen('detail');
      setCheckupSubView('overview');
    }
  }, [checkupSubView, selectedCheckupId, setCheckupSubView]);

  const [prepChecked, setPrepChecked] = useState<Record<string, boolean>>({
    docs: false,
    fasting: false,
    questions: false,
  });

  // Appointment Form state (Personal reminder only - Phase 1.3)
  const [apptTitle, setApptTitle] = useState('');
  const [apptPlace, setApptPlace] = useState('');
  const [apptDate, setApptDate] = useState(getTodayISO());
  const [apptTime, setApptTime] = useState('08:30');
  const [apptNote, setApptNote] = useState('');

  // Add Checkup Result Form state (Phase 2.D)
  const [examDate, setExamDate] = useState(getTodayISO());
  const [gaWeeksInput, setGaWeeksInput] = useState(String(dating.weeks));
  const [gaDaysInput, setGaDaysInput] = useState(String(dating.days));
  const [examPlace, setExamPlace] = useState('');
  const [momWeightKg, setMomWeightKg] = useState('');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [bpdMm, setBpdMm] = useState('');
  const [hcMm, setHcMm] = useState('');
  const [acMm, setAcMm] = useState('');
  const [flMm, setFlMm] = useState('');
  const [efwGrams, setEfwGrams] = useState('');
  const [fetalHeartRate, setFetalHeartRate] = useState('');
  const [afiCm, setAfiCm] = useState('');
  const [umbASd, setUmbASd] = useState('');
  const [umbAPi, setUmbAPi] = useState('');
  const [umbARi, setUmbARi] = useState('');
  const [mcaPi, setMcaPi] = useState('');
  const [urineProtein, setUrineProtein] = useState<UrineDipstickLevel>('neg');
  const [urineGlucose, setUrineGlucose] = useState<UrineDipstickLevel>('neg');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [newQuestionText, setNewQuestionText] = useState('');

  // Growth Chart state (Phase 2.F)
  const [activeChartChip, setActiveChartChip] = useState<ChartChip>('efw');

  useEffect(() => {
    setIsFullScreenDetailOpen(subScreen === 'add');
    return () => setIsFullScreenDetailOpen(false);
  }, [subScreen, setIsFullScreenDetailOpen]);

  const sortedResultsDesc = useMemo(
    () => [...checkupResults].sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    [checkupResults]
  );

  const sortedResultsAsc = useMemo(
    () => [...checkupResults].sort((a, b) => a.dateISO.localeCompare(b.dateISO)),
    [checkupResults]
  );

  const upcomingAppointments = useMemo(() => {
    const today = getTodayISO();
    return [...appointments]
      .filter((a) => a.dateISO >= today)
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }, [appointments]);

  const nextAppointment = upcomingAppointments[0] || null;

  const openAddCheckup = (prefillWeek?: number) => {
    setExamDate(getTodayISO());
    setGaWeeksInput(String(prefillWeek ?? dating.weeks));
    setGaDaysInput(String(prefillWeek ? 0 : dating.days));
    setExamPlace('');
    setMomWeightKg('');
    setSystolic('');
    setDiastolic('');
    setBpdMm('');
    setHcMm('');
    setAcMm('');
    setFlMm('');
    setEfwGrams('');
    setFetalHeartRate('');
    setAfiCm('');
    setUmbASd('');
    setUmbAPi('');
    setUmbARi('');
    setMcaPi('');
    setUrineProtein('neg');
    setUrineGlucose('neg');
    setDoctorNotes('');
    setPhotoDataUrl('');
    setSubScreen('add');
  };

  const autoHadlockEfw = useMemo(() => {
    const bpd = bpdMm ? Number(bpdMm) : undefined;
    const hc = hcMm ? Number(hcMm) : undefined;
    const ac = acMm ? Number(acMm) : undefined;
    const fl = flMm ? Number(flMm) : undefined;
    return estimateEfwHadlock(bpd, hc, ac, fl);
  }, [bpdMm, hcMm, acMm, flMm]);

  const handleSaveAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptDate) return;
    addAppointment({
      title: apptTitle.trim() || `Khám thai tuần ${dating.weeks}`,
      place: apptPlace.trim(),
      dateISO: apptDate,
      timeStr: apptTime || '08:30',
      note: apptNote.trim(),
      checklistDone: [],
    });
    setApptTitle('');
    setApptPlace('');
    setApptNote('');
    setShowAppointmentModal(false);
  };

  const handleSaveCheckupResult = (e: React.FormEvent) => {
    e.preventDefault();
    const numOrUndef = (s: string) => {
      if (!s || s.trim() === '') return undefined;
      const n = Number(s);
      return Number.isFinite(n) ? n : undefined;
    };

    const enteredEfw = numOrUndef(efwGrams);
    const finalEfw = enteredEfw ?? (autoHadlockEfw !== null ? autoHadlockEfw : undefined);

    const newId = addCheckupResult({
      dateISO: examDate || getTodayISO(),
      gaWeeks: numOrUndef(gaWeeksInput) ?? dating.weeks,
      gaDays: numOrUndef(gaDaysInput) ?? 0,
      place: examPlace.trim(),
      momWeightKg: numOrUndef(momWeightKg),
      bpSystolic: numOrUndef(systolic),
      bpDiastolic: numOrUndef(diastolic),
      bpdMm: numOrUndef(bpdMm),
      hcMm: numOrUndef(hcMm),
      acMm: numOrUndef(acMm),
      flMm: numOrUndef(flMm),
      efwGrams: finalEfw,
      fetalHeartRate: numOrUndef(fetalHeartRate),
      afiCm: numOrUndef(afiCm),
      umbASd: numOrUndef(umbASd),
      umbAPi: numOrUndef(umbAPi),
      umbARi: numOrUndef(umbARi),
      mcaPi: numOrUndef(mcaPi),
      urineProtein: urineProtein === 'neg' ? undefined : urineProtein,
      urineGlucose: urineGlucose === 'neg' ? undefined : urineGlucose,
      doctorAdvice: doctorNotes.trim(),
      photoDataUrl: photoDataUrl || undefined,
      source: 'manual',
      confirmedByMom: true,
    });

    setSelectedResultId(newId);
    setSubScreen('detail');
  };

  const handlePhotoAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAttachedPhoto(file, 1200);
      setPhotoDataUrl(compressed);
    } catch {
      // ignore
    }
  };

  const milestoneStatuses = useMemo(() => {
    let foundNext = false;
    return EIGHT_MILESTONES.map((m) => {
      const hasResult = checkupResults.some(
        (r) => r.gaWeeks >= m.weekStart && r.gaWeeks <= m.weekEnd
      );
      if (hasResult) {
        return { ...m, status: 'done' as const };
      }
      const isSkipped = skippedMilestoneIds.includes(m.id);
      if (dating.weeks > m.weekEnd && !isSkipped) {
        return { ...m, status: 'missed' as const };
      }
      if (!foundNext && dating.weeks <= m.weekEnd) {
        foundNext = true;
        return { ...m, status: 'next' as const };
      }
      return { ...m, status: 'future' as const };
    });
  }, [checkupResults, dating.weeks, skippedMilestoneIds]);

  const missedMilestone = useMemo(
    () => milestoneStatuses.find((m) => m.status === 'missed') || null,
    [milestoneStatuses]
  );

  // ============================================================================
  // COMPUTED VALUES FOR ADD SCREEN (needed regardless of subScreen)
  // ============================================================================
  const addScreenWNum = Number(gaWeeksInput) || dating.weeks;
  const bpdHint = bpdMm ? checkBiometryUnitHint('BPD', Number(bpdMm), addScreenWNum) : null;
  const hcHint = hcMm ? checkBiometryUnitHint('HC', Number(hcMm), addScreenWNum) : null;
  const acHint = acMm ? checkBiometryUnitHint('AC', Number(acMm), addScreenWNum) : null;
  const flHint = flMm ? checkBiometryUnitHint('FL', Number(flMm), addScreenWNum) : null;



  // ADD SCREEN FORM JSX (moved to overlay at bottom of overview return)
  const addScreenJSX = (
        <form onSubmit={handleSaveCheckupResult} className="space-y-4">
          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Thông tin chung</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">Ngày khám</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#7A6170] block mb-1">Tuần thai</label>
                  <input
                    type="number"
                    min={1}
                    max={43}
                    value={gaWeeksInput}
                    onChange={(e) => setGaWeeksInput(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#7A6170] block mb-1">Ngày lẻ</label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={gaDaysInput}
                    onChange={(e) => setGaDaysInput(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Nơi khám (tự gõ, không bắt buộc)
              </label>
              <input
                type="text"
                value={examPlace}
                onChange={(e) => setExamPlace(e.target.value)}
                placeholder="Ví dụ: Phòng khám sản phụ khoa gần nhà"
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
              />
            </div>
          </div>

          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Chỉ số của mẹ</h2>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">Cân nặng (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={momWeightKg}
                  onChange={(e) => setMomWeightKg(e.target.value)}
                  placeholder="56.5"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">HA tâm thu</label>
                <input
                  type="number"
                  value={systolic}
                  onChange={(e) => setSystolic(e.target.value)}
                  placeholder="115"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">HA tâm trương</label>
                <input
                  type="number"
                  value={diastolic}
                  onChange={(e) => setDiastolic(e.target.value)}
                  placeholder="72"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
            </div>
          </div>

          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Kết quả siêu âm</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">BPD (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={bpdMm}
                  onChange={(e) => setBpdMm(e.target.value)}
                  placeholder="72"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
                {bpdHint && <p className="text-[11px] text-amber-800 mt-1">{bpdHint}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">HC (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hcMm}
                  onChange={(e) => setHcMm(e.target.value)}
                  placeholder="262"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
                {hcHint && <p className="text-[11px] text-amber-800 mt-1">{hcHint}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">AC (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={acMm}
                  onChange={(e) => setAcMm(e.target.value)}
                  placeholder="240"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
                {acHint && <p className="text-[11px] text-amber-800 mt-1">{acHint}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">FL (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={flMm}
                  onChange={(e) => setFlMm(e.target.value)}
                  placeholder="53"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
                {flHint && <p className="text-[11px] text-amber-800 mt-1">{flHint}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                  Cân nặng EFW (g)
                </label>
                <input
                  type="number"
                  value={efwGrams}
                  onChange={(e) => setEfwGrams(e.target.value)}
                  placeholder={autoHadlockEfw ? `Ước tính: ${autoHadlockEfw} g` : '1210'}
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
                {!efwGrams && autoHadlockEfw && (
                  <p className="text-[11px] text-[#7A6170] mt-1">
                    Ước tính từ công thức Hadlock: {autoHadlockEfw} g (số trên phiếu chính xác hơn)
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                  Tim thai (lần/phút)
                </label>
                <input
                  type="number"
                  value={fetalHeartRate}
                  onChange={(e) => setFetalHeartRate(e.target.value)}
                  placeholder="145"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                  Nước ối AFI (cm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={afiCm}
                  onChange={(e) => setAfiCm(e.target.value)}
                  placeholder="13"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
            </div>
          </div>

          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Doppler động mạch rốn</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">S/D</label>
                <input
                  type="number"
                  step="0.01"
                  value={umbASd}
                  onChange={(e) => setUmbASd(e.target.value)}
                  placeholder="2.5"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">PI</label>
                <input
                  type="number"
                  step="0.01"
                  value={umbAPi}
                  onChange={(e) => setUmbAPi(e.target.value)}
                  placeholder="1.1"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">RI</label>
                <input
                  type="number"
                  step="0.01"
                  value={umbARi}
                  onChange={(e) => setUmbARi(e.target.value)}
                  placeholder="0.6"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">MCA PI</label>
                <input
                  type="number"
                  step="0.01"
                  value={mcaPi}
                  onChange={(e) => setMcaPi(e.target.value)}
                  placeholder="1.5"
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>
            </div>
          </div>

          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Xét nghiệm nước tiểu</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">Protein</label>
                <select
                  value={urineProtein}
                  onChange={(e) => setUrineProtein(e.target.value as UrineDipstickLevel)}
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                >
                  <option value="neg">Âm tính</option>
                  <option value="trace">Vết (trace)</option>
                  <option value="1+">1+</option>
                  <option value="2+">2+</option>
                  <option value="3+">3+</option>
                  <option value="4+">4+</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">Glucose</label>
                <select
                  value={urineGlucose}
                  onChange={(e) => setUrineGlucose(e.target.value as UrineDipstickLevel)}
                  className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                >
                  <option value="neg">Âm tính</option>
                  <option value="trace">Vết (trace)</option>
                  <option value="1+">1+</option>
                  <option value="2+">2+</option>
                  <option value="3+">3+</option>
                  <option value="4+">4+</option>
                </select>
              </div>
            </div>
          </div>

          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Lời dặn của bác sĩ</h2>
            <textarea
              rows={3}
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              placeholder="Ghi lại lời dặn của bác sĩ, lịch tái khám hoặc lưu ý..."
              className="liquid-glass-input w-full p-3 rounded-xl text-sm text-[#4A3540]"
            />

            <div>
              <label className="liquid-glass-btn min-h-[44px] px-4 py-2.5 rounded-2xl text-xs font-bold text-[#4A3540] inline-flex items-center gap-2 cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#D96B84]" />
                <span>Đính kèm ảnh phiếu khám</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoAttach}
                  className="hidden"
                />
              </label>
              {photoDataUrl && (
                <div className="mt-2.5 flex items-center gap-3">
                  <img
                    src={photoDataUrl}
                    alt="Ảnh phiếu khám"
                    className="w-16 h-20 object-cover rounded-xl border border-[#E8899E]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl('')}
                    className="text-xs font-semibold text-[#B23B3B] underline min-h-[44px] px-2"
                  >
                    Xóa ảnh
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 pb-4">
            <button
              type="submit"
              className="liquid-glass-btn-primary w-full min-h-[44px] py-3.5 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Lưu lần khám</span>
            </button>
          </div>
        </form>

  );
  // ============================================================================
  // SUB-SCREEN 2.E: CHI TIẾT LẦN KHÁM
  // ============================================================================
  if (subScreen === 'detail') {
    const result =
      checkupResults.find((r) => r.id === selectedResultId) || sortedResultsDesc[0];

    if (!result) {
      return (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSubScreen('overview')}
            className="liquid-glass-btn min-h-[44px] px-4 rounded-xl text-sm font-bold text-[#4A3540] inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
          <p className="text-sm text-[#7A6170]">Không tìm thấy dữ liệu lần khám này.</p>
        </div>
      );
    }

    const metricsList: {
      key: FetalMetricKey;
      label: string;
      val: number | undefined;
      unit: string;
    }[] = [
      { key: 'efw', label: 'Cân nặng (EFW)', val: result.efwGrams, unit: 'g' },
      { key: 'bpd', label: 'Đường kính lưỡng đỉnh (BPD)', val: result.bpdMm, unit: 'mm' },
      { key: 'hc', label: 'Chu vi đầu (HC)', val: result.hcMm, unit: 'mm' },
      { key: 'ac', label: 'Chu vi bụng (AC)', val: result.acMm, unit: 'mm' },
      { key: 'fl', label: 'Chiều dài xương đùi (FL)', val: result.flMm, unit: 'mm' },
    ];

    const evaluatedMetrics = metricsList
      .filter((m) => typeof m.val === 'number')
      .map((m) => {
        const pct = getPercentile(m.key, m.val!, result.gaWeeks, result.gaDays);
        const inNormalRange = pct === null ? true : pct >= 10 && pct <= 90;
        return { ...m, pct, inNormalRange };
      });

    const totalEntered = evaluatedMetrics.length;
    const normalCount = evaluatedMetrics.filter((m) => m.inNormalRange).length;
    const outOfRangeCount = totalEntered - normalCount;

    // TODO: cần bác sĩ duyệt ngưỡng cảnh báo huyết áp
    const bpElevated =
      (result.bpSystolic && result.bpSystolic >= 140) ||
      (result.bpDiastolic && result.bpDiastolic >= 90);

    const preWeight = profile.prePregnancyWeightKg || 0;
    const weightGain =
      preWeight > 0 && result.momWeightKg
        ? Number((result.momWeightKg - preWeight).toFixed(1))
        : null;

    return (
      <div className="space-y-4 pb-28">
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSubScreen('overview')}
            aria-label="Quay lại danh sách khám thai"
            className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#4A3540]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="text-center flex-1">
            <h1 className="text-lg font-extrabold text-[#4A3540]">
              Khám tuần {result.gaWeeks}
            </h1>
            <p className="text-xs text-[#7A6170]">
              {formatFullDate(result.dateISO)}
              {result.place ? ` · ${result.place}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            className="liquid-glass-btn min-h-[44px] px-3.5 rounded-2xl text-xs font-bold text-[#4A3540] flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-[#D96B84]" />
            <span>Xuất PDF</span>
          </button>
        </div>

        {totalEntered > 0 && (
          <div
            className={`rounded-3xl p-4 border ${
              outOfRangeCount > 0
                ? 'bg-amber-50/90 border-amber-400 text-amber-950'
                : 'bg-emerald-50/85 border-emerald-300 text-emerald-950'
            }`}
          >
            {outOfRangeCount > 0 ? (
              <p className="text-sm font-bold leading-relaxed">
                Có {outOfRangeCount} chỉ số nằm ngoài khoảng thường gặp. Mẹ hãy hỏi bác sĩ ở lần khám tới.
              </p>
            ) : (
              <p className="text-sm font-semibold leading-relaxed">
                {normalCount}/{totalEntered} chỉ số siêu âm nằm trong khoảng thường gặp. So với các thai cùng {result.gaWeeks} tuần. Bác sĩ là người đánh giá cuối cùng.
              </p>
            )}
          </div>
        )}

        <div className="liquid-glass-card rounded-3xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#4A3540]">Chỉ số của bé</h2>
            <button
              type="button"
              onClick={() => setSubScreen('chart')}
              className="text-xs font-bold text-[#D96B84] hover:underline min-h-[44px] flex items-center gap-1"
            >
              <span>Xem biểu đồ</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {evaluatedMetrics.length === 0 ? (
            <p className="text-xs text-[#7A6170]">Chưa có chỉ số sinh trắc trong lần khám này.</p>
          ) : (
            <div className="space-y-3.5">
              {evaluatedMetrics.map((m) => {
                const dotPos = m.pct !== null ? Math.min(98, Math.max(2, m.pct)) : 50;
                return (
                  <div key={m.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#4A3540]">
                        {m.label} · {m.val} {m.unit}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                          m.pct === null
                            ? 'bg-white/70 text-[#7A6170]'
                            : m.inNormalRange
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {m.pct !== null ? `P${m.pct}` : 'Chưa tính được percentile'}
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-gray-200/80 overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 bg-emerald-200/80"
                        style={{ left: '10%', width: '80%' }}
                      />
                      {m.pct !== null && (
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#D96B84] border-2 border-white shadow"
                          style={{ left: `${dotPos}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-[#E8899E]/20 text-xs text-[#7A6170] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Theo chuẩn INTERGROWTH-21st</span>
            {result.fetalHeartRate && <span>· Tim thai {result.fetalHeartRate} lần/phút</span>}
            {result.afiCm && <span>· AFI {result.afiCm} cm</span>}
          </div>
        </div>

        <div className="liquid-glass-card rounded-3xl p-4 space-y-2">
          <h2 className="text-sm font-bold text-[#4A3540]">Hiểu kết quả của mẹ</h2>
          <p className="text-xs text-[#7A6170] leading-relaxed">
            Bách phân vị (percentile) cho biết vị trí kích thước của bé khi đặt cạnh 100 bé cùng tuổi thai. Khoảng từ P10 đến P90 là khoảng thường gặp. Một con số đơn lẻ ít ý nghĩa bằng xu hướng phát triển đều đặn qua nhiều lần khám và đánh giá trực tiếp của bác sĩ.
          </p>
        </div>

        <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#4A3540]">Mẹ</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="liquid-glass-subcard rounded-2xl p-3">
              <span className="text-xs text-[#7A6170] block">Huyết áp</span>
              <span className="text-sm font-extrabold text-[#4A3540]">
                {result.bpSystolic && result.bpDiastolic
                  ? `${result.bpSystolic}/${result.bpDiastolic} mmHg`
                  : 'Chưa ghi'}
              </span>
              {bpElevated && (
                <p className="text-[11px] font-semibold text-amber-800 mt-1">
                  Chạm hoặc vượt mốc 140/90 mmHg — mẹ nên trao đổi với bác sĩ
                </p>
              )}
            </div>
            <div className="liquid-glass-subcard rounded-2xl p-3">
              <span className="text-xs text-[#7A6170] block">Cân nặng mẹ</span>
              <span className="text-sm font-extrabold text-[#4A3540]">
                {result.momWeightKg ? `${result.momWeightKg} kg` : 'Chưa ghi'}
              </span>
              {weightGain !== null && (
                <p className="text-[11px] text-[#7A6170] mt-1">
                  {weightGain >= 0 ? `+${weightGain} kg` : `${weightGain} kg`} so với trước bầu
                </p>
              )}
            </div>
          </div>
        </div>

        {(result.umbASd !== undefined || result.umbAPi !== undefined ||
          result.umbARi !== undefined || result.mcaPi !== undefined) && (() => {
          const dFlag = flagUmbilicalDoppler(result.gaWeeks, result.umbASd, result.umbAPi);
          return (
            <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#4A3540]">Doppler động mạch rốn</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {result.umbASd !== undefined && (
                  <div className="liquid-glass-subcard rounded-2xl p-3">
                    <span className="text-xs text-[#7A6170] block">S/D</span>
                    <span className="text-sm font-extrabold text-[#4A3540]">{result.umbASd}</span>
                  </div>
                )}
                {result.umbAPi !== undefined && (
                  <div className="liquid-glass-subcard rounded-2xl p-3">
                    <span className="text-xs text-[#7A6170] block">PI</span>
                    <span className="text-sm font-extrabold text-[#4A3540]">{result.umbAPi}</span>
                  </div>
                )}
                {result.umbARi !== undefined && (
                  <div className="liquid-glass-subcard rounded-2xl p-3">
                    <span className="text-xs text-[#7A6170] block">RI</span>
                    <span className="text-sm font-extrabold text-[#4A3540]">{result.umbARi}</span>
                  </div>
                )}
                {result.mcaPi !== undefined && (
                  <div className="liquid-glass-subcard rounded-2xl p-3">
                    <span className="text-xs text-[#7A6170] block">MCA PI</span>
                    <span className="text-sm font-extrabold text-[#4A3540]">{result.mcaPi}</span>
                  </div>
                )}
              </div>
              {dFlag.abnormal && (
                <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2">
                  {dFlag.message}
                </p>
              )}
            </div>
          );
        })()}

        {(result.urineProtein !== undefined || result.urineGlucose !== undefined) && (() => {
          const uFlag = flagUrineDipstick(result.urineProtein, result.urineGlucose);
          return (
            <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#4A3540]">Xét nghiệm nước tiểu</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {result.urineProtein !== undefined && (
                  <div className="liquid-glass-subcard rounded-2xl p-3">
                    <span className="text-xs text-[#7A6170] block">Protein</span>
                    <span className="text-sm font-extrabold text-[#4A3540]">{result.urineProtein}</span>
                  </div>
                )}
                {result.urineGlucose !== undefined && (
                  <div className="liquid-glass-subcard rounded-2xl p-3">
                    <span className="text-xs text-[#7A6170] block">Glucose</span>
                    <span className="text-sm font-extrabold text-[#4A3540]">{result.urineGlucose}</span>
                  </div>
                )}
              </div>
              {(uFlag.proteinPositive || uFlag.glucosePositive) && (
                <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded-xl px-3 py-2">
                  {uFlag.message}
                </p>
              )}
            </div>
          );
        })()}

        {(result.doctorAdvice || result.photoDataUrl) && (
          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#4A3540]">Lời dặn của bác sĩ</h2>
            {result.doctorAdvice && (
              <p className="text-sm text-[#4A3540] whitespace-pre-line leading-relaxed">
                {result.doctorAdvice}
              </p>
            )}
            {result.photoDataUrl && (
              <img
                src={result.photoDataUrl}
                alt="Ảnh phiếu khám đính kèm"
                className="w-full max-h-96 object-contain rounded-2xl border border-[#E8899E]/30 bg-white/50"
              />
            )}
          </div>
        )}

        <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#4A3540]">Câu hỏi cho lần khám tới</h2>
          <div className="space-y-2">
            {doctorQuestions.map((q) => (
              <label
                key={q.id}
                className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl bg-white/60 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={q.answered}
                  onChange={() => toggleDoctorQuestion(q.id)}
                  className="w-4 h-4 accent-[#D96B84]"
                />
                <span
                  className={`text-xs font-medium flex-1 ${
                    q.answered ? 'line-through text-[#7A6170]' : 'text-[#4A3540]'
                  }`}
                >
                  {q.question}
                </span>
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="+ Thêm câu hỏi mẹ muốn hỏi bác sĩ"
              className="liquid-glass-input flex-1 min-h-[44px] px-3.5 py-2 rounded-xl text-xs text-[#4A3540]"
            />
            <button
              type="button"
              onClick={() => {
                if (!newQuestionText.trim()) return;
                addDoctorQuestion(newQuestionText.trim());
                setNewQuestionText('');
              }}
              className="liquid-glass-btn-primary min-h-[44px] px-4 rounded-xl text-xs font-bold"
            >
              Thêm
            </button>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => {
              deleteCheckupResult(result.id);
              setSubScreen('overview');
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#B23B3B] hover:bg-[#B23B3B]/10 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa lần khám này</span>
          </button>
        </div>

        <PdfExportModal isOpen={showPdfModal} onClose={() => setShowPdfModal(false)} />
      </div>
    );
  }

  // ============================================================================
  // SUB-SCREEN 2.F: BIỂU ĐỒ TĂNG TRƯỞNG
  // ============================================================================
  if (subScreen === 'chart') {
    const chips: { id: ChartChip; label: string; unit: string; maxVal: number }[] = [
      { id: 'efw', label: 'Cân nặng', unit: 'g', maxVal: 4000 },
      { id: 'bpd', label: 'BPD', unit: 'mm', maxVal: 110 },
      { id: 'hc', label: 'HC', unit: 'mm', maxVal: 380 },
      { id: 'ac', label: 'AC', unit: 'mm', maxVal: 380 },
      { id: 'fl', label: 'FL', unit: 'mm', maxVal: 85 },
      { id: 'bp', label: 'Huyết áp mẹ', unit: 'mmHg', maxVal: 180 },
    ];

    const currentChip = chips.find((c) => c.id === activeChartChip) || chips[0];

    const getMetricValueFromResult = (r: CheckupResult, chip: ChartChip): number | undefined => {
      if (chip === 'efw') return r.efwGrams;
      if (chip === 'bpd') return r.bpdMm;
      if (chip === 'hc') return r.hcMm;
      if (chip === 'ac') return r.acMm;
      if (chip === 'fl') return r.flMm;
      return r.bpSystolic;
    };

    const validResults = sortedResultsAsc.filter(
      (r) => typeof getMetricValueFromResult(r, activeChartChip) === 'number'
    );

    const weekToX = (w: number) => 45 + ((Math.min(40, Math.max(20, w)) - 20) / 20) * 310;
    const valToY = (v: number, maxV: number) =>
      175 - (Math.min(maxV, Math.max(0, v)) / maxV) * 145;

    const p10Curve =
      activeChartChip !== 'bp' ? getCentileCurve(activeChartChip, 10) : [];
    const p50Curve =
      activeChartChip !== 'bp' ? getCentileCurve(activeChartChip, 50) : [];
    const p90Curve =
      activeChartChip !== 'bp' ? getCentileCurve(activeChartChip, 90) : [];
    const p3Curve =
      activeChartChip !== 'bp' ? getCentileCurve(activeChartChip, 3) : [];
    const p97Curve =
      activeChartChip !== 'bp' ? getCentileCurve(activeChartChip, 97) : [];

    const hasCentileReference = p50Curve.length > 0;

    return (
      <div className="space-y-4 pb-28">
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSubScreen('overview')}
            aria-label="Quay lại tổng quan khám thai"
            className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#4A3540]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="text-center flex-1">
            <h1 className="text-lg font-extrabold text-[#4A3540]">Biểu đồ tăng trưởng</h1>
            <p className="text-xs text-[#7A6170]">
              {activeChartChip === 'bp'
                ? 'Theo dõi huyết áp tâm thu & tâm trương'
                : `${currentChip.label} theo chuẩn INTERGROWTH-21st`}
            </p>
          </div>
          <div className="w-11" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {chips.map((c) => {
            const active = activeChartChip === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveChartChip(c.id)}
                className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'liquid-glass-active-pill text-[#4A3540]'
                    : 'liquid-glass-btn text-[#7A6170]'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-[#4A3540]">
              {validResults.length >= 2
                ? `Đã ghi nhận ${validResults.length} lần đo ${currentChip.label.toLowerCase()}`
                : 'Ghi thêm các lần khám để xem xu hướng phát triển'}
            </h2>
            {activeChartChip !== 'bp' && !hasCentileReference && (
              <p className="text-xs text-[#7A6170] mt-0.5">
                Đường chuẩn bách phân vị INTERGROWTH-21st: Đang chờ bác sĩ duyệt
              </p>
            )}
          </div>

          <div className="bg-white/75 rounded-2xl p-3 border border-white/80">
            <svg viewBox="0 0 380 205" className="w-full h-56">
              {[0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = 175 - ratio * 145;
                const labelVal = Math.round(currentChip.maxVal * ratio);
                return (
                  <g key={i}>
                    <line
                      x1="45"
                      y1={y}
                      x2="355"
                      y2={y}
                      stroke="#F1E4E8"
                      strokeDasharray="3 3"
                    />
                    <text x="40" y={y + 3} fontSize="8" textAnchor="end" fill="#7A6170">
                      {labelVal}
                    </text>
                  </g>
                );
              })}

              <line x1="45" y1="175" x2="355" y2="175" stroke="#D8C2CA" strokeWidth="1" />
              {[20, 24, 28, 32, 36, 40].map((w) => {
                const x = weekToX(w);
                return (
                  <g key={w}>
                    <line x1={x} y1="175" x2={x} y2="179" stroke="#7A6170" />
                    <text x={x} y="191" fontSize="9" textAnchor="middle" fill="#7A6170">
                      Tuần {w}
                    </text>
                  </g>
                );
              })}

              {activeChartChip === 'bp' && (
                <>
                  {/* TODO: cần bác sĩ duyệt ngưỡng 140/90 */}
                  <line
                    x1="45"
                    y1={valToY(140, currentChip.maxVal)}
                    x2="355"
                    y2={valToY(140, currentChip.maxVal)}
                    stroke="#B23B3B"
                    strokeDasharray="4 3"
                    strokeWidth="1"
                  />
                  <text
                    x="353"
                    y={valToY(140, currentChip.maxVal) - 3}
                    fontSize="8"
                    textAnchor="end"
                    fill="#B23B3B"
                  >
                    140 mmHg
                  </text>
                  <line
                    x1="45"
                    y1={valToY(90, currentChip.maxVal)}
                    x2="355"
                    y2={valToY(90, currentChip.maxVal)}
                    stroke="#D97706"
                    strokeDasharray="4 3"
                    strokeWidth="1"
                  />
                  <text
                    x="353"
                    y={valToY(90, currentChip.maxVal) - 3}
                    fontSize="8"
                    textAnchor="end"
                    fill="#D97706"
                  >
                    90 mmHg
                  </text>
                </>
              )}

              {activeChartChip !== 'bp' && hasCentileReference && (
                <>
                  <polygon
                    fill="rgba(16, 185, 129, 0.14)"
                    points={[
                      ...p90Curve.map(
                        (pt) => `${weekToX(pt.week)},${valToY(pt.value, currentChip.maxVal)}`
                      ),
                      ...[...p10Curve]
                        .reverse()
                        .map(
                          (pt) => `${weekToX(pt.week)},${valToY(pt.value, currentChip.maxVal)}`
                        ),
                    ].join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                    points={p50Curve
                      .map((pt) => `${weekToX(pt.week)},${valToY(pt.value, currentChip.maxVal)}`)
                      .join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#F3A9BB"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                    points={p3Curve
                      .map((pt) => `${weekToX(pt.week)},${valToY(pt.value, currentChip.maxVal)}`)
                      .join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#F3A9BB"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                    points={p97Curve
                      .map((pt) => `${weekToX(pt.week)},${valToY(pt.value, currentChip.maxVal)}`)
                      .join(' ')}
                  />
                </>
              )}

              {validResults.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#D96B84"
                  strokeWidth="2.5"
                  points={validResults
                    .map((r) => {
                      const val = getMetricValueFromResult(r, activeChartChip)!;
                      return `${weekToX(r.gaWeeks + r.gaDays / 7)},${valToY(
                        val,
                        currentChip.maxVal
                      )}`;
                    })
                    .join(' ')}
                />
              )}

              {activeChartChip === 'bp' && validResults.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#7A6170"
                  strokeWidth="2"
                  points={validResults
                    .filter((r) => typeof r.bpDiastolic === 'number')
                    .map(
                      (r) =>
                        `${weekToX(r.gaWeeks + r.gaDays / 7)},${valToY(
                          r.bpDiastolic!,
                          currentChip.maxVal
                        )}`
                    )
                    .join(' ')}
                />
              )}

              {validResults.map((r, idx) => {
                const val = getMetricValueFromResult(r, activeChartChip)!;
                const cx = weekToX(r.gaWeeks + r.gaDays / 7);
                const cy = valToY(val, currentChip.maxVal);
                const isLatest = idx === validResults.length - 1;
                const pct =
                  activeChartChip !== 'bp'
                    ? getPercentile(activeChartChip, val, r.gaWeeks, r.gaDays)
                    : null;

                return (
                  <g key={r.id}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isLatest ? 5.5 : 4}
                      fill="#D96B84"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    {isLatest && (
                      <text
                        x={Math.min(330, Math.max(60, cx))}
                        y={Math.max(18, cy - 10)}
                        fontSize="9"
                        fontWeight="bold"
                        textAnchor="middle"
                        fill="#4A3540"
                      >
                        {activeChartChip === 'bp'
                          ? `${r.bpSystolic}/${r.bpDiastolic}`
                          : `${val} ${currentChip.unit}${pct !== null ? ` · P${pct}` : ''}`}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="liquid-glass-card rounded-3xl p-4 space-y-2.5">
          <h3 className="text-sm font-bold text-[#4A3540]">Các lần khám đã ghi</h3>
          {validResults.length === 0 ? (
            <p className="text-xs text-[#7A6170]">Chưa có số liệu cho chỉ số này.</p>
          ) : (
            <div className="space-y-2">
              {[...validResults].reverse().map((r) => {
                const val = getMetricValueFromResult(r, activeChartChip)!;
                const pct =
                  activeChartChip !== 'bp'
                    ? getPercentile(activeChartChip, val, r.gaWeeks, r.gaDays)
                    : null;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedResultId(r.id);
                      setSubScreen('detail');
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white/60 hover:bg-white/85 flex items-center justify-between text-xs transition-colors"
                  >
                    <span className="font-bold text-[#4A3540]">
                      Tuần {r.gaWeeks} · {formatDayMonth(r.dateISO)}
                    </span>
                    <span className="font-semibold text-[#7A6170]">
                      {activeChartChip === 'bp'
                        ? `${r.bpSystolic}/${r.bpDiastolic} mmHg`
                        : `${val} ${currentChip.unit} · ${
                            pct !== null ? `P${pct}` : 'Chưa tính được percentile'
                          }`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="liquid-glass-card rounded-3xl p-4">
          <p className="text-xs text-[#4A3540] leading-relaxed font-medium">
            Một con số đơn lẻ ít ý nghĩa bằng xu hướng qua nhiều lần khám. Nếu bé tụt từ trên P50 xuống dưới P10, app sẽ nhắc mẹ hỏi bác sĩ ở lần khám tới.
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // OVERVIEW SCREEN (Phase 2.C)
  // ============================================================================
  return (
    <div className="space-y-5 pb-28">
      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl font-extrabold text-[#4A3540]">Khám thai</h1>
          <p className="text-xs font-semibold text-[#7A6170]">
            Thai kỳ {dating.weeks} tuần {dating.days} ngày
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAddCheckup()}
          className="liquid-glass-btn-primary min-h-[44px] px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Lần khám</span>
        </button>
      </div>

      {/* Card: Lịch hẹn sắp tới */}
      <div className="liquid-glass-card rounded-3xl p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4A3540]">Lịch hẹn sắp tới</h2>
          <button
            type="button"
            onClick={() => setShowAppointmentModal(true)}
            className="liquid-glass-btn min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-bold text-[#D96B84] flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Ghi lịch hẹn</span>
          </button>
        </div>

        {nextAppointment ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/65 border border-white/80">
              <div className="w-14 h-14 rounded-2xl bg-[#FCEEF2] border border-[#E8899E]/40 flex flex-col items-center justify-center shrink-0">
                <span className="text-[11px] font-bold text-[#D96B84]">
                  {getVietnameseWeekday(nextAppointment.dateISO)}
                </span>
                <span className="text-base font-extrabold text-[#4A3540]">
                  {formatDayMonth(nextAppointment.dateISO).split('/')[0]}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#4A3540] truncate">
                  {nextAppointment.title || 'Khám thai định kỳ'}
                </p>
                <p className="text-xs text-[#7A6170] truncate mt-0.5">
                  {nextAppointment.timeStr}
                  {nextAppointment.place ? ` · ${nextAppointment.place}` : ''}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="px-2.5 py-1 rounded-xl bg-[#FCEEF2] text-[#D96B84] text-xs font-bold">
                  {diffDaysFromToday(nextAppointment.dateISO) === 0
                    ? 'Hôm nay'
                    : `Còn ${diffDaysFromToday(nextAppointment.dateISO)} ngày`}
                </span>
                <button
                  type="button"
                  onClick={() => deleteAppointment(nextAppointment.id)}
                  aria-label="Xóa lịch hẹn"
                  className="text-[11px] text-[#7A6170] hover:text-[#B23B3B] underline min-h-[32px] px-1"
                >
                  Xóa
                </button>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-bold text-[#4A3540]">Chuẩn bị trước buổi khám:</p>
              {[
                { key: 'docs', label: 'Mang theo sổ khám và phiếu siêu âm lần trước' },
                { key: 'fasting', label: 'Kiểm tra xem có cần nhịn ăn sáng trước xét nghiệm không' },
                { key: 'questions', label: 'Xem lại danh sách câu hỏi muốn hỏi bác sĩ' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white/50 cursor-pointer text-xs text-[#4A3540]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(prepChecked[item.key])}
                    onChange={(e) =>
                      setPrepChecked((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#D96B84]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-white/50 text-center space-y-2">
            <p className="text-xs text-[#7A6170]">
              Chưa có lịch hẹn sắp tới. Mẹ có thể tự ghi lại ngày hẹn tái khám để nhớ lịch.
            </p>
          </div>
        )}

        <p className="text-[11px] text-[#7A6170] italic">
          Lịch do mẹ tự ghi. App nhắc mẹ trước 1 ngày.
        </p>
      </div>

      {/* Card: 8 mốc khám thai */}
      <div className="liquid-glass-card rounded-3xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4A3540]">8 mốc khám thai</h2>
          <span className="text-xs font-semibold text-[#7A6170]">
            {milestoneStatuses.filter((m) => m.status === 'done').length}/8 mốc
          </span>
        </div>

        <div className="grid grid-cols-8 gap-1 pt-1">
          {milestoneStatuses.map((m) => (
            <div key={m.id} className="flex flex-col items-center gap-1.5">
              {m.status === 'done' && (
                <div
                  title={m.title}
                  className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm"
                >
                  <Check className="w-4 h-4" />
                </div>
              )}
              {m.status === 'missed' && (
                <div
                  title={m.title}
                  className="w-8 h-8 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center font-bold text-xs shadow-sm"
                >
                  <HelpCircle className="w-4 h-4" />
                </div>
              )}
              {m.status === 'next' && (
                <div
                  title={m.title}
                  className="w-8 h-8 rounded-full bg-[#D96B84] text-white flex items-center justify-center ring-4 ring-[#F3A9BB]/50 shadow-sm"
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-white" />
                </div>
              )}
              {m.status === 'future' && (
                <div
                  title={m.title}
                  className="w-8 h-8 rounded-full border-2 border-[#E8899E]/50 bg-white/60 flex items-center justify-center"
                />
              )}
              <span className="text-[10px] font-bold text-[#4A3540] text-center">
                {m.label}
              </span>
            </div>
          ))}
        </div>

        {missedMilestone && (
          <div className="rounded-2xl p-3.5 bg-amber-50/95 border border-amber-400 space-y-2.5">
            <p className="text-xs font-semibold text-amber-950 leading-relaxed">
              Mốc tuần {missedMilestone.weekStart}–{missedMilestone.weekEnd} chưa có lần khám nào được ghi. Mẹ đã đi khám mốc này chưa?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAddCheckup(missedMilestone.weekStart)}
                className="liquid-glass-btn-primary min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold"
              >
                Đã khám, ghi lại
              </button>
              <button
                type="button"
                onClick={() => skipMilestone(missedMilestone.id)}
                className="liquid-glass-btn min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold text-[#7A6170]"
              >
                Bỏ qua
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Card: Các lần đã khám */}
      <div className="liquid-glass-card rounded-3xl p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4A3540]">Các lần đã khám</h2>
          <button
            type="button"
            onClick={() => setSubScreen('chart')}
            className="liquid-glass-btn min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold text-[#D96B84] flex items-center gap-1.5"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Biểu đồ tăng trưởng</span>
          </button>
        </div>

        {sortedResultsDesc.length === 0 ? (
          <div className="p-5 rounded-2xl bg-white/50 text-center space-y-3">
            <p className="text-xs text-[#7A6170]">
              Chưa có kết quả khám thai nào. Mẹ hãy chụp phiếu siêu âm hoặc nhập tay lần khám đầu tiên nhé.
            </p>
            <button
              type="button"
              onClick={() => openAddCheckup()}
              className="liquid-glass-btn-primary min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm lần khám đầu tiên</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedResultsDesc.map((r) => {
              const efwPct = r.efwGrams
                ? getPercentile('efw', r.efwGrams, r.gaWeeks, r.gaDays)
                : null;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setSelectedResultId(r.id);
                    setSubScreen('detail');
                  }}
                  className="w-full min-h-[60px] p-3.5 rounded-2xl bg-white/65 hover:bg-white/90 border border-white/80 flex items-center justify-between gap-3 text-left transition-all"
                >
                  <div>
                    <p className="text-sm font-bold text-[#4A3540]">
                      Tuần {r.gaWeeks} · {formatDayMonth(r.dateISO)}
                    </p>
                    <p className="text-xs text-[#7A6170] mt-0.5">
                      EFW {r.efwGrams ? `${r.efwGrams} g` : 'chưa ghi'} · HA{' '}
                      {r.bpSystolic && r.bpDiastolic
                        ? `${r.bpSystolic}/${r.bpDiastolic}`
                        : 'chưa ghi'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-xl bg-[#FCEEF2] text-[#4A3540] text-xs font-bold">
                      {efwPct !== null ? `P${efwPct}` : 'Chưa tính được percentile'}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#7A6170]" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
      {showAppointmentModal && (
        <div className="fixed inset-0 z-[140] liquid-glass-backdrop flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.72 }}
            className="liquid-glass-modal rounded-3xl p-5 w-full max-w-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#4A3540]">Ghi lịch hẹn khám thai</h3>
              <button
                type="button"
                onClick={() => setShowAppointmentModal(false)}
                className="liquid-glass-btn min-h-[44px] px-3 rounded-xl text-xs font-bold text-[#7A6170]"
              >
                Đóng
              </button>
            </div>
            <form onSubmit={handleSaveAppointment} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                  Tên buổi khám
                </label>
                <input
                  type="text"
                  value={apptTitle}
                  onChange={(e) => setApptTitle(e.target.value)}
                  placeholder={`Khám thai định kỳ tuần ${dating.weeks + 2}`}
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                  Nơi khám (tự gõ)
                </label>
                <input
                  type="text"
                  value={apptPlace}
                  onChange={(e) => setApptPlace(e.target.value)}
                  placeholder="Phòng khám bác sĩ đang theo dõi"
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-[#7A6170] block mb-1">Ngày hẹn</label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm text-[#4A3540]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#7A6170] block mb-1">Giờ hẹn</label>
                  <input
                    type="time"
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm text-[#4A3540]"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">Ghi chú</label>
                <input
                  type="text"
                  value={apptNote}
                  onChange={(e) => setApptNote(e.target.value)}
                  placeholder="Ví dụ: Nhịn ăn sáng để xét nghiệm máu"
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
                />
              </div>
              <p className="text-[11px] text-[#7A6170]">
                Đây là sổ nhắc cá nhân trên điện thoại của mẹ, không gửi đặt lịch tới bệnh viện.
              </p>
              <button
                type="submit"
                className="liquid-glass-btn-primary w-full min-h-[44px] py-3 rounded-2xl text-sm font-bold"
              >
                Lưu lịch nhắc
              </button>
            </form>
          </motion.div>
        </div>
      )}
      </AnimatePresence>

      {/* ================================================================
          THÊM LẦN KHÁM — FULL-SCREEN OVERLAY PAGE
          ================================================================ */}
      <AnimatePresence>
        {subScreen === 'add' && (
          <motion.div
            key="add-checkup-page"
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36, mass: 0.9 }}
            className="fixed inset-0 z-40 flex flex-col liquid-glass-canvas"
          >
            {/* Sticky header — replaces app header */}
            <div className="liquid-glass-bar border-b shrink-0">
              <div className="max-w-3xl mx-auto px-4 sm:px-6 h-15 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubScreen('overview')}
                  aria-label="Quay lại tổng quan khám thai"
                  className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#D96B84] cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="leading-tight">
                  <h1 className="text-xl font-extrabold text-[#4A3540]">Thêm lần khám</h1>
                  <p className="text-xs font-medium text-[#7A6170]">Nhập thủ công hoặc chụp phiếu siêu âm</p>
                </div>
              </div>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 pb-10 space-y-4">
                {/* AI camera scan */}
                <button
                  type="button"
                  onClick={() => setShowCameraModal(true)}
                  className="w-full text-left rounded-3xl p-4 bg-[#FCEEF2] border-2 border-[#E8899E]/50 hover:border-[#D96B84] transition-all flex items-center gap-4 shadow-sm"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#D96B84] text-white flex items-center justify-center shrink-0">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#4A3540]">Chụp phiếu siêu âm</p>
                    <p className="text-xs text-[#7A6170] mt-0.5 leading-relaxed">
                      AI điền số giúp mẹ, mẹ kiểm tra lại trước khi lưu
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#D96B84] shrink-0" />
                </button>

                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-[#E8899E]/30" />
                  <span className="text-xs font-semibold text-[#7A6170]">hoặc nhập tay</span>
                  <div className="flex-1 h-px bg-[#E8899E]/30" />
                </div>

                {addScreenJSX}
              </div>
            </div>

            <UltrasoundCameraModal
              isOpen={showCameraModal}
              onClose={() => setShowCameraModal(false)}
              onSaved={(newId) => {
                setSelectedResultId(newId);
                setSubScreen('detail');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
