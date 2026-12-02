import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getArticlePath } from '../routes';
import {
  Search,
  Play,
  Pause,
  BookOpen,
  Sparkles,
  Bookmark,
  MessageCircle,
  Heart,
  Send,
  EyeOff,
  Image as ImageIcon,
  X,
  Check,
  Plus,
  MoreHorizontal,
  Smile,
  Music,
  FileText,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { DISCOVER_CONTENT, CommunityPost } from '../data/pregnancyData';

const IOS_FILTER_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

const ARTICLE_FILTERS = [
  'Tất cả',
  'Đã lưu',
  'Dinh dưỡng',
  'Vận động',
  'Tâm lý',
  'Chuẩn bị sinh',
];

const COMMUNITY_FILTERS = [
  'Tất cả',
  'Bài viết của tôi',
  'Theo dõi',
  'Bình luận của tôi',
  'Đã lưu',
  'Dinh dưỡng',
  'Tâm lý',
  'Chuẩn bị sinh',
  'Vận động',
];

const POST_CATEGORIES = ['Dinh dưỡng', 'Tâm lý', 'Chuẩn bị sinh', 'Vận động'];

const QUICK_FEELING_TAGS = ['😊 Hạnh phúc', '🤰 Mong con', '😴 Hơi mệt', '💪 Khỏe mạnh'];

const FLOATING_FAB_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.8,
};

/**
 * Skeleton Loader for Articles Grid in Discover ("Bài viết")
 */
const ArticleListSkeleton: React.FC<{ showFeatured?: boolean }> = ({
  showFeatured = true,
}) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
    className="space-y-3.5"
    aria-label="Đang tải danh sách bài viết..."
    aria-busy="true"
  >
    {/* Featured Article Banner Skeleton */}
    {showFeatured && (
      <div className="rounded-3xl liquid-glass-card overflow-hidden border border-[#E8899E]/30">
        <div className="relative w-full h-48 sm:h-56 liquid-skeleton-shimmer">
          <div className="absolute top-3 left-3 h-6 w-36 rounded-full bg-white/70" />
          <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/70" />
        </div>
        <div className="p-4 sm:p-5 space-y-3">
          <div className="space-y-2">
            <div className="h-5 w-4/5 rounded-lg liquid-skeleton-shimmer" />
            <div className="h-3.5 w-full rounded-md liquid-skeleton-shimmer" />
            <div className="h-3.5 w-2/3 rounded-md liquid-skeleton-shimmer" />
          </div>
          <div className="pt-2.5 border-t border-[#E8899E]/15 flex items-center justify-between">
            <div className="h-3.5 w-20 rounded-md liquid-skeleton-shimmer" />
            <div className="h-3.5 w-28 rounded-md liquid-skeleton-shimmer" />
          </div>
        </div>
      </div>
    )}

    {/* 4-Card Grid Skeleton */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {[1, 2, 3, 4].map((idx) => (
        <div
          key={idx}
          className="rounded-3xl liquid-glass-card overflow-hidden flex flex-col justify-between"
        >
          <div>
            <div className="relative w-full h-40 liquid-skeleton-shimmer">
              <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/65" />
            </div>
            <div className="p-4 space-y-2.5">
              <div className="h-3 w-20 rounded-md liquid-skeleton-shimmer" />
              <div className="h-4 w-11/12 rounded-md liquid-skeleton-shimmer" />
              <div className="h-4 w-3/4 rounded-md liquid-skeleton-shimmer" />
              <div className="space-y-1.5 pt-0.5">
                <div className="h-3 w-full rounded-md liquid-skeleton-shimmer" />
                <div className="h-3 w-4/5 rounded-md liquid-skeleton-shimmer" />
              </div>
            </div>
          </div>
          <div className="px-4 pb-3.5 pt-2.5 border-t border-white/65 flex items-center justify-between">
            <div className="h-3.5 w-20 rounded-md liquid-skeleton-shimmer" />
            <div className="h-3.5 w-24 rounded-md liquid-skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  </motion.div>
);

/**
 * Skeleton Loader for Threads List in Community ("Cộng đồng")
 */
const ThreadListSkeleton: React.FC = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
    className="liquid-glass-card rounded-3xl divide-y divide-[#E8899E]/20 overflow-hidden"
    aria-label="Đang tải danh sách thread cộng đồng..."
    aria-busy="true"
  >
    {[1, 2, 3, 4].map((idx) => (
      <div key={idx} className="p-4 sm:p-5">
        <div className="flex gap-3">
          {/* Left Column: Avatar Skeleton */}
          <div className="flex flex-col items-center shrink-0">
            <div className="w-10 h-10 rounded-full liquid-skeleton-shimmer" />
          </div>

          {/* Right Column: Handle, Text lines, Optional Image, Action Bar */}
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-28 rounded-md liquid-skeleton-shimmer" />
                <div className="h-3 w-16 rounded-md liquid-skeleton-shimmer" />
              </div>
              <div className="h-3 w-6 rounded-md liquid-skeleton-shimmer" />
            </div>

            <div className="space-y-2">
              <div className="h-3.5 w-full rounded-md liquid-skeleton-shimmer" />
              <div className="h-3.5 w-11/12 rounded-md liquid-skeleton-shimmer" />
              <div className="h-3.5 w-2/3 rounded-md liquid-skeleton-shimmer" />
            </div>

            {idx % 2 === 1 && (
              <div className="w-full h-44 rounded-2xl liquid-skeleton-shimmer mt-2" />
            )}

            <div className="pt-1 flex items-center gap-5">
              <div className="h-4 w-9 rounded-md liquid-skeleton-shimmer" />
              <div className="h-4 w-9 rounded-md liquid-skeleton-shimmer" />
              <div className="h-4 w-9 rounded-md liquid-skeleton-shimmer" />
              <div className="h-4 w-6 rounded-md liquid-skeleton-shimmer ml-auto" />
            </div>
          </div>
        </div>
      </div>
    ))}
  </motion.div>
);

interface DiscoverTabProps {
  isBottomNavVisible?: boolean;
}

export const DiscoverTab: React.FC<DiscoverTabProps> = ({
  isBottomNavVisible = true,
}) => {
  const navigate = useNavigate();
  const {
    activeAudio,
    playAudioTrack,
    togglePlayPauseAudio,
    savedArticleIds,
    toggleSaveArticle,
    articleComments,
    communityPosts,
    savedCommunityPostIds,
    followedAuthorHandles,
    addCommunityPost,
    reactToCommunityPost,
    toggleFollowAuthor,
    addCommunityComment,
    toggleLikeCommunityComment,
    shareCommunityPost,
    toggleSaveCommunityPost,
    setIsFullScreenDetailOpen,
    profile,
  } = usePregnancyStore();

  const dating = usePregnancyDating();

  const [topSection, setTopSection] = useState<'articles' | 'community'>('articles');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticleFilter, setSelectedArticleFilter] = useState<string>('Tất cả');

  // Community state
  const [selectedCommunityFilter, setSelectedCommunityFilter] = useState<string>('Tất cả');
  const [isListLoading, setIsListLoading] = useState<boolean>(true);
  const [isCreatePostPageOpen, setIsCreatePostPageOpen] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<string>('');
  const [isTopicPickerOpen, setIsTopicPickerOpen] = useState<boolean>(false);
  const [isFeelingPickerOpen, setIsFeelingPickerOpen] = useState<boolean>(false);
  const [newPostAnonymous, setNewPostAnonymous] = useState<boolean>(false);
  const [newPostImageDataUrl, setNewPostImageDataUrl] = useState<string | undefined>(
    undefined
  );
  // Comments hidden by default on the thread list; only expand when clicked
  const [expandedCommentsPostIds, setExpandedCommentsPostIds] = useState<string[]>([]);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [commentAnonymousMap, setCommentAnonymousMap] = useState<Record<string, boolean>>(
    {}
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const postTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Trigger smooth skeleton loading transition on mount, section switch, filter change, or search
  useEffect(() => {
    setIsListLoading(true);
    const timer = window.setTimeout(() => {
      setIsListLoading(false);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [topSection, selectedArticleFilter, selectedCommunityFilter, searchQuery]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const openCreatePostPage = () => {
    setIsCreatePostPageOpen(true);
    setIsFullScreenDetailOpen(true);
  };

  const closeCreatePostPage = () => {
    setIsCreatePostPageOpen(false);
    setIsTopicPickerOpen(false);
    setIsFeelingPickerOpen(false);
    setIsFullScreenDetailOpen(false);
  };

  // Current user's handle slug
  const myHandle = useMemo(() => {
    if (!profile.momName) return 'mebau.antam';
    return (
      profile.momName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '') || 'mebau.antam'
    );
  }, [profile.momName]);

  // Featured article for current week
  const featuredItem = useMemo(() => {
    const match = DISCOVER_CONTENT.find(
      (item) =>
        dating.weeks >= item.recommendedWeekMin &&
        dating.weeks <= item.recommendedWeekMax
    );
    return match || DISCOVER_CONTENT[0];
  }, [dating.weeks]);

  // Filtered articles list
  const filteredArticles = useMemo(() => {
    return DISCOVER_CONTENT.filter((item) => {
      if (selectedArticleFilter === 'Đã lưu') {
        if (!savedArticleIds.includes(item.id)) return false;
      } else if (selectedArticleFilter !== 'Tất cả') {
        if (item.category !== selectedArticleFilter) return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [selectedArticleFilter, searchQuery, savedArticleIds]);

  // Filtered community posts (supporting Search + My Posts + Following + My Comments + Saved + Categories)
  const filteredCommunityPosts = useMemo(() => {
    return communityPosts.filter((post) => {
      if (selectedCommunityFilter === 'Bài viết của tôi') {
        if (!post.isMine) return false;
      } else if (selectedCommunityFilter === 'Theo dõi') {
        if (!followedAuthorHandles.includes(post.authorHandle)) return false;
      } else if (selectedCommunityFilter === 'Bình luận của tôi') {
        const hasMyComment = post.comments.some((c) => Boolean(c.isMine));
        if (!hasMyComment) return false;
      } else if (selectedCommunityFilter === 'Đã lưu') {
        if (!savedCommunityPostIds.includes(post.id)) return false;
      } else if (selectedCommunityFilter !== 'Tất cả') {
        if (post.category !== selectedCommunityFilter) return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        post.content.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.authorHandle.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.comments.some((c) => c.content.toLowerCase().includes(q))
      );
    });
  }, [
    communityPosts,
    selectedCommunityFilter,
    savedCommunityPostIds,
    followedAuthorHandles,
    searchQuery,
  ]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewPostImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreatePost = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newPostContent.trim() && !newPostImageDataUrl) return;
    addCommunityPost({
      content: newPostContent,
      category: newPostCategory || 'Dinh dưỡng',
      isAnonymous: newPostAnonymous,
      imageDataUrl: newPostImageDataUrl,
    });
    setNewPostContent('');
    setNewPostCategory('');
    setNewPostImageDataUrl(undefined);
    closeCreatePostPage();
    setSelectedCommunityFilter('Tất cả');
    showToast(
      newPostAnonymous
        ? 'Đã đăng thread mới ở chế độ ẩn danh!'
        : 'Đã đăng thread mới lên Cộng đồng!'
    );
  };

  const toggleExpandComments = (postId: string) => {
    setExpandedCommentsPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
  };

  const handleSendCommunityComment = (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    const isAnon = Boolean(commentAnonymousMap[postId]);
    addCommunityComment(postId, text, isAnon);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    if (!expandedCommentsPostIds.includes(postId)) {
      setExpandedCommentsPostIds((prev) => [...prev, postId]);
    }
    showToast('Đã gửi bình luận của mẹ!');
  };

  const handleSharePost = async (post: CommunityPost) => {
    shareCommunityPost(post.id);
    const shareText = `${post.authorHandle} (${post.category}): "${post.content}"`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Cộng đồng Mẹ bầu MD Care',
          text: shareText,
          url: window.location.href,
        });
        showToast('Đã chia sẻ bài viết thành công!');
        return;
      }
    } catch {
      // Fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Đã sao chép nội dung bài viết để chia sẻ!');
    } catch {
      showToast('Đã ghi nhận lượt chia sẻ bài viết!');
    }
  };

  const canPublishThread = Boolean(newPostContent.trim() || newPostImageDataUrl);

  return (
    <div className="space-y-3 pb-28 relative">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#4A3540] text-white text-xs font-bold shadow-lg flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-[#F8A4B8] shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Search Bar placed ABOVE the Bài viết / Cộng đồng switcher */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#7A6170] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            topSection === 'articles'
              ? 'Tìm bài báo theo tiêu đề, mô tả hoặc chuyên mục...'
              : 'Tìm bài viết cộng đồng, tác giả hoặc chủ đề...'
          }
          className="w-full min-h-[40px] rounded-2xl liquid-glass-input pl-10 pr-9 text-xs sm:text-sm text-[#4A3540]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A6170] hover:text-[#4A3540] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Compact Top 2-part Switcher: Bài viết | Cộng đồng */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl liquid-glass-subcard">
        {[
          { id: 'articles' as const, label: 'Bài viết' },
          { id: 'community' as const, label: 'Cộng đồng' },
        ].map((tab) => {
          const active = topSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTopSection(tab.id)}
              className={`relative min-h-[36px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                active ? 'text-[#C95B75]' : 'text-[#7A6170]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="discover-top-switcher-pill"
                  transition={IOS_FILTER_SPRING}
                  className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {topSection === 'articles' ? (
        /* ====================================================================
           SECTION 1: BÀI VIẾT Y KHOA (ARTICLES DIRECTORY)
           ==================================================================== */
        <>
          {/* Compact Horizontal Filter Row */}
          <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass-subcard overflow-x-auto max-w-full">
            {ARTICLE_FILTERS.map((cat) => {
              const active = selectedArticleFilter === cat;
              const label =
                cat === 'Đã lưu'
                  ? `Đã lưu (${savedArticleIds.length})`
                  : cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedArticleFilter(cat)}
                  className={`relative shrink-0 min-h-[32px] px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#C95B75]' : 'text-[#7A6170]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="discover-category-pill"
                      transition={IOS_FILTER_SPRING}
                      className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {isListLoading ? (
            <ArticleListSkeleton
              showFeatured={
                selectedArticleFilter === 'Tất cả' && !searchQuery.trim()
              }
            />
          ) : (
            <>
              {/* Featured Weekly Recommendation Banner with Cover Image */}
              {selectedArticleFilter === 'Tất cả' && !searchQuery.trim() && featuredItem && (
                <div
                  onClick={() => {
                    navigate(getArticlePath(featuredItem.id));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(getArticlePath(featuredItem.id));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="rounded-3xl liquid-glass-card overflow-hidden border border-[#E8899E]/45 cursor-pointer hover:scale-[1.005] transition-transform group"
                >
                  <div className="relative w-full h-48 sm:h-56 overflow-hidden">
                    <img
                      src={featuredItem.imageUrl}
                      alt={featuredItem.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.45) 100%)',
                      }}
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[11px] font-extrabold text-[#D96B84] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Gợi ý tuần {dating.weeks} · {featuredItem.category}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaveArticle(featuredItem.id);
                        showToast(
                          savedArticleIds.includes(featuredItem.id)
                            ? 'Đã bỏ lưu bài báo'
                            : 'Đã thêm bài báo vào mục Đã lưu!'
                        );
                      }}
                      aria-label="Lưu bài báo gợi ý"
                      className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        savedArticleIds.includes(featuredItem.id)
                          ? 'bg-[#D96B84] text-white'
                          : 'bg-white/90 text-[#7A6170]'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${
                          savedArticleIds.includes(featuredItem.id) ? 'fill-current' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div className="space-y-1">
                      <h2 className="text-base sm:text-lg font-extrabold text-[#4A3540] leading-snug">
                        {featuredItem.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#7A6170] leading-relaxed">
                        {featuredItem.subtitle}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#E8899E]/20 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#7A6170]">
                        <MessageCircle className="w-3.5 h-3.5 text-[#D96B84]" />
                        <span className="tabular-nums">
                          {(articleComments[featuredItem.id] || []).length} ý kiến
                        </span>
                      </span>
                      <span className="font-bold text-[#D96B84]">Mở trang đọc bài →</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Articles Grid with Cover Image and No Reading Duration */}
              {filteredArticles.length === 0 ? (
                <div className="rounded-3xl liquid-glass-card p-8 text-center space-y-2">
                  <p className="text-sm font-extrabold text-[#4A3540]">
                    {selectedArticleFilter === 'Đã lưu'
                      ? 'Mẹ chưa lưu bài báo nào'
                      : 'Không tìm thấy bài báo phù hợp'}
                  </p>
                  <p className="text-xs text-[#7A6170]">
                    {selectedArticleFilter === 'Đã lưu'
                      ? 'Hãy bấm vào biểu tượng Lưu trữ trên thẻ bài báo hoặc trong trang đọc bài để xem lại tại đây nhé.'
                      : 'Mẹ hãy thử tìm với từ khóa khác hoặc chọn chuyên mục Tất cả.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredArticles.map((item) => {
                    const isSaved = savedArticleIds.includes(item.id);
                    const commentsCount = (articleComments[item.id] || []).length;
                    const isThisPlaying =
                      activeAudio?.id === item.id && activeAudio.isPlaying;

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          navigate(getArticlePath(item.id));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(getArticlePath(item.id));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className="rounded-3xl liquid-glass-card overflow-hidden flex flex-col justify-between hover:bg-white/80 transition-all cursor-pointer group"
                      >
                        <div>
                          {/* Cover Image */}
                          <div className="relative w-full h-40 overflow-hidden">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSaveArticle(item.id);
                                showToast(
                                  isSaved
                                    ? 'Đã bỏ bài báo khỏi mục Đã lưu'
                                    : 'Đã thêm bài báo vào mục Đã lưu!'
                                );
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

                          <div className="p-4 space-y-1.5">
                            {/* Category Only (No reading duration) */}
                            <span className="text-xs font-extrabold text-[#D96B84] block">
                              {item.category}
                            </span>

                            {/* Article Title */}
                            <h3 className="text-sm sm:text-base font-extrabold text-[#4A3540] group-hover:text-[#D96B84] transition-colors leading-snug">
                              {item.title}
                            </h3>

                            {/* Short Summary Description */}
                            <p className="text-xs text-[#7A6170] leading-relaxed line-clamp-2">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        {/* Footer Row: Comments count, optional audio button & Full-Page Reader trigger */}
                        <div className="px-4 pb-3.5 pt-2.5 border-t border-white/65 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 text-xs text-[#7A6170]">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <MessageCircle className="w-3.5 h-3.5 text-[#D96B84]" />
                              <span className="tabular-nums">{commentsCount} ý kiến</span>
                            </span>

                            {item.audioType && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (activeAudio?.id === item.id) {
                                    togglePlayPauseAudio();
                                  } else {
                                    playAudioTrack({
                                      id: item.id,
                                      title: item.title,
                                      subtitle: item.subtitle,
                                      audioType: item.audioType!,
                                    });
                                  }
                                }}
                                className="inline-flex items-center gap-1 font-bold text-[#D96B84] hover:underline cursor-pointer"
                              >
                                {isThisPlaying ? (
                                  <>
                                    <Pause className="w-3.5 h-3.5" />
                                    <span>Tạm dừng</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3.5 h-3.5" />
                                    <span>Nghe nhạc</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D96B84]">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Đọc bài báo →</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      ) : (
        /* ====================================================================
           SECTION 2: CỘNG ĐỒNG MẸ BẦU (THREADS-STYLE FEED + LIQUID GLASS + BUTTON)
           ==================================================================== */
        <div className="space-y-3">
          {/* 1. COMPACT COMMUNITY FILTER ROW */}
          <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass-subcard overflow-x-auto max-w-full">
            {COMMUNITY_FILTERS.map((filter) => {
              const active = selectedCommunityFilter === filter;
              const label =
                filter === 'Đã lưu'
                  ? `Đã lưu (${savedCommunityPostIds.length})`
                  : filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSelectedCommunityFilter(filter)}
                  className={`relative shrink-0 min-h-[32px] px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#C95B75]' : 'text-[#7A6170]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="community-filter-pill"
                      transition={IOS_FILTER_SPRING}
                      className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {/* 2. THREADS-STYLE COMMUNITY POSTS FEED (With Smooth Skeleton Loading) */}
          {isListLoading ? (
            <ThreadListSkeleton />
          ) : filteredCommunityPosts.length === 0 ? (
            <div className="liquid-glass-card rounded-3xl p-8 text-center space-y-2">
              <p className="text-sm font-extrabold text-[#4A3540]">
                {selectedCommunityFilter === 'Bài viết của tôi'
                  ? 'Mẹ chưa đăng bài viết nào'
                  : selectedCommunityFilter === 'Theo dõi'
                  ? 'Chưa có bài viết từ người mẹ đang theo dõi'
                  : selectedCommunityFilter === 'Bình luận của tôi'
                  ? 'Mẹ chưa bình luận ở bài viết nào'
                  : selectedCommunityFilter === 'Đã lưu'
                  ? 'Chưa có bài viết cộng đồng nào được lưu'
                  : 'Không tìm thấy bài viết nào'}
              </p>
              <p className="text-xs text-[#7A6170]">
                Hãy chạm vào nút dấu + ở góc dưới bên phải để tạo thread mới chia sẻ cùng cộng đồng nhé!
              </p>
            </div>
          ) : (
            <div className="liquid-glass-card rounded-3xl divide-y divide-[#E8899E]/20 overflow-hidden">
              {filteredCommunityPosts.map((post) => {
                const isPostSaved = savedCommunityPostIds.includes(post.id);
                const isCommentsOpen = expandedCommentsPostIds.includes(post.id);
                const isFollowingAuthor = followedAuthorHandles.includes(post.authorHandle);
                const isLoved = Boolean(post.userReaction);

                const totalLikes = (
                  Object.values(post.reactions) as number[]
                ).reduce((sum, count) => sum + count, 0);

                return (
                  <article key={post.id} className="p-4 sm:p-5 space-y-3">
                    {/* Threads 2-Column Main Post Layout */}
                    <div className="flex gap-3">
                      {/* Left Column: Avatar with + Follow badge + Vertical Connector Line when expanded */}
                      <div className="flex flex-col items-center shrink-0">
                        <div className="relative">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-extrabold ${
                              post.isAnonymous
                                ? 'bg-[#4A3540] text-white'
                                : 'bg-[#FCEEF2] text-[#D96B84] border border-[#E8899E]/40'
                            }`}
                          >
                            {post.isAnonymous ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              post.authorName.slice(-1).toUpperCase()
                            )}
                          </div>

                          {/* Small circular + / check badge on bottom-right of avatar */}
                          {!post.isAnonymous && !post.isMine && (
                            <button
                              type="button"
                              onClick={() => {
                                toggleFollowAuthor(post.authorHandle);
                                showToast(
                                  isFollowingAuthor
                                    ? `Đã bỏ theo dõi ${post.authorHandle}`
                                    : `Đã theo dõi ${post.authorHandle}!`
                                );
                              }}
                              title={isFollowingAuthor ? 'Đang theo dõi' : 'Theo dõi'}
                              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border border-white text-white cursor-pointer transition-transform active:scale-90 ${
                                isFollowingAuthor ? 'bg-[#D96B84]' : 'bg-[#1E161B]'
                              }`}
                            >
                              {isFollowingAuthor ? (
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              ) : (
                                <Plus className="w-2.5 h-2.5 stroke-[3]" />
                              )}
                            </button>
                          )}
                        </div>

                        {/* Vertical Thread Connector Line only shown when comments are expanded */}
                        {isCommentsOpen && (
                          <div className="w-[2px] flex-1 bg-[#E8899E]/30 mt-2 rounded-full min-h-[24px]" />
                        )}
                      </div>

                      {/* Right Column: Header (handle > topic · time), Content, Image, Minimalist Action Bar */}
                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Header Row */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap text-xs sm:text-sm">
                            <span className="font-extrabold text-[#1E161B]">
                              {post.isAnonymous ? 'Mẹ bầu ẩn danh' : post.authorHandle}
                            </span>
                            {post.category && (
                              <>
                                <span className="text-[#7A6170] text-xs">›</span>
                                <span className="font-bold text-[#D96B84] text-xs">
                                  {post.category}
                                </span>
                              </>
                            )}
                            <span className="text-[#7A6170] text-xs font-medium">
                              {post.createdAtLabel}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleExpandComments(post.id)}
                            aria-label="Mở bình luận bài viết"
                            className="text-[#7A6170] hover:text-[#4A3540] p-1 cursor-pointer"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Post Text Content (Clicking also toggles comments) */}
                        <div
                          onClick={() => toggleExpandComments(post.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleExpandComments(post.id);
                            }
                          }}
                          className="space-y-2 cursor-pointer"
                        >
                          <p className="text-sm text-[#1E161B] leading-relaxed whitespace-pre-line">
                            {post.content}
                          </p>

                          {/* Rounded Image Card */}
                          {post.imageDataUrl && (
                            <div className="rounded-2xl overflow-hidden border border-[#E8899E]/25 bg-white/60 mt-2">
                              <img
                                src={post.imageDataUrl}
                                alt="Hình ảnh bài viết"
                                className="w-full max-h-80 object-cover"
                              />
                            </div>
                          )}
                        </div>

                        {/* Threads Minimalist Icon + Count Row: Heart, Comment, Share, Bookmark (Repost removed) */}
                        <div className="pt-1.5 flex items-center gap-5 text-[#4A3540]">
                          {/* 1. Heart / Like */}
                          <button
                            type="button"
                            onClick={() => reactToCommunityPost(post.id, 'love')}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-transform active:scale-90 ${
                              isLoved ? 'text-rose-500' : 'hover:text-rose-500'
                            }`}
                          >
                            <Heart
                              className={`w-[18px] h-[18px] ${
                                isLoved ? 'fill-current text-rose-500' : ''
                              }`}
                            />
                            {totalLikes > 0 && (
                              <span className="tabular-nums">{totalLikes}</span>
                            )}
                          </button>

                          {/* 2. Comment (Toggles showing/hiding comments) */}
                          <button
                            type="button"
                            onClick={() => toggleExpandComments(post.id)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-transform active:scale-90 ${
                              isCommentsOpen
                                ? 'text-[#D96B84]'
                                : 'hover:text-[#D96B84]'
                            }`}
                          >
                            <MessageCircle className="w-[18px] h-[18px]" />
                            {post.comments.length > 0 && (
                              <span className="tabular-nums">{post.comments.length}</span>
                            )}
                          </button>

                          {/* 3. Share (Paper Plane) */}
                          <button
                            type="button"
                            onClick={() => handleSharePost(post)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[#D96B84] cursor-pointer transition-transform active:scale-90"
                          >
                            <Send className="w-[17px] h-[17px]" />
                            {post.shareCount > 0 && (
                              <span className="tabular-nums">{post.shareCount}</span>
                            )}
                          </button>

                          {/* 4. Bookmark / Save */}
                          <button
                            type="button"
                            onClick={() => {
                              toggleSaveCommunityPost(post.id);
                              showToast(
                                isPostSaved
                                  ? 'Đã bỏ lưu bài viết'
                                  : 'Đã lưu bài viết vào mục Đã lưu!'
                              );
                            }}
                            aria-label="Lưu bài viết"
                            className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer transition-transform active:scale-90 ml-auto ${
                              isPostSaved ? 'text-[#D96B84]' : 'hover:text-[#D96B84]'
                            }`}
                          >
                            <Bookmark
                              className={`w-[18px] h-[18px] ${
                                isPostSaved ? 'fill-current text-[#D96B84]' : ''
                              }`}
                            />
                            {post.saveCount > 0 && (
                              <span className="tabular-nums">{post.saveCount}</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Threaded Replies & Reply Input (Hidden by default; shown when user clicks into the thread/comment icon) */}
                    <AnimatePresence>
                      {isCommentsOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="space-y-3 pt-1 overflow-hidden"
                        >
                          {/* Existing Comments List */}
                          {post.comments.map((comment) => (
                            <div key={comment.id} className="flex gap-3">
                              {/* Reply Left Column: Smaller Avatar + Connector */}
                              <div className="flex flex-col items-center w-10 shrink-0">
                                <div className="relative">
                                  <div
                                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold ${
                                      comment.isAnonymous
                                        ? 'bg-[#4A3540] text-white'
                                        : 'bg-[#FCEEF2] text-[#D96B84] border border-[#E8899E]/40'
                                    }`}
                                  >
                                    {comment.isAnonymous ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      comment.authorName.slice(-1).toUpperCase()
                                    )}
                                  </div>
                                  {!comment.isAnonymous && !comment.isMine && (
                                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#1E161B] text-white flex items-center justify-center border border-white">
                                      <Plus className="w-2 h-2 stroke-[3]" />
                                    </span>
                                  )}
                                </div>
                                <div className="w-[2px] flex-1 bg-[#E8899E]/25 mt-1.5 rounded-full min-h-[14px]" />
                              </div>

                              {/* Reply Right Column */}
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-xs">
                                    <span className="font-extrabold text-[#1E161B]">
                                      {comment.isAnonymous
                                        ? 'Mẹ bầu ẩn danh'
                                        : comment.authorHandle}
                                    </span>
                                    <span className="text-[#7A6170] text-[11px]">
                                      {comment.createdAtLabel}
                                    </span>
                                  </div>
                                </div>

                                <p className="text-xs sm:text-sm text-[#1E161B] leading-relaxed">
                                  {comment.content}
                                </p>

                                {/* Reply Action Row */}
                                <div className="pt-1 flex items-center gap-4 text-[#4A3540]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleLikeCommunityComment(post.id, comment.id)
                                    }
                                    className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                                      comment.likedByMe
                                        ? 'text-rose-500'
                                        : 'hover:text-rose-500'
                                    }`}
                                  >
                                    <Heart
                                      className={`w-3.5 h-3.5 ${
                                        comment.likedByMe
                                          ? 'fill-current text-rose-500'
                                          : ''
                                      }`}
                                    />
                                    {comment.likesCount > 0 && (
                                      <span className="tabular-nums">
                                        {comment.likesCount}
                                      </span>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}

                          {/* Inline Reply Composer inside the expanded thread */}
                          <div className="flex gap-3 items-start pt-1">
                            <div className="flex flex-col items-center w-10 shrink-0 pt-1">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-extrabold ${
                                  commentAnonymousMap[post.id]
                                    ? 'bg-[#4A3540] text-white'
                                    : 'bg-[#FCEEF2] text-[#D96B84] border border-[#E8899E]/40'
                                }`}
                              >
                                {commentAnonymousMap[post.id] ? (
                                  <EyeOff className="w-3 h-3" />
                                ) : (
                                  (profile.momName || 'M').slice(0, 1).toUpperCase()
                                )}
                              </div>
                            </div>

                            <div className="flex-1 p-3 rounded-2xl liquid-glass-subcard space-y-2">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-[#7A6170]">
                                  Trả lời @{post.isAnonymous ? 'mebau.andanh' : post.authorHandle}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCommentAnonymousMap((prev) => ({
                                      ...prev,
                                      [post.id]: !prev[post.id],
                                    }))
                                  }
                                  className={`px-2 py-0.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                                    commentAnonymousMap[post.id]
                                      ? 'bg-[#4A3540] text-white'
                                      : 'bg-white/75 text-[#7A6170]'
                                  }`}
                                >
                                  <EyeOff className="w-3 h-3" />
                                  <span>
                                    {commentAnonymousMap[post.id] ? 'Ẩn danh' : 'Công khai'}
                                  </span>
                                </button>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={commentInputs[post.id] || ''}
                                  onChange={(e) =>
                                    setCommentInputs((prev) => ({
                                      ...prev,
                                      [post.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSendCommunityComment(post.id);
                                    }
                                  }}
                                  placeholder="Viết bình luận trả lời..."
                                  className="flex-1 min-h-[36px] rounded-xl liquid-glass-input px-3 text-xs text-[#4A3540]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSendCommunityComment(post.id)}
                                  disabled={!(commentInputs[post.id] || '').trim()}
                                  className="min-h-[36px] px-3.5 rounded-xl bg-[#D96B84] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                                >
                                  Đăng
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })}
            </div>
          )}

          {/* 3. LIQUID GLASS FLOATING + CREATE THREAD BUTTON AT BOTTOM-RIGHT */}
          <motion.button
            type="button"
            onClick={openCreatePostPage}
            aria-label="Tạo thread mới"
            initial={false}
            animate={{
              y: isBottomNavVisible ? 0 : 72,
            }}
            whileTap={{ scale: 0.9 }}
            transition={FLOATING_FAB_SPRING}
            className="fixed bottom-24 right-5 sm:right-8 z-30 w-14 h-14 rounded-2xl liquid-glass-nav text-[#4A3540] dark:text-[#FDF2F5] hover:scale-105 flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-7 h-7 stroke-[2.2] text-[#D96B84]" />
          </motion.button>
        </div>
      )}

      {/* ====================================================================
          FULL-SCREEN "NEW THREAD" PAGE (MATCHING ATTACHED SCREENSHOT + ANONYMOUS MODE)
          ==================================================================== */}
      <AnimatePresence>
        {isCreatePostPageOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-white dark:bg-[#181015] text-[#1E161B] dark:text-[#FDF2F5] flex flex-col justify-between"
          >
            {/* Top Header Bar: [X] New thread / Thread mới ... [Anonymous Toggle] [Drafts] [More] */}
            <div>
              <div className="px-4 sm:px-6 h-14 border-b border-neutral-200/80 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={closeCreatePostPage}
                    aria-label="Đóng trang tạo thread"
                    className="w-9 h-9 -ml-1.5 rounded-full flex items-center justify-center text-[#1E161B] dark:text-[#FDF2F5] hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
                  >
                    <X className="w-6 h-6 stroke-[2]" />
                  </button>
                  <h1 className="text-lg font-extrabold tracking-tight">
                    Thread mới
                  </h1>
                </div>

                <div className="flex items-center gap-2">
                  {/* Anonymous Status Pill in Header */}
                  <button
                    type="button"
                    onClick={() => setNewPostAnonymous((prev) => !prev)}
                    className={`min-h-[32px] px-3 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                      newPostAnonymous
                        ? 'bg-[#1E161B] text-white dark:bg-[#F8A4B8] dark:text-[#1E161B]'
                        : 'bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{newPostAnonymous ? 'Đang ẩn danh' : 'Ẩn danh'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTopicPickerOpen((prev) => !prev)}
                    aria-label="Chọn chủ đề"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#1E161B] dark:text-[#FDF2F5] hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <FileText className="w-5 h-5 stroke-[1.8]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewPostAnonymous((prev) => !prev)}
                    aria-label="Tùy chọn khác"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#1E161B] dark:text-[#FDF2F5] hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <MoreHorizontal className="w-5 h-5 stroke-[1.8]" />
                  </button>
                </div>
              </div>

              {/* Main Composer Area (Matching Screenshot Layout) */}
              <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 pt-5 pb-24 overflow-y-auto max-h-[calc(100vh-7.5rem)]">
                <div className="flex gap-3.5">
                  {/* Left Column: User Avatar -> Vertical Thread Line -> Small Ghost Avatar */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-extrabold transition-colors ${
                        newPostAnonymous
                          ? 'bg-[#1E161B] text-white dark:bg-[#F8A4B8] dark:text-[#1E161B]'
                          : 'bg-[#FCEEF2] text-[#D96B84] border border-[#E8899E]/40'
                      }`}
                    >
                      {newPostAnonymous ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        (profile.momName || 'M').slice(0, 1).toUpperCase()
                      )}
                    </div>

                    {/* Vertical Connector Line */}
                    <div className="w-[2px] flex-1 bg-neutral-200 dark:bg-white/15 my-2.5 rounded-full min-h-[56px]" />

                    {/* Secondary smaller muted avatar at the bottom of the thread line */}
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-extrabold opacity-45 ${
                        newPostAnonymous
                          ? 'bg-[#1E161B] text-white dark:bg-[#F8A4B8] dark:text-[#1E161B]'
                          : 'bg-[#FCEEF2] text-[#D96B84] border border-[#E8899E]/40'
                      }`}
                    >
                      {newPostAnonymous ? (
                        <EyeOff className="w-2.5 h-2.5" />
                      ) : (
                        (profile.momName || 'M').slice(0, 1).toUpperCase()
                      )}
                    </div>
                  </div>

                  {/* Right Column: Handle > Tag community, What's new?, Icon Row, Add to thread */}
                  <div className="flex-1 min-w-0 space-y-2.5">
                    {/* Username › Tag community selector */}
                    <div className="flex items-center gap-1.5 flex-wrap text-sm">
                      <span className="font-bold text-[#1E161B] dark:text-white">
                        {newPostAnonymous ? 'Mẹ bầu ẩn danh' : myHandle}
                      </span>
                      <span className="text-neutral-400">›</span>
                      <button
                        type="button"
                        onClick={() => setIsTopicPickerOpen((prev) => !prev)}
                        className={`text-sm font-medium cursor-pointer transition-colors ${
                          newPostCategory
                            ? 'text-[#D96B84] font-bold'
                            : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'
                        }`}
                      >
                        {newPostCategory ? newPostCategory : 'Chọn chủ đề cộng đồng'}
                      </button>
                    </div>

                    {/* Topic Selector Pills (Collapsible when clicking "Chọn chủ đề cộng đồng") */}
                    <AnimatePresence>
                      {isTopicPickerOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-1.5 flex-wrap overflow-hidden py-1"
                        >
                          {POST_CATEGORIES.map((cat) => {
                            const active = newPostCategory === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                  setNewPostCategory(active ? '' : cat);
                                  setIsTopicPickerOpen(false);
                                }}
                                className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                                  active
                                    ? 'bg-[#1E161B] text-white border-[#1E161B] dark:bg-[#F8A4B8] dark:text-[#1E161B]'
                                    : 'bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 border-transparent'
                                }`}
                              >
                                {cat}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Text Input ("What's new?" / "Có gì mới?") */}
                    <textarea
                      ref={postTextareaRef}
                      rows={3}
                      autoFocus
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                      placeholder={
                        newPostAnonymous
                          ? 'Có gì mới? (Đang bật chế độ ẩn danh...)'
                          : 'Có gì mới?'
                      }
                      className="w-full bg-transparent text-[15px] text-[#1E161B] dark:text-white placeholder:text-neutral-400 focus:outline-none resize-none leading-relaxed"
                    />

                    {/* Attached Image Preview */}
                    {newPostImageDataUrl && (
                      <div className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-white/5 max-h-72 flex items-center justify-center">
                        <img
                          src={newPostImageDataUrl}
                          alt="Ảnh đính kèm bài viết"
                          className="max-h-68 w-auto object-contain rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => setNewPostImageDataUrl(undefined)}
                          aria-label="Xóa ảnh đính kèm"
                          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Quick Feeling Picker (When user clicks Smile/Heart icon) */}
                    <AnimatePresence>
                      {isFeelingPickerOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-1.5 flex-wrap overflow-hidden py-1"
                        >
                          {QUICK_FEELING_TAGS.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                setNewPostContent((prev) =>
                                  prev ? `${prev} ${tag}` : tag
                                );
                                setIsFeelingPickerOpen(false);
                              }}
                              className="px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-white/10 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 cursor-pointer"
                            >
                              {tag}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* 6-Icon Attachment Toolbar matching Screenshot: Image, Sticker, GIF, Audio, Heart, More */}
                    <div className="flex items-center gap-4 pt-1 text-neutral-400">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      {/* 1. Image Upload */}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Đính kèm ảnh"
                        className="hover:text-[#1E161B] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        <ImageIcon className="w-5 h-5 stroke-[1.8]" />
                      </button>

                      {/* 2. Feeling / Sticker */}
                      <button
                        type="button"
                        onClick={() => setIsFeelingPickerOpen((prev) => !prev)}
                        aria-label="Chèn cảm xúc"
                        className="hover:text-[#1E161B] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        <Smile className="w-5 h-5 stroke-[1.8]" />
                      </button>

                      {/* 3. GIF Badge */}
                      <button
                        type="button"
                        onClick={() => setIsFeelingPickerOpen((prev) => !prev)}
                        aria-label="Chèn nhãn GIF"
                        className="px-1.5 py-0.5 rounded-md border border-current text-[10px] font-extrabold leading-none hover:text-[#1E161B] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        GIF
                      </button>

                      {/* 4. Audio / Music */}
                      <button
                        type="button"
                        onClick={() => {
                          setNewPostCategory('Tâm lý');
                          showToast('Đã gắn thẻ chủ đề Tâm lý & Thai giáo');
                        }}
                        aria-label="Gắn thẻ âm nhạc thai giáo"
                        className="hover:text-[#1E161B] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        <Music className="w-5 h-5 stroke-[1.8]" />
                      </button>

                      {/* 5. Heart */}
                      <button
                        type="button"
                        onClick={() =>
                          setNewPostContent((prev) => (prev ? `${prev} ❤️` : '❤️'))
                        }
                        aria-label="Thả tim"
                        className="hover:text-rose-500 cursor-pointer transition-colors"
                      >
                        <Heart className="w-5 h-5 stroke-[1.8]" />
                      </button>

                      {/* 6. More / Topic toggle */}
                      <button
                        type="button"
                        onClick={() => setIsTopicPickerOpen((prev) => !prev)}
                        aria-label="Mở danh sách chủ đề"
                        className="hover:text-[#1E161B] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        <MoreHorizontal className="w-5 h-5 stroke-[1.8]" />
                      </button>
                    </div>

                    {/* "Add to thread" row aligned with bottom ghost avatar */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => postTextareaRef.current?.focus()}
                        className="text-sm text-neutral-300 dark:text-neutral-500 hover:text-neutral-500 cursor-pointer"
                      >
                        Thêm vào thread
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Fixed Bar matching Screenshot: Left icons (Settings/Anonymous toggle) + Right rounded "Post" / "Đăng" pill */}
            <div className="px-4 sm:px-6 py-3.5 border-t border-neutral-100 dark:border-white/10 bg-white dark:bg-[#181015] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsTopicPickerOpen((prev) => !prev)}
                  title="Tùy chỉnh chủ đề"
                  className="w-9 h-9 rounded-xl border border-neutral-300 dark:border-white/20 text-neutral-500 dark:text-neutral-300 flex items-center justify-center cursor-pointer hover:text-[#1E161B] dark:hover:text-white"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setNewPostAnonymous((prev) => !prev)}
                  title={
                    newPostAnonymous
                      ? 'Đang bật chế độ ẩn danh'
                      : 'Chạm để bật chế độ ẩn danh'
                  }
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                    newPostAnonymous
                      ? 'bg-[#1E161B] text-white border-[#1E161B] dark:bg-[#F8A4B8] dark:text-[#1E161B]'
                      : 'border-neutral-300 dark:border-white/20 text-neutral-500 dark:text-neutral-300'
                  }`}
                >
                  <EyeOff className="w-4 h-4" />
                  <span>
                    {newPostAnonymous
                      ? 'Ẩn danh'
                      : 'Bất kỳ ai cũng có thể trả lời · Ẩn danh'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleCreatePost()}
                disabled={!canPublishThread}
                className={`min-h-[40px] px-6 rounded-full text-sm font-bold transition-all cursor-pointer ${
                  canPublishThread
                    ? 'bg-[#1E161B] text-white dark:bg-[#F8A4B8] dark:text-[#1E161B] shadow-sm active:scale-95'
                    : 'bg-neutral-200 dark:bg-white/10 text-neutral-400 cursor-not-allowed'
                }`}
              >
                Đăng
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
