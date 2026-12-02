import React, { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => {
          if (isInstallable) {
            install();
          } else {
            setShowGuideModal(true);
          }
        }}
        className="min-h-[40px] px-3.5 py-1.5 rounded-full liquid-glass-subcard text-[#4A3540] dark:text-[#FDF2F5] hover:bg-[#F8A4B8] hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        title="Cài đặt ứng dụng MD Care vào màn hình chính"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Cài App</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl liquid-glass-modal p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#4A3540] dark:text-[#FDF2F5]">
                Cài MD Care lên màn hình chính 📱
              </h3>
              <button
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-white/60 dark:hover:bg-white/10"
                aria-label="Đóng"
              >
                <X className="w-4 h-4 text-[#8B7080]" />
              </button>
            </div>
            <p className="text-sm text-[#7A6170] dark:text-[#C5AAB8] leading-relaxed">
              {isIOS
                ? '1. Nhấn vào nút Chia sẻ (Share) ở thanh công cụ trình duyệt Safari.\n2. Cuộn xuống và chọn "Thêm vào MH chính" (Add to Home Screen).'
                : 'Ứng dụng MD Care hỗ trợ chạy Offline 100%. Mẹ có thể nhấn biểu tượng Cài đặt (Install) trên thanh địa chỉ trình duyệt hoặc chọn "Thêm vào màn hình chính" trong menu trình duyệt nhé!'}
            </p>
            <button
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full min-h-[44px] rounded-full bg-[#F8A4B8] hover:bg-[#E8899E] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Mẹ đã hiểu 💕
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#4A3540] px-4 py-1.5 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-[#F8A4B8]" />
      <span>Chế độ Offline — Dữ liệu của mẹ vẫn được lưu an toàn trên máy</span>
    </div>
  );
};
