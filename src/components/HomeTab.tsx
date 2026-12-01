import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  MessageCircle,
  BookOpen,
} from 'lucide-react';

const BabyWomb3D = lazy(() => import('./BabyWomb3D'));

const MODEL_MIN_WEEK = 5;
const MODEL_MAX_WEEK = 40;
const clampModelWeek = (w: number) => Math.min(MODEL_MAX_WEEK, Math.max(MODEL_MIN_WEEK, w));
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { formatFullDate } from '../utils/formatDate';
import {
  getMilestoneForWeek,
  DISCOVER_CONTENT,
  ArticleCategory,
  DiscoverItem,
} from '../data/pregnancyData';

interface HomeTabProps {
  onOpenSos: () => void;
}

const HOME_ARTICLE_CATEGORIES: {
  category: ArticleCategory;
  description: string;
}[] = [
  {
    category: 'Dinh dưỡng',
    description: 'Thực đơn cân bằng vi chất và kiểm soát đường huyết cho mẹ bầu',
  },
  {
    category: 'Vận động',
    description: 'Bài tập giãn cơ, đi bộ và sàn chậu giúp mẹ giảm đau lưng, dễ ngủ',
  },
  {
    category: 'Tâm lý',
    description: 'Chăm sóc cảm xúc, thư giãn tinh thần và thai giáo âm nhạc',
  },
  {
    category: 'Chuẩn bị sinh',
    description: 'Các mốc khám thai quan trọng, đếm thai máy và hành trang đi sinh',
  },
];

export function HomeTab({ onOpenSos }: HomeTabProps) {
  const {
    profile,
    openToolDirect,
    openArticlePage,
    setActiveTab,
    savedArticleIds,
    toggleSaveArticle,
    articleComments,
  } = usePregnancyStore();

  const dating = usePregnancyDating();
  const currentModelWeek = clampModelWeek(dating.weeks);
  // Tuần đang xem trên mô hình 3D (mặc định = tuần hiện tại, có thể lướt xem tuần khác)
  const [viewWeek, setViewWeek] = useState(currentModelWeek);
  useEffect(() => setViewWeek(currentModelWeek), [currentModelWeek]);
  const isCurrentWeek = viewWeek === currentModelWeek;
  const shownWeek = isCurrentWeek ? dating.weeks : viewWeek;
  const weekInfo = useMemo(() => getMilestoneForWeek(shownWeek), [shownWeek]);

  const articlesByCategory = useMemo(() => {
    const grouped: Record<ArticleCategory, DiscoverItem[]> = {
      'Dinh dưỡng': [],
      'Vận động': [],
      'Tâm lý': [],
      'Chuẩn bị sinh': [],
    };
    DISCOVER_CONTENT.forEach((item) => {
      grouped[item.category].push(item);
    });
    return grouped;
  }, []);

  return (
    <div className="space-y-4 pb-28">
      {/* 1. Card Tuổi Thai */}
      <div className="liquid-glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#7A6170]">
              Chào mẹ {profile.momName ? profile.momName : 'bầu'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4A3540] tracking-tight">
              {dating.weeks} tuần {dating.days} ngày
            </h1>
          </div>
          <button
            type="button"
            onClick={() => openToolDirect('dating')}
            className="liquid-glass-btn min-h-[38px] px-3 py-1.5 rounded-2xl text-xs font-bold text-[#D96B84] shrink-0 cursor-pointer"
          >
            Tính dự sinh
          </button>
        </div>

        <div className="space-y-2">
          <div className="w-full h-3 rounded-full bg-white/75 overflow-hidden border border-[#E8899E]/30">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(4, dating.progressPercent))}%`,
                background: 'linear-gradient(90deg, #F8A4B8 0%, #E8899E 100%)',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-semibold text-[#7A6170]">
            <span>Tam cá nguyệt {dating.trimester}</span>
            <span>
              Dự sinh {formatFullDate(dating.eddDate)} · còn {dating.remainingDays} ngày
            </span>
          </div>
        </div>
      </div>

      {/* 2. Card Mô tả Em bé tuần này */}
      <div className="liquid-glass-card rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm sm:text-base font-extrabold text-[#4A3540]">
            Em bé tuần {shownWeek}
            {!isCurrentWeek && (
              <span className="ml-1.5 text-[11px] font-semibold text-[#7A6170]">(xem trước)</span>
            )}
          </h2>
          <span className="text-xs font-bold text-[#D96B84]">
            {weekInfo.fruitEmoji} Cỡ {weekInfo.fruitName.toLowerCase()}
          </span>
        </div>

        {/* Mô hình 3D em bé trong bụng mẹ */}
        <Suspense
          fallback={
            <div
              className="h-[300px] sm:h-[380px] rounded-2xl flex items-center justify-center text-5xl animate-pulse"
              style={{
                background:
                  'radial-gradient(120% 90% at 50% 45%, #b0583f 0%, #7a3022 45%, #3a120c 100%)',
              }}
              aria-hidden
            >
              {weekInfo.fruitEmoji}
            </div>
          }
        >
          <BabyWomb3D
            week={viewWeek}
            fallbackEmoji={weekInfo.fruitEmoji}
            className="h-[300px] sm:h-[380px]"
          >
            <div className="absolute top-2.5 left-2.5 z-10 rounded-full bg-black/25 backdrop-blur-sm px-3 py-1 text-[11px] font-bold text-white">
              {viewWeek <= 8 ? 'Phôi thai' : 'Thai nhi'} · tuần {viewWeek}
            </div>

            {/* Thanh chuyển tuần */}
            <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewWeek((w) => clampModelWeek(w - 1))}
                disabled={viewWeek <= MODEL_MIN_WEEK}
                aria-label="Tuần trước"
                className="w-9 h-9 shrink-0 rounded-full bg-white/85 text-[#D96B84] flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={MODEL_MIN_WEEK}
                max={MODEL_MAX_WEEK}
                step={1}
                value={viewWeek}
                onChange={(e) => setViewWeek(Number(e.target.value))}
                aria-label="Chọn tuần thai để xem mô hình"
                className="flex-1 min-w-0 accent-[#F8A4B8] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setViewWeek((w) => clampModelWeek(w + 1))}
                disabled={viewWeek >= MODEL_MAX_WEEK}
                aria-label="Tuần sau"
                className="w-9 h-9 shrink-0 rounded-full bg-white/85 text-[#D96B84] flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {!isCurrentWeek && (
                <button
                  type="button"
                  onClick={() => setViewWeek(currentModelWeek)}
                  className="h-9 shrink-0 rounded-full bg-[#D96B84] text-white px-3 text-[11px] font-bold cursor-pointer"
                >
                  Tuần này
                </button>
              )}
            </div>
          </BabyWomb3D>
        </Suspense>

        <p className="text-[11px] text-[#7A6170] -mt-1">
          Mô hình minh họa, không theo tỉ lệ thực tế.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="liquid-glass-subcard rounded-2xl p-3">
            <span className="text-[11px] text-[#7A6170] block">Chiều dài ước tính</span>
            <span className="text-sm font-extrabold text-[#4A3540] mt-0.5 block">
              {weekInfo.lengthCm}
            </span>
          </div>
          <div className="liquid-glass-subcard rounded-2xl p-3">
            <span className="text-[11px] text-[#7A6170] block">Cân nặng ước tính</span>
            <span className="text-sm font-extrabold text-[#4A3540] mt-0.5 block">
              {weekInfo.weightGrams}
            </span>
          </div>
        </div>

        <p className="text-xs text-[#4A3540] leading-relaxed">
          {weekInfo.babyDevelopment}
        </p>

        <div className="pt-2 border-t border-[#E8899E]/20 text-[11px] text-[#7A6170]">
          {weekInfo.approvedBy && weekInfo.source
            ? `Bác sĩ duyệt: ${weekInfo.approvedBy} · Nguồn: ${weekInfo.source}`
            : 'Đang chờ bác sĩ duyệt'}
        </div>
      </div>

      {/* 3. Nút nổi bật "Dấu hiệu cần đi viện ngay" */}
      <button
        type="button"
        onClick={onOpenSos}
        className="w-full min-h-[64px] rounded-3xl p-4 bg-[#FDF2F2] hover:bg-[#FCE8E8] border border-[#E6B0B0] flex items-center justify-between gap-3.5 text-left transition-all shadow-sm cursor-pointer"
      >
        <div className="w-11 h-11 rounded-2xl bg-[#B23B3B]/15 text-[#B23B3B] flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-extrabold text-[#8A2525]">Dấu hiệu cần đi viện ngay</p>
          <p className="text-xs text-[#9E4242] mt-0.5 truncate">
            Thai máy giảm, ra máu, đau đầu dữ dội…
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-[#B23B3B] shrink-0" />
      </button>

      {/* 4. Thông tin các bài báo phân nhóm theo từng chuyên mục ngay trên Trang chủ */}
      <section className="space-y-4 pt-1" aria-label="Cẩm nang bài báo theo chuyên mục">
        <div className="flex items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#4A3540]">
              Cẩm nang bài báo cho mẹ bầu
            </h2>
            <p className="text-xs text-[#7A6170]">
              Kiến thức y khoa phân theo từng chuyên mục · Chạm để đọc toàn trang
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="min-h-[40px] px-3.5 rounded-2xl liquid-glass-btn text-xs font-bold text-[#D96B84] flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Tất cả bài báo</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {HOME_ARTICLE_CATEGORIES.map(({ category, description }) => {
            const list = articlesByCategory[category] || [];
            if (list.length === 0) return null;

            return (
              <div
                key={category}
                className="liquid-glass-card rounded-3xl p-4 sm:p-5 space-y-3.5"
              >
                {/* Category Section Header */}
                <div className="flex items-center justify-between gap-2 border-b border-[#E8899E]/20 pb-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#D96B84]" />
                      <h3 className="text-sm sm:text-base font-extrabold text-[#4A3540]">
                        Chuyên mục: {category}
                      </h3>
                    </div>
                    <p className="text-xs text-[#7A6170] mt-0.5">{description}</p>
                  </div>
                  <span className="text-xs font-bold text-[#D96B84] shrink-0 tabular-nums">
                    {list.length} bài báo
                  </span>
                </div>

                {/* Articles Grid inside this Category */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {list.map((article) => {
                    const isSaved = savedArticleIds.includes(article.id);
                    const commentsCount = (articleComments[article.id] || []).length;

                    return (
                      <div
                        key={article.id}
                        onClick={() => {
                          openArticlePage(article.id, 'home');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openArticlePage(article.id, 'home');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className="liquid-glass-subcard hover:bg-white/85 rounded-2xl overflow-hidden flex flex-col justify-between transition-all cursor-pointer group"
                      >
                        <div>
                          {/* Article Cover Image */}
                          <div className="relative w-full h-36 overflow-hidden">
                            <img
                              src={article.imageUrl}
                              alt={article.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSaveArticle(article.id);
                              }}
                              aria-label={isSaved ? 'Bỏ lưu bài báo' : 'Lưu bài báo'}
                              className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
                                isSaved
                                  ? 'bg-[#D96B84] text-white'
                                  : 'bg-white/85 backdrop-blur-xs text-[#7A6170] hover:text-[#D96B84]'
                              }`}
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                              />
                            </button>
                          </div>

                          <div className="p-3.5 space-y-1.5">
                            {/* Clean metadata line: Category only (no duration) */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#D96B84]">
                                {article.category}
                              </span>
                            </div>

                            {/* Article Title */}
                            <h4 className="text-sm font-extrabold text-[#4A3540] group-hover:text-[#D96B84] transition-colors leading-snug">
                              {article.title}
                            </h4>

                            {/* Short Summary Description */}
                            <p className="text-xs text-[#7A6170] leading-relaxed line-clamp-2">
                              {article.subtitle}
                            </p>
                          </div>
                        </div>

                        {/* Card Footer: Opinion count & Read action */}
                        <div className="px-3.5 pb-3 pt-2 border-t border-white/70 flex items-center justify-between text-[11px] text-[#7A6170]">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <MessageCircle className="w-3.5 h-3.5 text-[#D96B84]" />
                            <span className="tabular-nums">{commentsCount} ý kiến</span>
                          </span>
                          <span className="font-bold text-[#D96B84]">
                            Đọc bài báo →
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
