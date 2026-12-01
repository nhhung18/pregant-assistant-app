import React, { useEffect, useState } from 'react';
import {
  Play,
  Square,
  AlertTriangle,
  PhoneCall,
  MapPin,
  Trash2,
} from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { getTodayISO } from '../utils/formatDate';

// TODO: cần bác sĩ duyệt ngưỡng quy tắc 5-1-1 và cảnh báo sinh non
const WINDOW_60_MIN_MS = 60 * 60 * 1000; // TODO: cần bác sĩ duyệt
const RULE_511_MIN_COUNT = 6; // TODO: cần bác sĩ duyệt
const RULE_511_MAX_INTERVAL_SEC = 5 * 60; // 5 phút (300 giây) // TODO: cần bác sĩ duyệt
const RULE_511_MIN_DURATION_SEC = 60; // 60 giây // TODO: cần bác sĩ duyệt
const PRETERM_WEEK_LIMIT = 37; // TODO: cần bác sĩ duyệt
const PRETERM_MIN_COUNT_60M = 2; // TODO: cần bác sĩ duyệt

export const ContractionTimer: React.FC = () => {
  const profile = usePregnancyStore((s) => s.profile);
  const contractions = usePregnancyStore((s) => s.contractions);
  const addContraction = usePregnancyStore((s) => s.addContraction);
  const clearContractions = usePregnancyStore((s) => s.clearContractions);
  const setIsSosOpen = usePregnancyStore((s) => s.setIsSosOpen);

  const dating = usePregnancyDating();

  const [activeStartMs, setActiveStartMs] = useState<number | null>(null);
  const [activeSeconds, setActiveSeconds] = useState(0);

  useEffect(() => {
    if (!activeStartMs) return;
    const t = window.setInterval(() => {
      setActiveSeconds(Math.floor((Date.now() - activeStartMs) / 1000));
    }, 500);
    return () => clearInterval(t);
  }, [activeStartMs]);

  const handleToggleContraction = () => {
    if (!activeStartMs) {
      setActiveStartMs(Date.now());
      setActiveSeconds(0);
    } else {
      const endMs = Date.now();
      const durationSec = Math.max(5, Math.round((endMs - activeStartMs) / 1000));
      const lastRecord = contractions[0];
      const intervalSec = lastRecord
        ? Math.max(10, Math.round((activeStartMs - lastRecord.startTimeMs) / 1000))
        : null;

      addContraction({
        dateISO: getTodayISO(),
        startTimeMs: activeStartMs,
        endTimeMs: endMs,
        durationSec,
        intervalSec,
      });
      setActiveStartMs(null);
      setActiveSeconds(0);
    }
  };

  const nowMs = Date.now();
  const recent60m = contractions.filter((c) => nowMs - c.startTimeMs <= WINDOW_60_MIN_MS);

  const avgDurationSec =
    recent60m.length > 0
      ? Math.round(recent60m.reduce((acc, c) => acc + c.durationSec, 0) / recent60m.length)
      : 0;

  const intervalsIn60m = recent60m
    .map((c) => c.intervalSec)
    .filter((v): v is number => typeof v === 'number' && v > 0);

  const avgIntervalSec =
    intervalsIn60m.length > 0
      ? Math.round(intervalsIn60m.reduce((acc, v) => acc + v, 0) / intervalsIn60m.length)
      : null;

  // Điều kiện cảnh báo sinh non trước 37 tuần (ưu tiên cao hơn)
  const isPretermAlert =
    dating.weeks < PRETERM_WEEK_LIMIT && recent60m.length >= PRETERM_MIN_COUNT_60M;

  // Điều kiện quy tắc 5-1-1 trong 60 phút gần nhất
  const isRule511Met =
    !isPretermAlert &&
    recent60m.length >= RULE_511_MIN_COUNT &&
    avgIntervalSec !== null &&
    avgIntervalSec <= RULE_511_MAX_INTERVAL_SEC &&
    avgDurationSec >= RULE_511_MIN_DURATION_SEC;

  const formatIntervalText = (sec: number | null) => {
    if (sec === null) return '--';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m} phút ${s} giây` : `${s} giây`;
  };

  const mapsQuery = encodeURIComponent(profile.hospitalName || 'Bệnh viện Phụ sản');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#4A3540] dark:text-[#FDF2F5]">
          Đếm cơn co tử cung
        </h2>
        <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8]">
          Bấm khi cơn co bắt đầu gò cứng bụng và bấm lần nữa khi hết cơn · Đang chờ bác sĩ duyệt
        </p>
      </div>

      {/* KHỐI CỐ ĐỊNH CẢNH BÁO ĐI VIỆN NGAY (GIAI ĐOẠN 1.2) */}
      <div className="rounded-2xl bg-[#B23B3B]/10 dark:bg-[#B23B3B]/20 border border-[#B23B3B]/45 p-4 text-xs font-semibold text-[#4A3540] dark:text-[#FDF2F5] leading-relaxed">
        Đi viện ngay, không cần đếm, nếu: vỡ ối hoặc rỉ nước âm đạo; ra máu âm đạo; đau bụng liên tục không dứt; bé cử động ít hơn thường ngày.
      </div>

      {/* BANNER ĐỎ ƯU TIÊN CAO HƠN KHI TUỔI THAI < 37 TUẦN VÀ CÓ >= 2 CƠN CO TRONG 60 PHÚT */}
      {isPretermAlert && (
        <div
          role="alert"
          className="rounded-3xl bg-[#B23B3B]/14 dark:bg-[#B23B3B]/28 border-2 border-[#B23B3B] p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#B23B3B] dark:text-[#FFD6D6] shrink-0 mt-0.5" />
            <p className="text-sm font-bold text-[#4A3540] dark:text-[#FDF2F5] leading-relaxed">
              Mẹ đang ở tuần {dating.weeks}: hãy đến bệnh viện ngay. Cơn co đều đặn trước 37 tuần có thể là dấu hiệu sinh non. Mẹ không cần chờ đủ quy tắc 5-1-1.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {profile.doctorPhone ? (
              <a
                href={`tel:${profile.doctorPhone}`}
                className="min-h-[44px] rounded-full bg-[#B23B3B] text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Gọi bác sĩ</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setIsSosOpen(true)}
                className="min-h-[44px] rounded-full bg-[#B23B3B] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Gọi bác sĩ</span>
              </button>
            )}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] rounded-full liquid-glass-btn text-[#B23B3B] dark:text-[#FFD6D6] text-xs font-bold flex items-center justify-center gap-2"
            >
              <MapPin className="w-4 h-4" />
              <span>Chỉ đường</span>
            </a>
          </div>
        </div>
      )}

      {/* BANNER KHI ĐẠT QUY TẮC 5-1-1 TRONG 60 PHÚT GẦN NHẤT */}
      {isRule511Met && (
        <div
          role="alert"
          className="rounded-3xl bg-[#F5C87A]/25 border-2 border-[#E8899E] p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-[#C95B75] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#4A3540] dark:text-[#FDF2F5]">
              Cơn co đã đều theo quy tắc 5-1-1. Mẹ mang túi đồ đi sinh và vào viện nhé.
            </p>
            <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">
              Đang chờ bác sĩ duyệt
            </p>
          </div>
        </div>
      )}

      {/* NÚT BẤM ĐẾM CƠN CO */}
      <div className="rounded-3xl liquid-glass-subcard p-5 text-center space-y-4">
        <button
          type="button"
          onClick={handleToggleContraction}
          className={`w-full min-h-[68px] rounded-3xl font-bold text-sm sm:text-base text-white flex items-center justify-center gap-3 transition-all cursor-pointer ${
            activeStartMs
              ? 'bg-[#E88B8B] hover:bg-[#d87676] shadow-lg'
              : 'liquid-glass-btn-primary'
          }`}
        >
          {activeStartMs ? (
            <>
              <Square className="w-5 h-5 fill-white" />
              <span>Đang trong cơn co ({activeSeconds} giây) — Chạm khi hết cơn</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5 fill-white" />
              <span>Bắt đầu cơn co mới</span>
            </>
          )}
        </button>

        {contractions.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearContractions}
              className="min-h-[44px] px-3.5 rounded-full liquid-glass-btn text-xs font-semibold text-[#7A6170] dark:text-[#C5AAB8] flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa danh sách</span>
            </button>
          </div>
        )}
      </div>

      {/* KHỐI "60 PHÚT GẦN NHẤT" & BẢNG 3 CƠN GẦN NHẤT */}
      <div className="rounded-3xl liquid-glass-subcard p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#4A3540] dark:text-[#FDF2F5]">
            60 phút gần nhất
          </h3>
          <span className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">
            Đang chờ bác sĩ duyệt
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl liquid-glass-card p-3">
            <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">Số cơn</p>
            <p className="text-base font-bold text-[#4A3540] dark:text-[#FDF2F5] tabular-nums mt-0.5">
              {recent60m.length}
            </p>
          </div>
          <div className="rounded-2xl liquid-glass-card p-3">
            <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">Cách nhau TB</p>
            <p className="text-xs sm:text-sm font-bold text-[#D96B84] dark:text-[#FFB8C9] tabular-nums mt-1">
              {formatIntervalText(avgIntervalSec)}
            </p>
          </div>
          <div className="rounded-2xl liquid-glass-card p-3">
            <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">Dài trung bình</p>
            <p className="text-xs sm:text-sm font-bold text-[#4A3540] dark:text-[#FDF2F5] tabular-nums mt-1">
              {recent60m.length > 0 ? `${avgDurationSec} giây` : '--'}
            </p>
          </div>
        </div>

        {/* Bảng 3 cơn gần nhất: Bắt đầu | Kéo dài | Cách cơn trước */}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-3 text-xs font-bold text-[#7A6170] dark:text-[#C5AAB8] px-3">
            <span>Bắt đầu</span>
            <span>Kéo dài</span>
            <span>Cách cơn trước</span>
          </div>
          {contractions.length === 0 ? (
            <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8] px-3 py-2">
              Chưa có cơn co nào được ghi lại.
            </p>
          ) : (
            contractions.slice(0, 3).map((c) => {
              const d = new Date(c.startTimeMs);
              const tStr = `${String(d.getHours()).padStart(2, '0')}:${String(
                d.getMinutes()
              ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
              return (
                <div
                  key={c.id}
                  className="grid grid-cols-3 items-center rounded-2xl liquid-glass-card px-3 py-2.5 text-xs tabular-nums"
                >
                  <span className="font-semibold text-[#4A3540] dark:text-[#FDF2F5]">{tStr}</span>
                  <span className="font-bold text-[#D96B84] dark:text-[#FFB8C9]">
                    {c.durationSec} giây
                  </span>
                  <span className="text-[#7A6170] dark:text-[#C5AAB8]">
                    {c.intervalSec ? formatIntervalText(c.intervalSec) : 'Cơn đầu tiên'}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
