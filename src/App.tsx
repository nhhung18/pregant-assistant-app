/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { TAB_PATHS, getTabFromPathname } from './routes';
import {
  Home,
  Activity,
  Compass,
  Wrench,
  BookHeart,
  User,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { usePregnancyStore, AppTab } from './store/usePregnancyStore';
import { usePregnancyDating } from './hooks/usePregnancyDating';
import { HomeTab } from './components/HomeTab';
import { AppointmentTab } from './components/AppointmentTab';
import { DiscoverTab } from './components/DiscoverTab';
import { ToolsTab } from './components/ToolsTab';
import { JournalTab } from './components/JournalTab';
import { ProfileTab } from './components/ProfileTab';
import { NotificationsTab } from './components/NotificationsTab';
import { ArticlePage } from './components/ArticlePage';
import { OnboardingModal } from './components/OnboardingModal';
import { FeatureModals } from './components/FeatureModals';
import { MiniAudioPlayer } from './components/MiniAudioPlayer';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SosModal } from './components/SosModal';
import { getTodayISO, diffDaysFromToday } from './utils/formatDate';

const LOGO_URL = '/assets/aistudio/An_T_m_Logo_3cc1b460.png';

/**
 * Bottom Navigation Tabs (Left to Right):
 * 1. Trang chủ
 * 2. Khám thai (Pulse/heartbeat icon per Phase 2.C)
 * 3. Khám phá
 * 4. Công cụ
 * 5. Nhật ký
 */
const BOTTOM_NAV_TABS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'appointments', label: 'Khám thai', icon: Activity },
  { id: 'discover', label: 'Khám phá', icon: Compass },
  { id: 'tools', label: 'Công cụ', icon: Wrench },
  { id: 'journal', label: 'Nhật ký', icon: BookHeart },
];

const IOS_SPRING_PILL = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

const BOTTOM_NAV_SCROLL_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.8,
};

const IOS_TAB_VARIANTS = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
    transition: {
      duration: 0.22,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.14,
      ease: [0.4, 0, 1, 1] as const,
    },
  },
};

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = getTabFromPathname(location.pathname);

  const {
    isFullScreenDetailOpen,
    setIsSosOpen,
    darkMode,
    profile,
    stopAudioTrack,
    isDemoMode,
    appointments,
    vitamins,
    kickSessions,
    waterCupsToday,
    checkupResults,
  } = usePregnancyStore();

  const dating = usePregnancyDating();
  const todayISO = getTodayISO();

  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);

  const lastScrollYRef = useRef(0);

  // Compute active notification IDs for the unread badge count on the Bell button
  const activeNotificationIds = useMemo(() => {
    const ids: string[] = [];

    appointments.forEach((appt) => {
      const days = diffDaysFromToday(appt.dateISO);
      if (days >= 0 && days <= 7) {
        ids.push(`notif-appt-${appt.id}`);
      }
    });

    vitamins.forEach((med) => {
      if (!med.takenDates.includes(todayISO)) {
        ids.push(`notif-med-${med.id}-${todayISO}`);
      }
    });

    if (dating.weeks >= 28) {
      const hasKickToday = kickSessions.some((k) => k.dateISO === todayISO);
      if (!hasKickToday) {
        ids.push(`notif-kick-${todayISO}`);
      }
    }

    const cupsToday = waterCupsToday.dateISO === todayISO ? waterCupsToday.cups : 0;
    if (cupsToday < 8) {
      ids.push(`notif-water-${todayISO}`);
    }

    if (checkupResults.length === 0) {
      ids.push('notif-first-checkup');
    }

    ids.push(`notif-week-milestone-${dating.weeks}`);
    return ids;
  }, [appointments, vitamins, kickSessions, waterCupsToday, checkupResults.length, dating.weeks, todayISO]);

  const unreadCount = activeNotificationIds.filter(
    (id) => !readNotificationIds.includes(id)
  ).length;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollYRef.current;

      if (currentY <= 36) {
        setIsBottomNavVisible(true);
      } else if (delta > 7) {
        setIsBottomNavVisible(false);
      } else if (delta < -7) {
        setIsBottomNavVisible(true);
      }

      lastScrollYRef.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isNotificationsFullScreen = activeTab === 'notifications';
  const isArticleFullScreen = location.pathname.startsWith('/articles');
  const effectiveBottomNavVisible =
    isBottomNavVisible &&
    !isFullScreenDetailOpen &&
    !isNotificationsFullScreen &&
    !isArticleFullScreen;

  const handleTabChange = (nextTab: AppTab) => {
    setIsRightSidebarOpen(false);
    setIsBottomNavVisible(true);
    const targetPath = TAB_PATHS[nextTab];
    if (location.pathname === targetPath) return;
    if (activeTab !== 'notifications') {
      setPreviousTab(activeTab);
    }
    navigate(targetPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleNotificationsPage = () => {
    setIsRightSidebarOpen(false);
    setIsBottomNavVisible(true);
    if (activeTab === 'notifications') {
      navigate(TAB_PATHS[previousTab || 'home']);
    } else {
      setPreviousTab(activeTab);
      navigate(TAB_PATHS.notifications);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkOneRead = (id: string) => {
    setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleMarkAllRead = (allIds: string[]) => {
    setReadNotificationIds((prev) => Array.from(new Set([...prev, ...allIds])));
  };

  const handleConfirmLogout = () => {
    stopAudioTrack();
    setIsLogoutModalOpen(false);
    setIsRightSidebarOpen(false);
    navigate(TAB_PATHS.settings);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col liquid-glass-canvas text-[#4A3540] transition-colors">
        <OfflineIndicator />

        {/* TOP LIQUID GLASS HEADER */}
        <header className={`sticky top-0 z-30 liquid-glass-bar border-b transition-all duration-300 ${isNotificationsFullScreen || isArticleFullScreen ? 'hidden' : ''}`}>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
            {/* Left: Brand Logo + Fixed Demo Mode Badge if active */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleTabChange('home')}
                className="flex items-center gap-2.5 text-left cursor-pointer group min-h-[44px]"
              >
                <img
                  src={LOGO_URL}
                  alt="Logo MD Care"
                  className="w-10 h-10 rounded-2xl object-cover shadow-sm border border-white/80 shrink-0 group-hover:scale-105 transition-transform"
                />
                <div className="leading-tight">
                  <span className="block text-base font-bold tracking-tight text-[#4A3540] whitespace-nowrap">
                    MD Care
                  </span>
                  <span className="block text-[10px] font-medium text-[#7A6170] whitespace-nowrap">
                    Trợ lý thai kỳ
                  </span>
                </div>
              </button>

              {isDemoMode && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 border border-amber-400 text-amber-900 text-[11px] font-extrabold whitespace-nowrap">
                  Dữ liệu mẫu
                </span>
              )}
            </div>

            {/* Top-Right: Notification Page Button + Sidebar Toggle Button */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleNotificationsPage}
                aria-label="Trang thông báo"
                title="Trang thông báo"
                className={`relative min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                  activeTab === 'notifications'
                    ? 'liquid-glass-btn-primary text-white'
                    : 'liquid-glass-btn text-[#D96B84]'
                }`}
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span
                    className={`absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center shadow-sm ${
                      activeTab === 'notifications'
                        ? 'bg-white text-[#D96B84]'
                        : 'bg-[#E8899E] text-white'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsRightSidebarOpen((prev) => !prev)}
                aria-label="Mở thanh điều hướng bên phải"
                title="Mở menu hệ thống"
                className="min-h-[44px] min-w-[44px] rounded-full liquid-glass-btn text-[#D96B84] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* RIGHT SIDEBAR DRAWER */}
        <AnimatePresence>
          {isRightSidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsRightSidebarOpen(false)}
                className="fixed inset-0 z-50 liquid-glass-backdrop"
              />
              <motion.aside
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8 }}
                aria-label="Thanh điều hướng hệ thống bên phải"
                className="fixed top-0 right-0 bottom-0 z-50 w-76 max-w-[85vw] liquid-glass-modal border-l p-5 flex flex-col justify-between"
              >
                <div className="space-y-6 w-full">
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={LOGO_URL}
                        alt="Logo MD Care"
                        className="w-11 h-11 rounded-2xl object-cover shadow-sm border border-white/80 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="block text-sm font-bold tracking-tight text-[#4A3540] truncate">
                          Mẹ {profile.momName || 'bầu'}
                        </span>
                        <span className="block text-[11px] text-[#D96B84] font-semibold">
                          {dating.weeks} tuần {dating.days} ngày
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsRightSidebarOpen(false)}
                      aria-label="Đóng thanh bên"
                      className="min-h-[44px] min-w-[44px] rounded-full liquid-glass-btn text-[#7A6170] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick SOS Emergency Button in Sidebar (Phase 3.2) */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRightSidebarOpen(false);
                      setIsSosOpen(true);
                    }}
                    className="w-full min-h-[50px] px-4 rounded-2xl bg-[#FDF2F2] border border-[#E6B0B0] text-[#8A2525] flex items-center gap-3 text-left cursor-pointer"
                  >
                    <AlertTriangle className="w-5 h-5 text-[#B23B3B] shrink-0" />
                    <div>
                      <span className="block text-xs font-extrabold">Dấu hiệu cần đi viện ngay</span>
                      <span className="block text-[10px] text-[#9E4242]">
                        Gọi bác sĩ, gọi 115 & chỉ đường
                      </span>
                    </div>
                  </button>

                  <nav className="space-y-2 w-full" aria-label="Menu hệ thống">
                    {/* 1. Tài khoản */}
                    <button
                      type="button"
                      onClick={() => handleTabChange('profile')}
                      className={`relative w-full min-h-[50px] px-4 gap-3.5 justify-start rounded-2xl flex items-center transition-colors duration-200 active:scale-[0.98] cursor-pointer ${
                        activeTab === 'profile'
                          ? 'text-[#C95B75] font-bold'
                          : 'text-[#4A3540] hover:bg-white/55'
                      }`}
                    >
                      {activeTab === 'profile' && (
                        <motion.span
                          layoutId="right-sidebar-system-pill"
                          transition={IOS_SPRING_PILL}
                          className="absolute inset-0 rounded-2xl liquid-glass-active-pill"
                        />
                      )}
                      <span className="relative z-10 w-9 h-9 rounded-xl liquid-glass-subcard flex items-center justify-center text-[#E8899E] shrink-0">
                        <User className="w-4 h-4" />
                      </span>
                      <div className="relative z-10 text-left">
                        <span className="block text-sm">Tài khoản</span>
                        <span className="block text-[10px] text-[#7A6170] font-normal">
                          Hồ sơ thai kỳ & thông tin mẹ bầu
                        </span>
                      </div>
                    </button>

                    {/* 2. Chia sẻ và quyền riêng tư */}
                    <button
                      type="button"
                      onClick={() => handleTabChange('settings')}
                      className={`relative w-full min-h-[50px] px-4 gap-3.5 justify-start rounded-2xl flex items-center transition-colors duration-200 active:scale-[0.98] cursor-pointer ${
                        activeTab === 'settings'
                          ? 'text-[#C95B75] font-bold'
                          : 'text-[#4A3540] hover:bg-white/55'
                      }`}
                    >
                      {activeTab === 'settings' && (
                        <motion.span
                          layoutId="right-sidebar-system-pill"
                          transition={IOS_SPRING_PILL}
                          className="absolute inset-0 rounded-2xl liquid-glass-active-pill"
                        />
                      )}
                      <span className="relative z-10 w-9 h-9 rounded-xl liquid-glass-subcard flex items-center justify-center text-[#E8899E] shrink-0">
                        <Settings className="w-4 h-4" />
                      </span>
                      <div className="relative z-10 text-left">
                        <span className="block text-sm">Chia sẻ và quyền riêng tư</span>
                        <span className="block text-[10px] text-[#7A6170] font-normal">
                          Xuất PDF, sao lưu & xóa dữ liệu
                        </span>
                      </div>
                    </button>

                    {/* 3. Quản lý dữ liệu / Đăng xuất */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsRightSidebarOpen(false);
                        setIsLogoutModalOpen(true);
                      }}
                      className="relative w-full min-h-[50px] px-4 gap-3.5 justify-start rounded-2xl flex items-center text-[#B23B3B] hover:bg-[#B23B3B]/10 transition-colors duration-200 active:scale-[0.98] cursor-pointer"
                    >
                      <span className="relative z-10 w-9 h-9 rounded-xl liquid-glass-subcard flex items-center justify-center text-[#B23B3B] shrink-0">
                        <LogOut className="w-4 h-4" />
                      </span>
                      <div className="relative z-10 text-left">
                        <span className="block text-sm font-semibold">Đổi hoặc xóa hồ sơ</span>
                        <span className="block text-[10px] text-[#7A6170] font-normal">
                          Mở trang quyền riêng tư & sao lưu
                        </span>
                      </div>
                    </button>
                  </nav>
                </div>

                <div className="pt-4 border-t border-white/55 text-center">
                  <p className="text-[11px] font-medium text-[#7A6170]">
                    MD Care · Phiên bản 2.0
                  </p>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* LOGOUT / SWITCH PROFILE MODAL */}
        <AnimatePresence>
          {isLogoutModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsLogoutModalOpen(false)}
                className="fixed inset-0 liquid-glass-backdrop"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                className="relative z-10 w-full max-w-sm rounded-3xl liquid-glass-modal p-6 text-center space-y-4"
              >
                <div className="w-12 h-12 rounded-2xl liquid-glass-subcard text-[#D96B84] flex items-center justify-center mx-auto">
                  <LogOut className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#4A3540]">
                    Quản lý dữ liệu hồ sơ của mẹ
                  </h3>
                  <p className="text-xs text-[#7A6170]">
                    Toàn bộ dữ liệu nằm trên điện thoại của mẹ. Mẹ có thể tải bản sao lưu hoặc xóa sạch dữ liệu trong mục Chia sẻ và quyền riêng tư.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsLogoutModalOpen(false)}
                    className="flex-1 min-h-[44px] rounded-2xl liquid-glass-btn text-xs font-semibold text-[#4A3540] cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLogout}
                    className="flex-1 min-h-[44px] rounded-2xl liquid-glass-btn-primary text-xs font-bold cursor-pointer"
                  >
                    Mở quyền riêng tư
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MAIN CONTENT CONTAINER (No footer per User Request 1) */}
        <div className="flex-1 flex flex-col">
          <main className={`flex-1 w-full mx-auto overflow-x-clip ${isNotificationsFullScreen || isArticleFullScreen ? 'max-w-none px-0 pt-0 pb-0' : 'max-w-3xl px-4 sm:px-6 pt-5 pb-0'}`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname.startsWith('/tools') ? 'tools-route' : location.pathname}
                variants={IOS_TAB_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <Routes location={location}>
                  <Route path="/" element={<Navigate to="/home" replace />} />
                  <Route path="/home" element={<HomeTab onOpenSos={() => setIsSosOpen(true)} />} />
                  <Route path="/appointments" element={<AppointmentTab />} />
                  <Route
                    path="/discover"
                    element={<DiscoverTab isBottomNavVisible={effectiveBottomNavVisible} />}
                  />
                  <Route path="/tools" element={<ToolsTab />} />
                  <Route path="/tools/:toolId" element={<ToolsTab />} />
                  <Route path="/journal" element={<JournalTab />} />
                  <Route path="/profile" element={<ProfileTab mode="profile" />} />
                  <Route path="/settings" element={<ProfileTab mode="settings" />} />
                  <Route
                    path="/notifications"
                    element={
                      <NotificationsTab
                        readIds={readNotificationIds}
                        onMarkRead={handleMarkOneRead}
                        onMarkAllRead={handleMarkAllRead}
                        onBack={() => handleTabChange(previousTab || 'home')}
                      />
                    }
                  />
                  <Route path="/articles/:articleId" element={<ArticlePage />} />
                  <Route path="*" element={<Navigate to="/home" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* MINI AUDIO PLAYER */}
        <MiniAudioPlayer isBottomNavVisible={effectiveBottomNavVisible} />

        {/* FLOATING LIQUID GLASS BOTTOM NAVIGATION BAR */}
        <motion.nav
          aria-label="Thanh điều hướng chính"
          initial={false}
          animate={{
            y: effectiveBottomNavVisible ? 0 : 110,
            opacity: effectiveBottomNavVisible ? 1 : 0,
            scale: effectiveBottomNavVisible ? 1 : 0.94,
          }}
          transition={BOTTOM_NAV_SCROLL_SPRING}
          className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-lg rounded-full liquid-glass-nav p-1.5 ${
            effectiveBottomNavVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="grid grid-cols-5 items-center gap-1">
            {BOTTOM_NAV_TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id)}
                  className={`relative min-h-[50px] px-1.5 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8899E] cursor-pointer ${
                    active
                      ? 'text-[#C95B75] font-bold'
                      : 'text-[#6E5563] hover:text-[#4A3540] hover:bg-white/65'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="bottom-liquid-glass-pill"
                      transition={IOS_SPRING_PILL}
                      className="absolute inset-0 rounded-full liquid-glass-active-pill"
                    />
                  )}
                  <motion.span
                    animate={{ scale: active ? 1.1 : 1, y: active ? -1 : 0 }}
                    transition={IOS_SPRING_PILL}
                    className="relative z-10 flex items-center justify-center"
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                  </motion.span>
                  <span className="relative z-10 text-[10px] leading-tight tracking-tight whitespace-nowrap">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.nav>

        {/* FEATURE MODALS, SOS MODAL & ONBOARDING WIZARD */}
        <FeatureModals />
        <SosModal />
        <OnboardingModal />
      </div>
    </MotionConfig>
  );
}
