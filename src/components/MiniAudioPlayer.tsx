import React from 'react';
import { Pause, Play, X } from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';

interface MiniAudioPlayerProps {
  isBottomNavVisible: boolean;
}

const WAVE_BARS = [
  { delay: '0s', duration: '0.75s', heightClass: 'h-4' },
  { delay: '0.18s', duration: '0.92s', heightClass: 'h-5' },
  { delay: '0.08s', duration: '0.68s', heightClass: 'h-3.5' },
  { delay: '0.26s', duration: '0.85s', heightClass: 'h-5' },
  { delay: '0.14s', duration: '0.78s', heightClass: 'h-4' },
];

export const MiniAudioPlayer: React.FC<MiniAudioPlayerProps> = ({ isBottomNavVisible }) => {
  const activeAudio = usePregnancyStore((s) => s.activeAudio);
  const togglePlayPauseAudio = usePregnancyStore((s) => s.togglePlayPauseAudio);
  const stopAudioTrack = usePregnancyStore((s) => s.stopAudioTrack);

  if (!activeAudio) return null;

  return (
    <div
      style={{
        bottom: isBottomNavVisible ? '78px' : '12px',
      }}
      className="fixed left-1/2 -translate-x-1/2 z-45 w-[calc(100%-1.5rem)] max-w-lg rounded-full liquid-glass-nav px-4 py-2.5 flex items-center justify-between gap-3 transition-[bottom,transform,border-radius,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Equalizer / Waveform Visualizer Badge */}
        <div
          aria-hidden="true"
          className="w-10 h-10 rounded-full liquid-glass-subcard flex items-end justify-center gap-[3px] pb-2.5 shrink-0"
        >
          {WAVE_BARS.map((bar, idx) => (
            <span
              key={idx}
              style={{
                animationDelay: bar.delay,
                animationDuration: bar.duration,
              }}
              className={`w-[3px] rounded-full bg-gradient-to-t from-[#E8899E] to-[#F8A4B8] audio-wave-bar ${
                bar.heightClass
              } ${activeAudio.isPlaying ? '' : 'audio-wave-paused'}`}
            />
          ))}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold text-[#4A3540] dark:text-[#FDF2F5] truncate">
              {activeAudio.title}
            </p>
          </div>
          <p className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8] truncate flex items-center gap-1.5">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                activeAudio.isPlaying ? 'bg-[#7DC9A0] animate-pulse' : 'bg-[#8B7080]/50'
              }`}
            />
            <span>
              {activeAudio.isPlaying ? 'Đang phát sóng âm thư giãn...' : 'Đang tạm dừng'}
            </span>
          </p>
        </div>
      </div>

      {/* Inline secondary mini waveform on wider viewports + playback controls */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          aria-hidden="true"
          className="hidden sm:flex items-end gap-[2.5px] h-5 px-2 py-1 rounded-full liquid-glass-subcard"
        >
          {[0.1, 0.25, 0.05, 0.3, 0.15, 0.22, 0.08].map((d, i) => (
            <span
              key={i}
              style={{
                animationDelay: `${d}s`,
                animationDuration: `${0.65 + (i % 3) * 0.14}s`,
              }}
              className={`w-[2.5px] h-3 rounded-full bg-[#E8899E] audio-wave-bar ${
                activeAudio.isPlaying ? '' : 'audio-wave-paused'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={togglePlayPauseAudio}
          className="min-h-[40px] min-w-[40px] rounded-full liquid-glass-btn-primary text-white flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer"
          aria-label={activeAudio.isPlaying ? 'Tạm dừng' : 'Phát tiếp'}
        >
          {activeAudio.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={stopAudioTrack}
          className="min-h-[38px] min-w-[38px] rounded-full liquid-glass-btn text-[#7A6170] dark:text-[#C5AAB8] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Đóng trình phát nhạc"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
