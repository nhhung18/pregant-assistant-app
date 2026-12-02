import React, { useState } from 'react';
import {
  X,
  PhoneCall,
  MapPin,
  AlertTriangle,
  Share2,
  Building2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import {
  IMMEDIATE_HOSPITAL_SIGNS,
  CALL_DOCTOR_TODAY_SIGNS,
} from '../data/dangerSigns';

export const SosModal: React.FC = () => {
  const isSosOpen = usePregnancyStore((s) => s.isSosOpen);
  const setIsSosOpen = usePregnancyStore((s) => s.setIsSosOpen);
  const profile = usePregnancyStore((s) => s.profile);

  const [locationMsg, setLocationMsg] = useState<string | null>(null);

  if (!isSosOpen) return null;

  const hospitalQuery = encodeURIComponent(
    profile.hospitalName.trim() || 'Bệnh viện Phụ sản gần nhất'
  );

  const handleShareLocation = () => {
    const shareWithCoords = (lat?: number, lng?: number) => {
      const mapsLink =
        typeof lat === 'number' && typeof lng === 'number'
          ? `https://www.google.com/maps?q=${lat},${lng}`
          : `https://www.google.com/maps/search/?api=1&query=${hospitalQuery}`;
      const text = `Mẹ ${profile.momName || 'bầu'} đang cần hỗ trợ khẩn cấp. Vị trí hiện tại: ${mapsLink}`;

      if (navigator.share) {
        navigator
          .share({
            title: 'Cần hỗ trợ khẩn cấp — MD Care',
            text,
            url: mapsLink,
          })
          .catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        setLocationMsg('Đã sao chép liên kết vị trí Google Maps để gửi cho người thân.');
        setTimeout(() => setLocationMsg(null), 4000);
      }
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => shareWithCoords(pos.coords.latitude, pos.coords.longitude),
        () => shareWithCoords(),
        { timeout: 5000 }
      );
    } else {
      shareWithCoords();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto liquid-glass-backdrop flex items-start sm:items-center justify-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="w-full max-w-lg min-h-screen sm:min-h-0 sm:rounded-3xl overflow-hidden liquid-glass-modal flex flex-col"
        >
          {/* HEADER NỀN ĐỎ #B23B3B */}
          <div className="bg-[#B23B3B] text-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-white shrink-0" />
                <h2 className="text-lg sm:text-xl font-bold">Mẹ cần giúp ngay?</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSosOpen(false)}
                aria-label="Đóng màn hình khẩn cấp"
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={profile.doctorPhone ? `tel:${profile.doctorPhone}` : 'tel:115'}
                className="min-h-[48px] px-4 rounded-2xl bg-white text-[#B23B3B] font-bold text-sm flex items-center justify-center gap-2 shadow-md"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Gọi bác sĩ {profile.doctorName ? profile.doctorName : ''}
                </span>
              </a>

              <a
                href="tel:115"
                className="min-h-[48px] px-4 rounded-2xl border-2 border-white text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span>Gọi cấp cứu 115</span>
              </a>
            </div>
          </div>

          {/* BODY */}
          <div className="p-5 sm:p-6 space-y-4 flex-1">
            {/* Thẻ bệnh viện đã lưu trong hồ sơ + nút Chỉ đường */}
            <div className="rounded-2xl liquid-glass-subcard p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl liquid-glass-card flex items-center justify-center text-[#D96B84] shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">
                    Nơi khám / Bệnh viện đã lưu
                  </p>
                  <p className="text-sm font-bold text-[#4A3540] dark:text-[#FDF2F5] truncate">
                    {profile.hospitalName || 'Chưa lưu tên bệnh viện trong hồ sơ'}
                  </p>
                </div>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${hospitalQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-full liquid-glass-btn-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <MapPin className="w-4 h-4" />
                <span>Chỉ đường</span>
              </a>
            </div>

            {/* Thẻ viền đỏ: Đi viện ngay nếu mẹ có */}
            <div className="rounded-3xl bg-[#B23B3B]/8 dark:bg-[#B23B3B]/20 border-2 border-[#B23B3B] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#B23B3B] dark:text-[#FFD6D6]">
                  Đi viện ngay nếu mẹ có
                </h3>
                <span className="text-[10px] font-medium text-[#7A6170] dark:text-[#C5AAB8]">
                  Đang chờ bác sĩ duyệt
                </span>
              </div>
              <ul className="space-y-1.5 text-xs font-semibold text-[#4A3540] dark:text-[#FDF2F5] list-disc list-inside">
                {IMMEDIATE_HOSPITAL_SIGNS.map((sign) => (
                  <li key={sign}>{sign}</li>
                ))}
              </ul>
            </div>

            {/* Thẻ viền vàng: Gọi bác sĩ trong ngày nếu */}
            <div className="rounded-3xl bg-[#F5C87A]/18 border-2 border-[#E5A93C] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#9A6700] dark:text-[#F5C87A]">
                  Gọi bác sĩ trong ngày nếu
                </h3>
                <span className="text-[10px] font-medium text-[#7A6170] dark:text-[#C5AAB8]">
                  Đang chờ bác sĩ duyệt
                </span>
              </div>
              <ul className="space-y-1.5 text-xs font-semibold text-[#4A3540] dark:text-[#FDF2F5] list-disc list-inside">
                {CALL_DOCTOR_TODAY_SIGNS.map((sign) => (
                  <li key={sign}>{sign}</li>
                ))}
              </ul>
            </div>

            {/* Nút Gửi vị trí cho người thân */}
            <button
              type="button"
              onClick={handleShareLocation}
              className="w-full min-h-[48px] rounded-full liquid-glass-btn text-xs font-bold text-[#4A3540] dark:text-[#FDF2F5] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#E8899E]" />
              <span>Gửi vị trí cho người thân</span>
            </button>

            {locationMsg && (
              <p className="text-xs text-center font-semibold text-[#4A8F6B] dark:text-[#7DC9A0]">
                {locationMsg}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
