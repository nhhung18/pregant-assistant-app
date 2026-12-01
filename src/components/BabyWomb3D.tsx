import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, RotateCcw, ScanFace } from 'lucide-react';
import { createFetusScene, FetusSceneController } from '../three/fetusScene';

interface BabyWomb3DProps {
  week: number;
  /** Emoji dự phòng khi thiết bị không hỗ trợ WebGL */
  fallbackEmoji?: string;
  className?: string;
  children?: React.ReactNode;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Mô hình 3D em bé trong bụng mẹ (kéo để xoay, chụm/cuộn để phóng to).
 * Tự tạm dừng render khi cuộn ra khỏi màn hình hoặc chuyển tab để tiết kiệm pin.
 */
export default function BabyWomb3D({ week, fallbackEmoji = '👶', className = '', children }: BabyWomb3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef<FetusSceneController | null>(null);
  const weekRef = useRef(week);
  const [failed, setFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(() => !prefersReducedMotion());
  const [interacted, setInteracted] = useState(false);
  const [loading, setLoading] = useState(false);

  weekRef.current = week;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    let ctrl: FetusSceneController;
    try {
      ctrl = createFetusScene(canvas, weekRef.current, {
        reducedMotion: prefersReducedMotion(),
        autoRotate: !prefersReducedMotion(),
        onLoadingChange: setLoading,
      });
    } catch (err) {
      console.warn('[BabyWomb3D] WebGL không khả dụng:', err);
      setFailed(true);
      return;
    }
    ctrlRef.current = ctrl;

    let onScreen = true;
    const sync = () => ctrl.setPaused(!onScreen || document.hidden);
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.05 },
    );
    io.observe(wrap);
    document.addEventListener('visibilitychange', sync);

    const onLost = (e: Event) => {
      e.preventDefault();
      ctrl.setPaused(true);
      setFailed(true);
    };
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('webglcontextlost', onLost);
      ctrl.dispose();
      ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    ctrlRef.current?.setWeek(week);
  }, [week]);

  useEffect(() => {
    ctrlRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden rounded-2xl select-none ${className}`}
      style={{
        background:
          'radial-gradient(120% 90% at 50% 45%, #b0583f 0%, #7a3022 45%, #3a120c 100%)',
      }}
    >
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/90">
          <span className="text-6xl" aria-hidden>
            {fallbackEmoji}
          </span>
          <span className="text-xs font-semibold">Thiết bị chưa hỗ trợ hiển thị 3D</span>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing"
          role="img"
          aria-label={`Mô hình 3D minh họa em bé tuần ${week} trong bụng mẹ. Kéo để xoay.`}
          onPointerDown={() => setInteracted(true)}
        />
      )}

      {/* Nút điều khiển góc phải */}
      {!failed && (
        <div className="absolute top-2.5 right-2.5 flex gap-1.5 z-10">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? 'Dừng tự xoay' : 'Bật tự xoay'}
            className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          {week >= 9 && (
            <button
              type="button"
              onClick={() => {
                setAutoRotate(false);
                setInteracted(true);
                ctrlRef.current?.focusFace();
              }}
              aria-label="Xem cận khuôn mặt"
              className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ScanFace className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => ctrlRef.current?.resetView()}
            aria-label="Đặt lại góc nhìn"
            className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!failed && loading && (
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-12 z-10 whitespace-nowrap flex items-center gap-1.5 text-[11px] font-semibold text-white/90 bg-black/30 backdrop-blur-sm rounded-full px-3 py-1"
          role="status"
        >
          <Loader2 className="w-3 h-3 animate-spin" />
          Đang tạo mô hình chi tiết…
        </div>
      )}

      {!failed && !interacted && (
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-14 z-10 whitespace-nowrap text-[11px] font-semibold text-white/85 bg-black/25 backdrop-blur-sm rounded-full px-3 py-1">
          Kéo để xoay · Chụm để phóng to
        </div>
      )}

      {children}
    </div>
  );
}
