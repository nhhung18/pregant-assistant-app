import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getToolPath, TAB_PATHS } from '../routes';
import {
  Bell,
  ArrowLeft,
  CheckCheck,
  Heart,
  Pill,
  Calendar,
  ChevronRight,
  GlassWater,
  Scale,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { formatDayMonth, getTodayISO, diffDaysFromToday } from '../utils/formatDate';
import { getMilestoneForWeek } from '../data/pregnancyData';

export interface AppNotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  category: 'checkup' | 'tracking';
  type: 'kick' | 'vitamin' | 'checkup' | 'water' | 'weight' | 'milestone';
  actionLabel: string;
  onPing: () => void;
}

interface NotificationsTabProps {
  readIds: string[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: (allIds: string[]) => void;
  onBack: () => void;
}

const IOS_FILTER_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

export const NotificationsTab: React.FC<NotificationsTabProps> = ({
  readIds,
  onMarkRead,
  onMarkAllRead,
  onBack,
}) => {
  const navigate = useNavigate();
  const {
    appointments,
    vitamins,
    kickSessions,
    waterCupsToday,
    checkupResults,
    openCheckupDirect,
  } = usePregnancyStore();

  const dating = usePregnancyDating();
  const todayISO = getTodayISO();
  const weekInfo = useMemo(() => getMilestoneForWeek(dating.weeks), [dating.weeks]);

  const [filter, setFilter] = useState<'all' | 'unread' | 'checkup' | 'tracking'>('all');

  const notifications = useMemo<AppNotificationItem[]>(() => {
    const list: AppNotificationItem[] = [];

    // 1. Appointments upcoming within 7 days
    appointments.forEach((appt) => {
      const days = diffDaysFromToday(appt.dateISO);
      if (days >= 0 && days <= 7) {
        list.push({
          id: `notif-appt-${appt.id}`,
          title: `Lịch hẹn: ${appt.title || 'Khám thai định kỳ'}`,
          desc:
            days === 0
              ? `Hôm nay lúc ${appt.timeStr}${appt.place ? ` · ${appt.place}` : ''}`
              : days === 1
              ? `Ngày mai (${formatDayMonth(appt.dateISO)}) lúc ${appt.timeStr}${
                  appt.place ? ` · ${appt.place}` : ''
                }`
              : `Ngày ${formatDayMonth(appt.dateISO)} (còn ${days} ngày) lúc ${appt.timeStr}${
                  appt.place ? ` · ${appt.place}` : ''
                }`,
          time: days === 0 ? 'Hôm nay' : `Còn ${days} ngày`,
          category: 'checkup',
          type: 'checkup',
          actionLabel: 'Xem lịch khám',
          onPing: () => {
            openCheckupDirect('overview');
            navigate(TAB_PATHS.appointments);
          },
        });
      }
    });

    // 2. Untaken prescription medicines today
    vitamins.forEach((med) => {
      if (!med.takenDates.includes(todayISO)) {
        list.push({
          id: `notif-med-${med.id}-${todayISO}`,
          title: `Nhắc thuốc theo đơn: ${med.name}`,
          desc: `Giờ uống ${med.timeStr}${med.dosageNote ? ` · ${med.dosageNote}` : ''}`,
          time: 'Hôm nay',
          category: 'tracking',
          type: 'vitamin',
          actionLabel: 'Mở đơn thuốc',
          onPing: () => navigate(getToolPath('vitamins')),
        });
      }
    });

    // 3. Kick counter reminder if >= 28 weeks and no session today
    if (dating.weeks >= 28) {
      const hasKickToday = kickSessions.some((k) => k.dateISO === todayISO);
      if (!hasKickToday) {
        list.push({
          id: `notif-kick-${todayISO}`,
          title: 'Theo dõi cử động thai hôm nay',
          desc: 'Mẹ hãy dành thời gian đếm 10 cử động của bé trong vòng 2 giờ nhé.',
          time: 'Hôm nay',
          category: 'tracking',
          type: 'kick',
          actionLabel: 'Đếm thai máy ngay',
          onPing: () => navigate(getToolPath('kick_counter')),
        });
      }
    }

    // 4. Daily water intake reminder if < 8 cups today
    const cupsToday = waterCupsToday.dateISO === todayISO ? waterCupsToday.cups : 0;
    if (cupsToday < 8) {
      list.push({
        id: `notif-water-${todayISO}`,
        title: `Uống đủ nước hôm nay (${cupsToday}/8 cốc)`,
        desc: 'Uống đủ nước giúp duy trì lượng nước ối ổn định và giảm mệt mỏi cho mẹ.',
        time: 'Hằng ngày',
        category: 'tracking',
        type: 'water',
        actionLabel: 'Ghi cốc nước',
        onPing: () => navigate(getToolPath('water')),
      });
    }

    // 5. Checkup result reminder if no checkup recorded yet
    if (checkupResults.length === 0) {
      list.push({
        id: 'notif-first-checkup',
        title: 'Ghi lại kết quả siêu âm của bé',
        desc: 'Mẹ có thể chụp phiếu siêu âm bằng AI hoặc nhập tay để xem biểu đồ tăng trưởng của bé.',
        time: `Tuần ${dating.weeks}`,
        category: 'checkup',
        type: 'checkup',
        actionLabel: 'Thêm lần khám',
        onPing: () => {
          openCheckupDirect('add');
          navigate(TAB_PATHS.appointments);
        },
      });
    }

    // 6. Weekly milestone & weight tracking reminder
    list.push({
      id: `notif-week-milestone-${dating.weeks}`,
      title: `Bước sang tuần ${dating.weeks}: Bé cỡ ${weekInfo.fruitName.toLowerCase()} ${weekInfo.fruitEmoji}`,
      desc: `${weekInfo.babyDevelopment} Mẹ nhớ kiểm tra mức tăng cân phù hợp ở tuần này nhé.`,
      time: `Tuần ${dating.weeks}`,
      category: 'tracking',
      type: 'weight',
      actionLabel: 'Kiểm tra tăng cân',
      onPing: () => navigate(getToolPath('weight')),
    });

    return list;
  }, [
    appointments,
    vitamins,
    kickSessions,
    waterCupsToday,
    checkupResults.length,
    dating.weeks,
    todayISO,
    weekInfo,
    openCheckupDirect,
    navigate,
  ]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'unread') return !readIds.includes(n.id);
      if (filter === 'checkup') return n.category === 'checkup';
      if (filter === 'tracking') return n.category === 'tracking';
      return true;
    });
  }, [notifications, filter, readIds]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  return (
    <div className="fixed inset-0 z-20 flex flex-col liquid-glass-canvas">
      {/* Full-screen Header */}
      <div className="liquid-glass-bar border-b shrink-0">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại"
              className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#D96B84] cursor-pointer active:scale-95 transition-transform"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-extrabold text-[#4A3540]">Thông báo</h1>
            {unreadCount > 0 && (
              <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-[#E8899E] text-white text-[11px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => onMarkAllRead(notifications.map((n) => n.id))}
              className="liquid-glass-btn min-h-[44px] px-3.5 py-2 rounded-2xl text-xs font-bold text-[#D96B84] flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Đánh dấu đã đọc tất cả</span>
              <span className="sm:hidden">Đọc hết</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 space-y-4">

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl liquid-glass-subcard overflow-x-auto">
        {[
          { id: 'all', label: `Tất cả (${notifications.length})` },
          { id: 'unread', label: `Chưa đọc (${unreadCount})` },
          { id: 'checkup', label: 'Lịch khám & Siêu âm' },
          { id: 'tracking', label: 'Thuốc & Theo dõi' },
        ].map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`relative shrink-0 min-h-[42px] px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active ? 'text-[#C95B75]' : 'text-[#7A6170]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="notifications-filter-pill"
                  transition={IOS_FILTER_SPRING}
                  className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Notification Cards List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="liquid-glass-card rounded-3xl p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FCEEF2] text-[#D96B84] flex items-center justify-center mx-auto">
              <Bell className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#4A3540]">
              Không có thông báo nào trong mục này
            </p>
            <p className="text-xs text-[#7A6170]">
              Mẹ đã hoàn thành rất tốt các mục theo dõi hôm nay.
            </p>
          </div>
        ) : (
          filteredNotifications.map((n) => {
            const unread = !readIds.includes(n.id);
            return (
              <div
                key={n.id}
                onClick={() => {
                  onMarkRead(n.id);
                  n.onPing();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onMarkRead(n.id);
                    n.onPing();
                  }
                }}
                className={`w-full text-left rounded-3xl p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 cursor-pointer hover:scale-[1.005] active:scale-[0.995] ${
                  unread ? 'liquid-glass-card ring-1 ring-[#E8899E]/45' : 'liquid-glass-subcard opacity-90'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-2xl bg-[#FCEEF2] text-[#D96B84] flex items-center justify-center shrink-0 mt-0.5">
                    {n.type === 'kick' && <Heart className="w-5 h-5 fill-[#E8899E]" />}
                    {n.type === 'vitamin' && <Pill className="w-5 h-5" />}
                    {n.type === 'checkup' && <Calendar className="w-5 h-5" />}
                    {n.type === 'water' && <GlassWater className="w-5 h-5" />}
                    {n.type === 'weight' && <Scale className="w-5 h-5" />}
                    {n.type === 'milestone' && <Sparkles className="w-5 h-5" />}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-[#D96B84] bg-[#FCEEF2] px-2.5 py-0.5 rounded-full">
                        {n.time}
                      </span>
                      {unread && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#C95B75]">
                          <span className="w-2 h-2 rounded-full bg-[#E8899E]" />
                          Chưa đọc
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-[#4A3540]">{n.title}</h3>
                    <p className="text-xs text-[#7A6170] leading-relaxed">{n.desc}</p>
                  </div>
                </div>

                <div className="flex items-center justify-end shrink-0">
                  <span className="min-h-[42px] px-4 py-2 rounded-2xl liquid-glass-btn text-xs font-bold text-[#D96B84] inline-flex items-center gap-1.5">
                    <span>{n.actionLabel}</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

        </div>{/* end max-w container */}
      </div>{/* end scrollable */}
    </div>
  );
};
