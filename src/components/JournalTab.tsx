import React, { useState, useMemo } from 'react';
import {
  Plus,
  X,
  Image as ImageIcon,
  Trash2,
  Heart,
  Activity,
  Smile,
  CheckCircle2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePregnancyStore, MoodEmoji } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { formatFullDate, getTodayISO } from '../utils/formatDate';

type JournalSubTab = 'memories' | 'symptoms' | 'emotions';

const COMMON_SYMPTOMS: string[] = [
  'Đau mỏi thắt lưng',
  'Buồn nôn / ốm nghén',
  'Mệt mỏi, buồn ngủ',
  'Ợ nóng, đầy bụng',
  'Chuột rút bắp chân',
  'Phù nhẹ cổ chân',
  'Căng tức ngực',
  'Khó ngủ ban đêm',
];

const MOOD_CONFIG: Record<
  MoodEmoji,
  { label: string; emoji: MoodEmoji; circleBg: string; badgeClass: string }
> = {
  '😊': {
    label: 'Vui vẻ',
    emoji: '😊',
    circleBg: 'bg-[#F8A4B8] text-white',
    badgeClass: 'bg-[#FCEEF2] text-[#D96B84]',
  },
  '💪': {
    label: 'Khỏe khoắn',
    emoji: '💪',
    circleBg: 'bg-emerald-400 text-white',
    badgeClass: 'bg-emerald-50 text-emerald-700',
  },
  '😐': {
    label: 'Bình thường',
    emoji: '😐',
    circleBg: 'bg-[#E8899E] text-white',
    badgeClass: 'bg-[#FCEEF2] text-[#C95B75]',
  },
  '😴': {
    label: 'Hơi mệt',
    emoji: '😴',
    circleBg: 'bg-amber-400 text-amber-950',
    badgeClass: 'bg-amber-50 text-amber-800',
  },
  '🤢': {
    label: 'Khó chịu',
    emoji: '🤢',
    circleBg: 'bg-orange-400 text-white',
    badgeClass: 'bg-orange-50 text-orange-800',
  },
  '😢': {
    label: 'Nhạy cảm',
    emoji: '😢',
    circleBg: 'bg-purple-400 text-white',
    badgeClass: 'bg-purple-50 text-purple-800',
  },
};

const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

async function compressJournalImage(file: File, maxDim = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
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

export function JournalTab() {
  const {
    journalEntries,
    addJournalEntry,
    deleteJournalEntry,
    symptomLogs,
    addSymptomLog,
  } = usePregnancyStore();
  const dating = usePregnancyDating();
  const todayISO = getTodayISO();

  const [activeSubTab, setActiveSubTab] = useState<JournalSubTab>('memories');
  const [showWriteModal, setShowWriteModal] = useState(false);

  // Modal Form state
  const [entryDate, setEntryDate] = useState(todayISO);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryMood, setEntryMood] = useState<MoodEmoji>('😊');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomSeverity, setSymptomSeverity] = useState<'Nhẹ' | 'Vừa' | 'Nặng'>('Nhẹ');
  const [photoDataUrl, setPhotoDataUrl] = useState('');

  const sortedEntries = useMemo(
    () => [...journalEntries].sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    [journalEntries]
  );

  const sortedSymptoms = useMemo(
    () => [...symptomLogs].sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    [symptomLogs]
  );

  // Build 7 days of current week (Mon -> Sun)
  const currentWeekDays = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon...
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);

    const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    return labels.map((label, idx) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const foundEntry = journalEntries.find((e) => e.dateISO === iso);
      return {
        label,
        iso,
        isToday: iso === todayISO,
        mood: foundEntry?.mood,
      };
    });
  }, [journalEntries, todayISO]);

  const openWriteModalForDate = (iso = todayISO) => {
    setEntryDate(iso);
    setEntryTitle('');
    setEntryContent('');
    setEntryMood('😊');
    setSelectedSymptoms([]);
    setSymptomSeverity('Nhẹ');
    setPhotoDataUrl('');
    setShowWriteModal(true);
  };

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressJournalImage(file, 1200);
      setPhotoDataUrl(compressed);
    } catch {
      // ignore
    }
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle.trim() && !entryContent.trim() && selectedSymptoms.length === 0) return;

    const targetDate = entryDate || todayISO;

    if (entryTitle.trim() || entryContent.trim() || photoDataUrl) {
      addJournalEntry({
        dateISO: targetDate,
        weekNumber: dating.weeks,
        title: entryTitle.trim() || `Nhật ký tuần ${dating.weeks}`,
        content: entryContent.trim(),
        mood: entryMood,
        photoDataUrl: photoDataUrl || undefined,
      });
    }

    selectedSymptoms.forEach((sym) => {
      addSymptomLog({
        dateISO: targetDate,
        weekNumber: dating.weeks,
        symptomName: sym,
        severity: symptomSeverity,
        note: entryContent.trim(),
      });
    });

    setShowWriteModal(false);
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl font-extrabold text-[#4A3540]">Nhật ký</h1>
          <p className="text-xs font-semibold text-[#7A6170]">
            {journalEntries.length} mục đã lưu
          </p>
        </div>
        <button
          type="button"
          onClick={() => openWriteModalForDate(todayISO)}
          className="liquid-glass-btn-primary min-h-[44px] px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Nhật ký</span>
        </button>
      </div>

      {/* Equal 3-part Tab Bar: Kỷ niệm | Triệu chứng | Cảm xúc */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl liquid-glass-subcard">
        {[
          { id: 'memories' as JournalSubTab, label: 'Kỷ niệm' },
          { id: 'symptoms' as JournalSubTab, label: 'Triệu chứng' },
          { id: 'emotions' as JournalSubTab, label: 'Cảm xúc' },
        ].map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`relative min-h-[44px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                active ? 'text-[#C95B75]' : 'text-[#7A6170]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="journal-subtab-pill"
                  transition={IOS_SPRING}
                  className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Card: Tâm trạng tuần này */}
      <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#4A3540]">Tâm trạng tuần này</h2>
          <span className="text-xs text-[#7A6170]">Chạm để ghi hôm nay</span>
        </div>
        <div className="grid grid-cols-7 gap-2 pt-1">
          {currentWeekDays.map((d) => {
            const moodInfo = d.mood ? MOOD_CONFIG[d.mood] : null;
            return (
              <div key={d.iso} className="flex flex-col items-center gap-1.5">
                {d.isToday && !moodInfo ? (
                  <button
                    type="button"
                    onClick={() => openWriteModalForDate(d.iso)}
                    aria-label={`Ghi tâm trạng ngày ${d.label}`}
                    className="w-10 h-10 rounded-full border-2 border-dashed border-[#D96B84] bg-[#FCEEF2]/60 text-[#D96B84] flex items-center justify-center font-bold text-base hover:bg-[#FCEEF2] transition-colors"
                  >
                    +
                  </button>
                ) : moodInfo ? (
                  <button
                    type="button"
                    onClick={() => openWriteModalForDate(d.iso)}
                    title={moodInfo.label}
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-base shadow-sm ${moodInfo.circleBg}`}
                  >
                    {moodInfo.emoji}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openWriteModalForDate(d.iso)}
                    aria-label={`Ghi tâm trạng ngày ${d.label}`}
                    className="w-10 h-10 rounded-full bg-white/60 border border-[#E8899E]/30 flex items-center justify-center text-xs text-[#7A6170]"
                  />
                )}
                <span
                  className={`text-[11px] font-bold ${
                    d.isToday ? 'text-[#D96B84]' : 'text-[#7A6170]'
                  }`}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* SubTab 1: Kỷ niệm */}
      {activeSubTab === 'memories' && (
        <div className="space-y-3.5">
          {sortedEntries.length === 0 ? (
            <div className="liquid-glass-card rounded-3xl p-6 text-center space-y-3">
              <Heart className="w-8 h-8 text-[#E8899E] mx-auto" />
              <p className="text-xs text-[#7A6170] leading-relaxed">
                Mẹ chưa có trang nhật ký nào. Hãy bấm nút &ldquo;+ Viết&rdquo; ở góc trên để lưu lại kỷ niệm, hình ảnh và cảm xúc cùng bé nhé.
              </p>
              <button
                type="button"
                onClick={() => openWriteModalForDate(todayISO)}
                className="liquid-glass-btn-primary min-h-[44px] px-4 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Viết trang đầu tiên</span>
              </button>
            </div>
          ) : (
            sortedEntries.map((entry) => {
              const moodInfo = MOOD_CONFIG[entry.mood] || MOOD_CONFIG['😊'];
              const daySymptoms = symptomLogs.filter((s) => s.dateISO === entry.dateISO);

              return (
                <div
                  key={entry.id}
                  className="liquid-glass-card rounded-3xl overflow-hidden border border-white/80"
                >
                  {entry.photoDataUrl && (
                    <img
                      src={entry.photoDataUrl}
                      alt={entry.title || 'Ảnh kỷ niệm'}
                      className="w-full max-h-72 object-cover border-b border-[#E8899E]/20"
                    />
                  )}
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B84]">
                        TUẦN {entry.weekNumber} · {formatFullDate(entry.dateISO)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-xl text-[11px] font-bold ${moodInfo.badgeClass}`}
                        >
                          {moodInfo.emoji} {moodInfo.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteJournalEntry(entry.id)}
                          aria-label="Xóa nhật ký"
                          className="min-h-[36px] min-w-[36px] rounded-xl text-[#7A6170] hover:text-[#B23B3B] flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {entry.title && (
                      <h3 className="text-base font-extrabold text-[#4A3540]">{entry.title}</h3>
                    )}

                    {entry.content && (
                      <p className="text-xs text-[#4A3540] leading-relaxed whitespace-pre-line">
                        {entry.content}
                      </p>
                    )}

                    {daySymptoms.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {daySymptoms.map((sym) => (
                          <span
                            key={sym.id}
                            className="px-2.5 py-1 rounded-xl bg-white/70 text-[#4A3540] text-[11px] font-semibold"
                          >
                            {sym.symptomName} ({sym.severity})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SubTab 2: Triệu chứng */}
      {activeSubTab === 'symptoms' && (
        <div className="space-y-3.5">
          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#D96B84]" />
                <h2 className="text-sm font-bold text-[#4A3540]">Triệu chứng đã ghi nhận</h2>
              </div>
              <button
                type="button"
                onClick={() => openWriteModalForDate(todayISO)}
                className="liquid-glass-btn min-h-[44px] px-3 rounded-xl text-xs font-bold text-[#D96B84]"
              >
                + Ghi triệu chứng
              </button>
            </div>

            {sortedSymptoms.length === 0 ? (
              <p className="text-xs text-[#7A6170] py-2">
                Chưa có triệu chứng nào được ghi lại.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sortedSymptoms.map((sym) => (
                  <div
                    key={sym.id}
                    className="p-3 rounded-2xl bg-white/65 border border-white/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold text-[#7A6170]">
                        TUẦN {sym.weekNumber} · {formatFullDate(sym.dateISO)}
                      </p>
                      <span className="px-2 py-0.5 rounded-lg bg-[#FCEEF2] text-[#D96B84] text-[11px] font-bold">
                        Mức độ: {sym.severity}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#4A3540]">{sym.symptomName}</p>
                    {sym.note && <p className="text-xs text-[#7A6170]">{sym.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SubTab 3: Cảm xúc */}
      {activeSubTab === 'emotions' && (
        <div className="space-y-3.5">
          <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Smile className="w-4 h-4 text-[#D96B84]" />
              <h2 className="text-sm font-bold text-[#4A3540]">Nhật ký cảm xúc của mẹ</h2>
            </div>

            {sortedEntries.length === 0 ? (
              <p className="text-xs text-[#7A6170] py-2">
                Chưa có ghi nhận cảm xúc nào. Mẹ hãy chạm vào vòng tròn hôm nay hoặc bấm &ldquo;+ Viết&rdquo;.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sortedEntries.map((entry) => {
                  const moodInfo = MOOD_CONFIG[entry.mood] || MOOD_CONFIG['😊'];
                  return (
                    <div
                      key={entry.id}
                      className="p-3.5 rounded-2xl bg-white/65 border border-white/80 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-base shrink-0 ${moodInfo.circleBg}`}
                        >
                          {moodInfo.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#4A3540] truncate">
                            {moodInfo.label} · {entry.title}
                          </p>
                          <p className="text-[11px] text-[#7A6170]">
                            TUẦN {entry.weekNumber} · {formatFullDate(entry.dateISO)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Write Journal Modal */}
      <AnimatePresence>
      {showWriteModal && (
        <div className="fixed inset-0 z-[150] liquid-glass-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 48 }}
            transition={IOS_SPRING}
            className="liquid-glass-modal rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 w-full max-w-lg max-h-[92vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#4A3540]">Viết nhật ký mới</h2>
              <button
                type="button"
                onClick={() => setShowWriteModal(false)}
                aria-label="Đóng cửa sổ viết nhật ký"
                className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#7A6170]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEntry} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1">Ngày ghi</label>
                <input
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>

              {/* Mood Picker */}
              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1.5">
                  Hôm nay mẹ cảm thấy thế nào?
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(Object.keys(MOOD_CONFIG) as MoodEmoji[]).map((key) => {
                    const m = MOOD_CONFIG[key];
                    const active = entryMood === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setEntryMood(key)}
                        className={`min-h-[60px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1 transition-all ${
                          active
                            ? 'liquid-glass-active-pill ring-2 ring-[#D96B84]'
                            : 'liquid-glass-btn'
                        }`}
                      >
                        <span className="text-lg">{m.emoji}</span>
                        <span className="text-[10px] font-bold text-[#4A3540]">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title & Content */}
              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1">Tiêu đề</label>
                <input
                  type="text"
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder="Ví dụ: Nghe tiếng tim bé hoặc cú đạp đầu tiên..."
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1">Nội dung</label>
                <textarea
                  rows={3}
                  value={entryContent}
                  onChange={(e) => setEntryContent(e.target.value)}
                  placeholder="Viết vài dòng tâm sự cùng bé..."
                  className="liquid-glass-input w-full p-3.5 rounded-xl text-sm text-[#4A3540]"
                />
              </div>

              {/* Symptoms selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#4A3540] block">
                  Triệu chứng hôm nay (nếu có)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_SYMPTOMS.map((sym) => {
                    const selected = selectedSymptoms.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => toggleSymptom(sym)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                          selected
                            ? 'bg-[#D96B84] text-white'
                            : 'bg-white/70 text-[#4A3540] border border-[#E8899E]/30'
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>

                {selectedSymptoms.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs font-semibold text-[#7A6170]">Mức độ:</span>
                    {(['Nhẹ', 'Vừa', 'Nặng'] as const).map((sev) => (
                      <button
                        key={sev}
                        type="button"
                        onClick={() => setSymptomSeverity(sev)}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                          symptomSeverity === sev
                            ? 'liquid-glass-active-pill text-[#C95B75]'
                            : 'liquid-glass-btn text-[#7A6170]'
                        }`}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Photo attach */}
              <div>
                <label className="liquid-glass-btn min-h-[44px] px-4 py-2 rounded-2xl text-xs font-bold text-[#4A3540] inline-flex items-center gap-2 cursor-pointer">
                  <ImageIcon className="w-4 h-4 text-[#D96B84]" />
                  <span>Đính kèm ảnh kỷ niệm</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
                {photoDataUrl && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={photoDataUrl}
                      alt="Ảnh đính kèm"
                      className="w-16 h-16 object-cover rounded-xl border border-[#E8899E]/40"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl('')}
                      className="text-xs font-semibold text-[#B23B3B] underline min-h-[44px]"
                    >
                      Xóa ảnh
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="liquid-glass-btn-primary w-full min-h-[44px] py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Lưu nhật ký</span>
              </button>
            </form>
          </motion.div>
        </div>
      )}
      </AnimatePresence>
    </div>
  );
}
