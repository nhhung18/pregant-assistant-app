import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { getArticlePath, TAB_PATHS } from '../routes';
import {
  ArrowLeft,
  Bookmark,
  Share2,
  Type,
  Check,
  Headphones,
  MessageCircle,
  ThumbsUp,
  Send,
  EyeOff,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { DISCOVER_CONTENT } from '../data/pregnancyData';

const FONT_SIZE_OPTIONS: {
  id: 'sm' | 'base' | 'lg' | 'xl';
  label: string;
  bodyClass: string;
  titleClass: string;
  subtitleClass: string;
}[] = [
  {
    id: 'sm',
    label: 'Nhỏ',
    bodyClass: 'text-sm leading-relaxed',
    titleClass: 'text-xl sm:text-2xl',
    subtitleClass: 'text-xs sm:text-sm',
  },
  {
    id: 'base',
    label: 'Vừa',
    bodyClass: 'text-base leading-relaxed',
    titleClass: 'text-2xl sm:text-3xl',
    subtitleClass: 'text-sm sm:text-base',
  },
  {
    id: 'lg',
    label: 'Lớn',
    bodyClass: 'text-lg leading-relaxed',
    titleClass: 'text-2xl sm:text-3xl',
    subtitleClass: 'text-base sm:text-lg',
  },
  {
    id: 'xl',
    label: 'Rất lớn',
    bodyClass: 'text-xl leading-loose',
    titleClass: 'text-3xl sm:text-4xl',
    subtitleClass: 'text-lg sm:text-xl',
  },
];

const READER_THEME_OPTIONS: {
  id: 'pink' | 'light' | 'sepia' | 'dark';
  label: string;
  swatchBg: string;
  swatchBorder: string;
  pageBg: string;
  surfaceBg: string;
  subSurfaceBg: string;
  textPrimary: string;
  textSecondary: string;
  borderClass: string;
  accentText: string;
}[] = [
  {
    id: 'pink',
    label: 'Hồng phấn',
    swatchBg: '#FFF5F7',
    swatchBorder: '#E8899E',
    pageBg: 'bg-[#FFF5F7]',
    surfaceBg: 'bg-white/90',
    subSurfaceBg: 'bg-[#FCEEF2]/80',
    textPrimary: 'text-[#4A3540]',
    textSecondary: 'text-[#7A6170]',
    borderClass: 'border-[#E8899E]/25',
    accentText: 'text-[#D96B84]',
  },
  {
    id: 'light',
    label: 'Trắng sáng',
    swatchBg: '#FFFFFF',
    swatchBorder: '#CBD5E1',
    pageBg: 'bg-[#FFFFFF]',
    surfaceBg: 'bg-[#F8FAFC]',
    subSurfaceBg: 'bg-[#F1F5F9]',
    textPrimary: 'text-[#1E293B]',
    textSecondary: 'text-[#64748B]',
    borderClass: 'border-slate-200',
    accentText: 'text-[#D96B84]',
  },
  {
    id: 'sepia',
    label: 'Vàng ấm',
    swatchBg: '#FDF6E3',
    swatchBorder: '#D6C39A',
    pageBg: 'bg-[#FDF6E3]',
    surfaceBg: 'bg-[#F7EDD4]',
    subSurfaceBg: 'bg-[#EFE2C2]',
    textPrimary: 'text-[#433422]',
    textSecondary: 'text-[#756148]',
    borderClass: 'border-[#D6C39A]/50',
    accentText: 'text-[#B8546C]',
  },
  {
    id: 'dark',
    label: 'Ban đêm',
    swatchBg: '#1E161B',
    swatchBorder: '#573F4D',
    pageBg: 'bg-[#1A1318]',
    surfaceBg: 'bg-[#261C22]',
    subSurfaceBg: 'bg-[#32252D]',
    textPrimary: 'text-[#F5E6EB]',
    textSecondary: 'text-[#C2A8B4]',
    borderClass: 'border-[#4D3844]',
    accentText: 'text-[#F8A4B8]',
  },
];

export const ArticlePage: React.FC = () => {
  const { articleId } = useParams<{ articleId: string }>();
  const navigate = useNavigate();

  const {
    savedArticleIds,
    toggleSaveArticle,
    readerFontSize,
    setReaderFontSize,
    readerTheme,
    setReaderTheme,
    articleComments,
    addArticleComment,
    toggleLikeArticleComment,
    playAudioTrack,
    completedCourseIds,
    toggleCourseCompleted,
    profile,
  } = usePregnancyStore();

  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isAnonymousComment, setIsAnonymousComment] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const article = useMemo(() => {
    return DISCOVER_CONTENT.find((item) => item.id === articleId) || null;
  }, [articleId]);

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    return DISCOVER_CONTENT.filter(
      (item) => item.id !== article.id && item.category === article.category
    ).slice(0, 2);
  }, [article]);

  if (!article) return <Navigate to={TAB_PATHS.discover} replace />;

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(TAB_PATHS.discover);
    }
  };

  const isSaved = savedArticleIds.includes(article.id);
  const isCompleted = completedCourseIds.includes(article.id);
  const commentsForArticle = articleComments[article.id] || [];

  const activeFont =
    FONT_SIZE_OPTIONS.find((f) => f.id === readerFontSize) || FONT_SIZE_OPTIONS[1];
  const activeTheme =
    READER_THEME_OPTIONS.find((t) => t.id === readerTheme) || READER_THEME_OPTIONS[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleToggleSave = () => {
    toggleSaveArticle(article.id);
    showToast(
      isSaved
        ? 'Đã bỏ bài báo khỏi mục Đã lưu'
        : 'Đã lưu bài báo vào mục Đã lưu!'
    );
  };

  const handleShareArticle = async () => {
    const shareText = `${article.title} — ${article.subtitle} (Ứng dụng MD Care — Trợ lý thai kỳ)`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: shareText,
          url: window.location.href,
        });
        showToast('Đã chia sẻ bài báo thành công!');
        return;
      }
    } catch {
      // Fallback to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      showToast('Đã sao chép liên kết & tóm tắt bài báo để chia sẻ!');
    } catch {
      showToast('Đã chuẩn bị nội dung chia sẻ bài báo!');
    }
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addArticleComment(article.id, commentText, isAnonymousComment);
    setCommentText('');
    showToast('Đã đăng ý kiến của mẹ dưới bài báo!');
  };

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden transition-colors duration-300 ${activeTheme.pageBg} ${activeTheme.textPrimary}`}
    >
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-[#4A3540] text-white text-xs font-bold shadow-lg flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-[#F8A4B8] shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dedicated Scrollable Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {/* Article Cover Image aligned to max-w-3xl mobile/tablet frame */}
        <div className="max-w-3xl mx-auto relative w-full h-64 sm:h-80 overflow-hidden">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Quay lại"
            className="absolute top-4 left-4 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/60 backdrop-blur-md text-white flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        <img
          src={article.imageUrl}
          alt={article.title}
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.18) 100%)',
          }}
        />
      </div>

      {/* Main Article Content Container (Edge-to-Edge Full Screen without outer card border) */}
      <article className="max-w-3xl mx-auto px-5 sm:px-8 pt-6 pb-20 space-y-6">
        {/* Category & Metadata Line (No reading duration) */}
        <div className="space-y-3">
          <div className={`flex items-center flex-wrap gap-2 text-xs font-bold ${activeTheme.accentText}`}>
            <span>Chuyên mục: {article.category}</span>
            {article.publishedLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className={activeTheme.textSecondary}>{article.publishedLabel}</span>
              </>
            )}
          </div>

          <h1 className={`${activeFont.titleClass} font-extrabold tracking-tight leading-snug`}>
            {article.title}
          </h1>

          <p className={`${activeFont.subtitleClass} ${activeTheme.textSecondary} font-medium leading-relaxed`}>
            {article.subtitle}
          </p>

          <div
            className={`pt-3 border-t ${activeTheme.borderClass} flex items-center justify-between flex-wrap gap-2 text-xs ${activeTheme.textSecondary}`}
          >
            <div>
              <span className="font-bold">{article.authorName || 'Ban Biên Tập Y Khoa MD Care'}</span>
              {article.approvedBy && <span> · {article.approvedBy}</span>}
            </div>
            <span>
              Phù hợp tuần {article.recommendedWeekMin}–{article.recommendedWeekMax}
            </span>
          </div>
        </div>

        {/* Optional Audio Track Trigger */}
        {article.audioType && (
          <div
            className={`p-4 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.subSurfaceBg} flex items-center justify-between gap-3 flex-wrap`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D96B84] text-white flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold">Giai điệu thư giãn đi kèm bài báo</p>
                <p className={`text-[11px] ${activeTheme.textSecondary}`}>
                  Mẹ có thể vừa đọc bài vừa bật nhạc không lời êm dịu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                playAudioTrack({
                  id: article.id,
                  title: article.title,
                  subtitle: article.subtitle,
                  audioType: article.audioType!,
                })
              }
              className="min-h-[40px] px-4 rounded-xl bg-[#D96B84] text-white text-xs font-bold cursor-pointer hover:opacity-95"
            >
              Phát nhạc ngay
            </button>
          </div>
        )}

        {/* Article Body Paragraphs */}
        <div className={`space-y-4 ${activeFont.bodyClass}`}>
          {article.contentParagraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {/* Key Takeaways Box */}
        <div
          className={`p-5 rounded-3xl border ${activeTheme.borderClass} ${activeTheme.subSurfaceBg} space-y-3`}
        >
          <div className="flex items-center gap-2">
            <BookOpen className={`w-4 h-4 ${activeTheme.accentText}`} />
            <h2 className="text-sm font-extrabold">Điểm chính mẹ cần nhớ</h2>
          </div>
          <ul className={`space-y-2 ${activeFont.bodyClass} list-disc list-inside`}>
            {article.keyTakeaways.map((takeaway, idx) => (
              <li key={idx}>{takeaway}</li>
            ))}
          </ul>
        </div>

        {/* Unified Single Bottom Toolbar: Chỉnh cỡ chữ & Màu nền, Lưu trữ, Chia sẻ, Đánh dấu đã đọc (No duplicates) */}
        <div
          className={`p-4 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.surfaceBg} space-y-3`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Font size & Theme Toggle */}
              <button
                type="button"
                onClick={() => setIsAppearanceOpen((prev) => !prev)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                  isAppearanceOpen
                    ? 'bg-[#D96B84] text-white border-[#D96B84]'
                    : `${activeTheme.subSurfaceBg} ${activeTheme.borderClass}`
                }`}
              >
                <Type className="w-4 h-4" />
                <span>Cỡ chữ & Màu nền</span>
              </button>

              {/* Save Button */}
              <button
                type="button"
                onClick={handleToggleSave}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                  isSaved
                    ? 'bg-[#D96B84] text-white border-[#D96B84]'
                    : `${activeTheme.subSurfaceBg} ${activeTheme.borderClass}`
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Đã lưu' : 'Lưu bài'}</span>
              </button>

              {/* Share Button */}
              <button
                type="button"
                onClick={handleShareArticle}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${activeTheme.subSurfaceBg} ${activeTheme.borderClass}`}
              >
                <Share2 className="w-4 h-4" />
                <span>Chia sẻ</span>
              </button>
            </div>
          </div>

          {/* Expandable Font Size & Background Theme Controls below article */}
          <AnimatePresence>
            {isAppearanceOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className={`pt-3 border-t ${activeTheme.borderClass} grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-hidden`}
              >
                {/* Font Size Selector */}
                <div className="space-y-2">
                  <span className={`text-xs font-bold block ${activeTheme.textSecondary}`}>
                    Cỡ chữ hiển thị
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {FONT_SIZE_OPTIONS.map((opt) => {
                      const active = readerFontSize === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setReaderFontSize(opt.id)}
                          className={`min-h-[36px] rounded-xl text-xs font-bold cursor-pointer transition-all border ${
                            active
                              ? 'bg-[#D96B84] text-white border-[#D96B84]'
                              : `${activeTheme.subSurfaceBg} ${activeTheme.textPrimary} ${activeTheme.borderClass}`
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Background Color Theme Selector */}
                <div className="space-y-2">
                  <span className={`text-xs font-bold block ${activeTheme.textSecondary}`}>
                    Màu sắc nền trang đọc
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {READER_THEME_OPTIONS.map((tOpt) => {
                      const active = readerTheme === tOpt.id;
                      return (
                        <button
                          key={tOpt.id}
                          type="button"
                          onClick={() => setReaderTheme(tOpt.id)}
                          className={`min-h-[36px] px-2 rounded-xl text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 border transition-all ${
                            active
                              ? 'ring-2 ring-[#D96B84] border-[#D96B84]'
                              : activeTheme.borderClass
                          }`}
                          style={{
                            backgroundColor: tOpt.swatchBg,
                            color: tOpt.id === 'dark' ? '#F5E6EB' : '#4A3540',
                          }}
                        >
                          <span
                            className="w-3 h-3 rounded-full border shrink-0"
                            style={{
                              backgroundColor: tOpt.swatchBg,
                              borderColor: tOpt.swatchBorder,
                            }}
                          />
                          <span className="truncate">{tOpt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Related Articles in the same category */}
        {relatedArticles.length > 0 && (
          <div className="pt-2 space-y-3">
            <h3 className="text-sm font-extrabold">
              Bài báo cùng chuyên mục {article.category}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {relatedArticles.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    navigate(getArticlePath(rel.id));
                  }}
                  className={`rounded-2xl border ${activeTheme.borderClass} ${activeTheme.surfaceBg} text-left overflow-hidden hover:opacity-95 transition-opacity cursor-pointer flex flex-col`}
                >
                  <img
                    src={rel.imageUrl}
                    alt={rel.title}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-3.5 space-y-1">
                    <div className={`text-[11px] font-bold ${activeTheme.accentText}`}>
                      {rel.category}
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold line-clamp-2">
                      {rel.title}
                    </p>
                    <p className={`text-xs ${activeTheme.textSecondary} line-clamp-2`}>
                      {rel.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ====================================================================
            OPINIONS & DISCUSSION SECTION (Ý KIẾN CỦA CÁC MẸ BẦU - NO WEEK INFO)
            ==================================================================== */}
        <section
          className={`pt-6 border-t ${activeTheme.borderClass} space-y-5`}
          aria-label="Ý kiến và thảo luận về bài báo"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className={`w-5 h-5 ${activeTheme.accentText}`} />
              <h2 className="text-base sm:text-lg font-extrabold">
                Ý kiến ({commentsForArticle.length})
              </h2>
            </div>
          </div>

          {/* Submit Opinion Form */}
          <form
            onSubmit={handleSubmitComment}
            className={`p-4 rounded-3xl border ${activeTheme.borderClass} ${activeTheme.surfaceBg} space-y-3`}
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold">
                Đang gửi với tên:{' '}
                <strong className={activeTheme.accentText}>
                  {isAnonymousComment
                    ? 'Mẹ bầu ẩn danh'
                    : profile.momName
                    ? `Mẹ ${profile.momName}`
                    : 'Mẹ bầu MD Care'}
                </strong>
              </span>

              <button
                type="button"
                onClick={() => setIsAnonymousComment((prev) => !prev)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                  isAnonymousComment
                    ? 'bg-[#4A3540] text-white border-[#4A3540]'
                    : `${activeTheme.subSurfaceBg} ${activeTheme.borderClass}`
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{isAnonymousComment ? 'Đang bật Ẩn danh' : 'Bình luận ẩn danh'}</span>
              </button>
            </div>

            <textarea
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Mẹ có kinh nghiệm hay câu hỏi gì liên quan tới bài báo này không? Hãy chia sẻ cùng các mẹ bầu khác nhé..."
              className={`w-full rounded-2xl p-3.5 text-sm border ${activeTheme.borderClass} ${activeTheme.pageBg} ${activeTheme.textPrimary} focus:outline-none focus:ring-2 focus:ring-[#D96B84]`}
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="min-h-[38px] px-4 rounded-xl bg-[#D96B84] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi ý kiến</span>
              </button>
            </div>
          </form>

          {/* Comments List (Without gestational week badge) */}
          {commentsForArticle.length === 0 ? (
            <div
              className={`p-6 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.surfaceBg} text-center text-xs ${activeTheme.textSecondary}`}
            >
              Chưa có ý kiến nào cho bài báo này. Mẹ hãy là người đầu tiên để lại ý kiến chia sẻ nhé!
            </div>
          ) : (
            <div className="space-y-3">
              {commentsForArticle.map((c) => (
                <div
                  key={c.id}
                  className={`p-4 rounded-2xl border ${activeTheme.borderClass} ${activeTheme.surfaceBg} space-y-2`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          c.isAnonymous
                            ? 'bg-[#4A3540] text-white'
                            : 'bg-[#FCEEF2] text-[#D96B84]'
                        }`}
                      >
                        {c.isAnonymous ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          c.authorName.slice(-1).toUpperCase()
                        )}
                      </div>
                      <div>
                        <span className="text-xs font-extrabold block">{c.authorName}</span>
                        <span className={`text-[10px] ${activeTheme.textSecondary}`}>
                          {c.createdAtLabel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleLikeArticleComment(article.id, c.id)}
                      className={`min-h-[34px] px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                        c.likedByMe
                          ? 'bg-[#D96B84] text-white border-[#D96B84]'
                          : `${activeTheme.subSurfaceBg} ${activeTheme.borderClass}`
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{c.likesCount}</span>
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed pl-11">{c.content}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </article>
      </div>
    </div>,
    document.body
  );
};
