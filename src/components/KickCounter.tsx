import React, { useEffect, useState } from 'react';
import {
  Heart,
  Plus,
  Minus,
  Square,
  RotateCcw,
  AlertTriangle,
  PhoneCall,
  Check,
  BarChart3,
  Headphones,
  Music,
  Radio,
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { usePregnancyStore } from '../store/usePregnancyStore';
import {
  PODCAST_AND_MUSIC_TRACKS,
  AudioLibraryTrack,
} from '../data/pregnancyData';
import { formatDayMonth, getTodayISO } from '../utils/formatDate';

// TODO: cần bác sĩ duyệt ngưỡng mục tiêu 10 cử động trong 2 giờ
const TARGET_KICKS = 10; // TODO: cần bác sĩ duyệt
const TOTAL_SECONDS_ALLOWED = 2 * 3600; // 2 giờ (7200 giây) // TODO: cần bác sĩ duyệt

const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

interface KickCounterProps {
  onClose?: () => void;
}

export const KickCounter: React.FC<KickCounterProps> = () => {
  const profile = usePregnancyStore((s) => s.profile);
  const kickSessions = usePregnancyStore((s) => s.kickSessions);
  const addKickSession = usePregnancyStore((s) => s.addKickSession);
  const setIsSosOpen = usePregnancyStore((s) => s.setIsSosOpen);
  const activeAudio = usePregnancyStore((s) => s.activeAudio);
  const playAudioTrack = usePregnancyStore((s) => s.playAudioTrack);
  const togglePlayPauseAudio = usePregnancyStore((s) => s.togglePlayPauseAudio);

  const [kicks, setKicks] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStoppedOrExpired, setHasStoppedOrExpired] = useState(false);
  const [note, setNote] = useState('');
  const [startTimeStr, setStartTimeStr] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [isAudioPickerOpen, setIsAudioPickerOpen] = useState(false);
  const [audioCategory, setAudioCategory] = useState<'podcast' | 'music'>('podcast');

  const handleSelectAudio = (track: AudioLibraryTrack) => {
    if (activeAudio?.id === track.id) {
      togglePlayPauseAudio();
      return;
    }
    playAudioTrack({
      id: track.id,
      title: track.title,
      subtitle: track.subtitle,
      audioType: track.audioType,
    });
  };

  const secondsRemaining = Math.max(0, TOTAL_SECONDS_ALLOWED - elapsedSeconds);
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev + 1 >= TOTAL_SECONDS_ALLOWED) {
          setIsRunning(false);
          setHasStoppedOrExpired(true);
          return TOTAL_SECONDS_ALLOWED;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const handleTapKick = () => {
    if (!isRunning && elapsedSeconds === 0) {
      setIsRunning(true);
      setHasStoppedOrExpired(false);
      const now = new Date();
      setStartTimeStr(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    }
    const nextKicks = kicks + 1;
    setKicks(nextKicks);
    if (nextKicks === TARGET_KICKS) {
      try {
        confetti({ particleCount: 45, spread: 60, origin: { y: 0.6 } });
      } catch {
        // ignore
      }
    }
  };

  const handleDecrementKick = () => {
    setKicks((prev) => Math.max(0, prev - 1));
  };

  const handleFinishOrSave = () => {
    setIsRunning(false);
    setHasStoppedOrExpired(true);
    if (kicks === 0) return;

    const now = new Date();
    const fallbackStart = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    addKickSession({
      dateISO: getTodayISO(),
      startTime: startTimeStr || fallbackStart,
      durationMinutes: elapsedMinutes,
      kickCount: kicks,
      note:
        note.trim() ||
        `Đếm trong 2 giờ: ghi nhận ${kicks}/${TARGET_KICKS} cử động trong ${elapsedMinutes} phút.`,
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleReset = () => {
    setIsRunning(false);
    setHasStoppedOrExpired(false);
    setKicks(0);
    setElapsedSeconds(0);
    setStartTimeStr('');
    setNote('');
  };

  const formatCountdown = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(
        2,
        '0'
      )}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressRatio = Math.min(1, kicks / TARGET_KICKS);
  const totalTicks = 60;
  const activeTicks = Math.round(progressRatio * totalTicks);

  // Hiện cảnh báo đỏ khi hết 2 giờ mà chưa đủ 10 cử động, hoặc mẹ bấm dừng khi chưa đủ 10 cử động
  const showLowKickWarning =
    (elapsedSeconds >= TOTAL_SECONDS_ALLOWED && kicks < TARGET_KICKS) ||
    (hasStoppedOrExpired && kicks < TARGET_KICKS);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#4A3540] dark:text-[#FDF2F5]">
            Đếm cử động thai nhi
          </h2>
          <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8]">
            Mục tiêu theo dõi: {TARGET_KICKS} cử động trong 2 giờ · Đang chờ bác sĩ duyệt
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsRunning(false);
            setHasStoppedOrExpired(true);
          }}
          className="min-h-[44px] px-4 rounded-full liquid-glass-btn text-xs font-semibold text-[#B23B3B] dark:text-[#FFB8C9] flex items-center gap-1.5 cursor-pointer"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Bé cử động ít hơn mọi ngày?</span>
        </button>
      </div>

      {/* KHUNG CẢNH BÁO ĐỎ Y KHOA (ĐÚNG NỘI DUNG GIAI ĐOẠN 1.1) */}
      {showLowKickWarning && (
        <div
          role="alert"
          className="rounded-3xl bg-[#B23B3B]/12 dark:bg-[#B23B3B]/25 border-2 border-[#B23B3B] p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#B23B3B] dark:text-[#FFB8C9] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-[#B23B3B] dark:text-[#FFD6D6]">
                Bé cử động ít hơn mọi ngày?
              </h3>
              <p className="text-sm font-semibold text-[#4A3540] dark:text-[#FDF2F5] leading-relaxed">
                Mẹ đừng chờ đến mai. Hãy gọi bác sĩ hoặc đến bệnh viện ngay để được kiểm tra tim thai.
              </p>
              <p className="text-xs text-[#7A6170] dark:text-[#E2C6D2]">
                Không nên tự uống nước lạnh hay ăn đồ ngọt để &ldquo;đánh thức&rdquo; bé rồi chờ đếm lại.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {profile.doctorPhone ? (
              <a
                href={`tel:${profile.doctorPhone}`}
                className="min-h-[46px] rounded-full bg-[#B23B3B] hover:bg-[#992F2F] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Gọi bác sĩ</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setIsSosOpen(true)}
                className="min-h-[46px] rounded-full bg-[#B23B3B] hover:bg-[#992F2F] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Gọi bác sĩ</span>
              </button>
            )}

            <a
              href="tel:115"
              className="min-h-[46px] rounded-full liquid-glass-btn border border-[#B23B3B]/50 text-[#B23B3B] dark:text-[#FFD6D6] text-xs font-bold flex items-center justify-center gap-2"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Gọi 115</span>
            </a>
          </div>
        </div>
      )}

      {/* THÔNG BÁO KHI ĐỦ 10 CỬ ĐỘNG (ĐÚNG NỘI DUNG GIAI ĐOẠN 1.1) */}
      {kicks >= TARGET_KICKS && (
        <div className="rounded-3xl bg-[#7DC9A0]/20 border border-[#7DC9A0] p-4 flex items-start gap-3">
          <Check className="w-5 h-5 text-[#4A8F6B] dark:text-[#7DC9A0] shrink-0 mt-0.5" />
          <p className="text-xs font-semibold text-[#4A3540] dark:text-[#FDF2F5] leading-relaxed">
            Đã ghi lại: 10 cử động sau {elapsedMinutes} phút. Nếu có lúc nào mẹ thấy bé cử động khác thường, hãy đi khám ngay, kể cả khi vừa đếm đủ.
          </p>
        </div>
      )}

      {/* VÒNG ĐỒNG HỒ ĐẾM THAI MÁY */}
      <div className="rounded-3xl liquid-glass-subcard p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
            {Array.from({ length: totalTicks }).map((_, idx) => {
              const angle = (idx / totalTicks) * 360;
              const isPassed = idx < activeTicks;
              const isHighlightSpike = isPassed && idx % 6 === 0;
              const innerR = 96;
              const outerR = isHighlightSpike ? 114 : isPassed ? 105 : 102;
              const rad = (angle * Math.PI) / 180;
              const x1 = 120 + innerR * Math.cos(rad);
              const y1 = 120 + innerR * Math.sin(rad);
              const x2 = 120 + outerR * Math.cos(rad);
              const y2 = 120 + outerR * Math.sin(rad);
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isPassed ? '#E8899E' : '#E5D4DC'}
                  strokeWidth={isHighlightSpike ? '2.5' : '2'}
                  strokeLinecap="round"
                />
              );
            })}
            <circle
              cx="120"
              cy="120"
              r="84"
              fill="none"
              stroke="#FDE2E9"
              strokeWidth="10"
              className="dark:opacity-25"
            />
            <circle
              cx="120"
              cy="120"
              r="84"
              fill="none"
              stroke="#F8A4B8"
              strokeWidth="10"
              strokeDasharray={2 * Math.PI * 84}
              strokeDashoffset={2 * Math.PI * 84 * (1 - progressRatio)}
              strokeLinecap="round"
              className="transition-all duration-300"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
            <span className="text-xs font-medium text-[#7A6170] dark:text-[#C5AAB8]">
              Thời gian còn lại
            </span>
            <span className="text-3xl font-bold text-[#4A3540] dark:text-[#FDF2F5] tabular-nums tracking-tight mt-1">
              {formatCountdown(secondsRemaining)}
            </span>
            <span className="text-[11px] font-semibold text-[#D96B84] dark:text-[#FFB8C9] mt-1">
              Mục tiêu: {TARGET_KICKS} lần / 2 giờ
            </span>
          </div>
        </div>

        {/* Giờ bắt đầu & Số lần cử động */}
        <div className="grid grid-cols-2 gap-8 w-full max-w-xs">
          <div>
            <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8]">Giờ bắt đầu</p>
            <p className="text-lg font-bold text-[#4A3540] dark:text-[#FDF2F5] tabular-nums mt-0.5">
              {startTimeStr || '--:--'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8]">Số lần cử động</p>
            <p className="text-lg font-bold text-[#4A3540] dark:text-[#FDF2F5] tabular-nums mt-0.5">
              {kicks}
            </p>
          </div>
        </div>

        {/* 3 NÚT ĐIỀU KHIỂN: [ - ]   [ + ]   [ DỪNG/LƯU ] */}
        <div className="flex items-center justify-center gap-7 pt-1">
          <button
            type="button"
            onClick={handleDecrementKick}
            disabled={kicks === 0}
            aria-label="Giảm 1 lần cử động"
            className="w-13 h-13 min-h-[44px] min-w-[44px] rounded-full liquid-glass-btn text-[#D96B84] dark:text-[#FFB8C9] disabled:opacity-40 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Minus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleTapKick}
            aria-label="Ghi nhận bé cử động"
            className="w-22 h-22 min-h-[44px] min-w-[44px] rounded-full liquid-glass-btn-primary text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform cursor-pointer border-4 border-white/80 dark:border-[#2A1D24]"
          >
            <Plus className="w-10 h-10 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={handleFinishOrSave}
            aria-label="Kết thúc và lưu phiên đếm"
            className="w-13 h-13 min-h-[44px] min-w-[44px] rounded-full liquid-glass-btn text-[#D96B84] dark:text-[#FFB8C9] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Square className="w-5 h-5 fill-current" />
          </button>
        </div>

        {savedNotice && (
          <p className="text-xs font-semibold text-[#4A8F6B] dark:text-[#7DC9A0]">
            Đã lưu phiên đếm thai máy vào lịch sử của mẹ.
          </p>
        )}

        {/* Ghi chú & Đặt lại */}
        <div className="w-full max-w-md flex items-center gap-2 pt-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú thêm (ví dụ: Đếm sau bữa tối)..."
            className="flex-1 min-h-[44px] rounded-2xl liquid-glass-input px-3.5 text-xs text-[#4A3540] dark:text-[#FDF2F5]"
          />
          <button
            type="button"
            onClick={handleReset}
            aria-label="Đặt lại bộ đếm"
            className="min-h-[44px] px-4 rounded-2xl liquid-glass-btn text-xs font-semibold text-[#7A6170] dark:text-[#C5AAB8] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại</span>
          </button>
        </div>
      </div>

      {/* CHẾ ĐỘ CHỌN PODCAST & NHẠC TRONG LÚC CHỜ ĐẾM — độ trong suốt đồng bộ với Bottom Navigation */}
      <motion.div
        layout
        transition={IOS_SPRING}
        className="rounded-3xl liquid-glass-nav p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <motion.div
              animate={activeAudio?.isPlaying ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              transition={
                activeAudio?.isPlaying
                  ? { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }
                  : { duration: 0.2 }
              }
              className="w-10 h-10 rounded-2xl liquid-glass-subcard text-[#D96B84] dark:text-[#FFB8C9] flex items-center justify-center shrink-0"
            >
              <Headphones className="w-5 h-5" />
            </motion.div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#4A3540] dark:text-[#FDF2F5] truncate">
                {activeAudio ? activeAudio.title : 'Nghe Podcast & Nhạc trong lúc chờ đếm'}
              </p>
              <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8] truncate">
                {activeAudio
                  ? activeAudio.isPlaying
                    ? 'Đang phát thư giãn — đồng hồ đếm vẫn chạy bình thường'
                    : 'Đang tạm dừng'
                  : 'Chọn podcast hoặc nhạc êm dịu để mẹ thư giãn suốt phiên đếm'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsAudioPickerOpen((prev) => !prev)}
              className="min-h-[40px] px-3.5 rounded-full liquid-glass-btn text-xs font-bold text-[#D96B84] dark:text-[#FFB8C9] flex items-center gap-1 cursor-pointer"
            >
              <span>{isAudioPickerOpen ? 'Thu gọn' : 'Chọn bài'}</span>
              {isAudioPickerOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </motion.button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isAudioPickerOpen && (
            <motion.div
              key="kick-audio-picker"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={IOS_SPRING}
              className="overflow-hidden"
            >
              <div className="pt-2 border-t border-white/50 dark:border-white/10 space-y-2.5">
                <div className="flex items-center gap-1.5 p-1 rounded-2xl liquid-glass-subcard">
                  <button
                    type="button"
                    onClick={() => setAudioCategory('podcast')}
                    className={`relative flex-1 min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      audioCategory === 'podcast'
                        ? 'text-[#C95B75] dark:text-[#FFB8C9]'
                        : 'text-[#7A6170] dark:text-[#C5AAB8]'
                    }`}
                  >
                    {audioCategory === 'podcast' && (
                      <motion.span
                        layoutId="kick-audio-category-pill"
                        transition={IOS_SPRING}
                        className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                      />
                    )}
                    <Radio className="relative z-10 w-3.5 h-3.5" />
                    <span className="relative z-10">Podcast</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioCategory('music')}
                    className={`relative flex-1 min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      audioCategory === 'music'
                        ? 'text-[#C95B75] dark:text-[#FFB8C9]'
                        : 'text-[#7A6170] dark:text-[#C5AAB8]'
                    }`}
                  >
                    {audioCategory === 'music' && (
                      <motion.span
                        layoutId="kick-audio-category-pill"
                        transition={IOS_SPRING}
                        className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                      />
                    )}
                    <Music className="relative z-10 w-3.5 h-3.5" />
                    <span className="relative z-10">Nhạc thư giãn</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {PODCAST_AND_MUSIC_TRACKS.filter((t) => t.category === audioCategory).map(
                    (track, idx) => {
                      const isCurrent = activeAudio?.id === track.id;
                      const isPlaying = isCurrent && activeAudio?.isPlaying;
                      return (
                        <motion.button
                          key={track.id}
                          type="button"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...IOS_SPRING, delay: idx * 0.03 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleSelectAudio(track)}
                          className={`w-full min-h-[48px] px-3 py-2.5 rounded-2xl liquid-glass-btn flex items-center justify-between gap-3 text-left cursor-pointer transition-shadow ${
                            isCurrent ? 'ring-2 ring-[#F8A4B8]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-lg shrink-0">{track.emoji}</span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#4A3540] dark:text-[#FDF2F5] truncate">
                                {track.title}
                              </p>
                              <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8] truncate">
                                {track.durationLabel} · {track.subtitle}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                              isPlaying
                                ? 'liquid-glass-btn-primary text-white'
                                : 'bg-[#FCEEF2] dark:bg-[#35232D] text-[#D96B84] dark:text-[#FFB8C9]'
                            }`}
                          >
                            {isPlaying ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5 ml-0.5" />
                            )}
                          </span>
                        </motion.button>
                      );
                    }
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* LỊCH SỬ CÁC LẦN ĐẾM GẦN ĐÂY */}
      {kickSessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#E8899E]" />
            <h3 className="text-xs font-bold text-[#4A3540] dark:text-[#FDF2F5]">
              Lịch sử các lần đếm gần đây
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {kickSessions.slice(0, 6).map((s) => (
              <div
                key={s.id}
                className="rounded-2xl liquid-glass-subcard p-3.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-[11px] text-[#7A6170] dark:text-[#C5AAB8] tabular-nums">
                  <span>{formatDayMonth(s.dateISO)}</span>
                  <span>{s.startTime}</span>
                </div>
                <p className="text-sm font-bold text-[#D96B84] dark:text-[#FFB8C9] tabular-nums">
                  {s.kickCount} cử động · {s.durationMinutes} phút
                </p>
                {s.note && (
                  <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8] line-clamp-2">
                    {s.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
