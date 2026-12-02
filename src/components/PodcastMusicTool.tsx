import React, { useMemo, useState } from 'react';
import { Headphones, Music, Pause, Play, Radio } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PODCAST_AND_MUSIC_TRACKS,
  AudioLibraryTrack,
} from '../data/pregnancyData';
import { usePregnancyStore } from '../store/usePregnancyStore';

type FilterCategory = 'all' | 'podcast' | 'music';

const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

export const PodcastMusicTool: React.FC = () => {
  const activeAudio = usePregnancyStore((s) => s.activeAudio);
  const playAudioTrack = usePregnancyStore((s) => s.playAudioTrack);
  const togglePlayPauseAudio = usePregnancyStore((s) => s.togglePlayPauseAudio);

  const [filter, setFilter] = useState<FilterCategory>('all');

  const filteredTracks = useMemo(() => {
    if (filter === 'all') return PODCAST_AND_MUSIC_TRACKS;
    return PODCAST_AND_MUSIC_TRACKS.filter((t) => t.category === filter);
  }, [filter]);

  const handleToggleTrack = (track: AudioLibraryTrack) => {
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

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-[#4A3540] dark:text-[#FDF2F5]">
            Podcast & Nhạc thư giãn
          </h2>
          <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8]">
            Âm thanh êm dịu phát trực tiếp ngoại tuyến giúp mẹ thư giãn và kết nối cùng bé.
          </p>
        </div>
      </div>

      {/* Bộ lọc Podcast / Nhạc với sliding pill */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl liquid-glass-nav">
        {(
          [
            { id: 'all', label: 'Tất cả', icon: Headphones },
            { id: 'podcast', label: 'Podcast', icon: Radio },
            { id: 'music', label: 'Nhạc thư giãn', icon: Music },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`relative flex-1 min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'text-[#C95B75] dark:text-[#FFB8C9]'
                  : 'text-[#7A6170] dark:text-[#C5AAB8] hover:text-[#4A3540] dark:hover:text-[#FDF2F5]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="podcast-music-filter-pill"
                  transition={IOS_SPRING}
                  className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                />
              )}
              <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Danh sách Podcast & Nhạc */}
      <motion.div layout className="space-y-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {filteredTracks.map((track, idx) => {
            const isCurrent = activeAudio?.id === track.id;
            const isPlaying = isCurrent && activeAudio?.isPlaying;
            return (
              <motion.div
                key={track.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ ...IOS_SPRING, delay: idx * 0.025 }}
                className={`rounded-2xl liquid-glass-subcard p-4 flex items-center justify-between gap-3 transition-shadow ${
                  isCurrent ? 'ring-2 ring-[#F8A4B8]' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <motion.div
                    animate={isPlaying ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                    transition={
                      isPlaying
                        ? { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }
                        : { duration: 0.2 }
                    }
                    className="w-11 h-11 rounded-2xl bg-[#FCEEF2] dark:bg-[#35232D] flex items-center justify-center text-xl shrink-0"
                  >
                    {track.emoji}
                  </motion.div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-[#FCEEF2] dark:bg-[#35232D] text-[#D96B84] dark:text-[#FFB8C9] text-[10px] font-bold">
                        {track.category === 'podcast' ? 'Podcast' : 'Nhạc thư giãn'}
                      </span>
                      <span className="text-[11px] text-[#7A6170] dark:text-[#C5AAB8]">
                        {track.durationLabel}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#4A3540] dark:text-[#FDF2F5] leading-snug">
                      {track.title}
                    </h3>
                    <p className="text-xs text-[#7A6170] dark:text-[#C5AAB8] leading-relaxed">
                      {track.subtitle}
                    </p>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() => handleToggleTrack(track)}
                  aria-label={isPlaying ? `Tạm dừng ${track.title}` : `Phát ${track.title}`}
                  className={`min-h-[44px] min-w-[44px] px-3.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                    isPlaying
                      ? 'liquid-glass-btn-primary text-white shadow-sm'
                      : 'liquid-glass-btn text-[#D96B84] dark:text-[#FFB8C9]'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span className="hidden sm:inline">Tạm dừng</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 ml-0.5" />
                      <span className="hidden sm:inline">Nghe</span>
                    </>
                  )}
                </motion.button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
