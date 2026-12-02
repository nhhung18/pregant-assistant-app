import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getToolPath, parseToolSlug, TAB_PATHS } from '../routes';
import {
  Calendar,
  Scale,
  Droplet,
  Heart,
  ShieldAlert,
  History,
  Check,
  AlertTriangle,
  ArrowLeft,
  Plus,
  Share2,
  Pill,
  Baby,
  Stethoscope,
  Briefcase,
  Activity,
  Flame,
  GlassWater,
  HeartPulse,
  Trash2,
  Headphones,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import {
  DatingMethod,
  calcPregnancy,
  analyzeWeightGain,
  classifyOgtt,
  analyzePreeclampsia,
  PreeclampsiaRiskFactors,
} from '../utils/obstetricEngine';
import {
  DEFAULT_HOSPITAL_BAG,
  BABY_NAME_SUGGESTIONS,
  PRENATAL_EXERCISES,
  PODCAST_AND_MUSIC_TRACKS,
} from '../data/pregnancyData';
import { formatFullDate, getTodayISO } from '../utils/formatDate';
import { KickCounter } from './KickCounter';
import { ContractionTimer } from './ContractionTimer';
import { PodcastMusicTool } from './PodcastMusicTool';

type ToolKey =
  | 'kick_counter'
  | 'weight'
  | 'vitamins'
  | 'home_bp'
  | 'water'
  | 'dating'
  | 'ogtt'
  | 'preeclampsia'
  | 'contraction_timer'
  | 'hospital_bag'
  | 'doctor_questions'
  | 'exercises'
  | 'podcast_music'
  | 'baby_names';

const IOS_FILTER_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 32,
  mass: 0.72,
};

export const ToolsTab: React.FC = () => {
  const {
    profile,
    updateProfile,
    toolHistory,
    addToolHistory,
    activeSubModal,
    setActiveSubModal,
    setIsFullScreenDetailOpen,
    vitamins,
    checkupResults,
    addCheckupResult,
    waterCupsToday,
    addWaterCup,
    doctorQuestions,
    checkedBagItemIds,
    favoriteBabyNames,
    kickSessions,
    activeAudio,
  } = usePregnancyStore();

  const currentDating = usePregnancyDating();
  const todayISO = getTodayISO();
  const waterGlasses = waterCupsToday.dateISO === todayISO ? waterCupsToday.cups : 0;
  const waterGoal = 8;

  const { toolId } = useParams<{ toolId?: string }>();
  const navigate = useNavigate();

  const isDirectToolKey = (val: string | null): val is ToolKey =>
    Boolean(
      val &&
        [
          'kick_counter',
          'weight',
          'vitamins',
          'home_bp',
          'water',
          'dating',
          'ogtt',
          'preeclampsia',
          'contraction_timer',
          'hospital_bag',
          'doctor_questions',
          'exercises',
          'podcast_music',
          'baby_names',
        ].includes(val)
    );

  const selectedTool: ToolKey | null = parseToolSlug(toolId);

  const setSelectedTool = (tool: ToolKey | null) => {
    if (tool) {
      navigate(getToolPath(tool));
    } else {
      navigate(TAB_PATHS.tools);
    }
  };

  useEffect(() => {
    if (isDirectToolKey(activeSubModal)) {
      navigate(getToolPath(activeSubModal), { replace: true });
      setActiveSubModal(null);
    }
  }, [activeSubModal, setActiveSubModal, navigate]);

  useEffect(() => {
    setIsFullScreenDetailOpen(Boolean(selectedTool));
    if (!selectedTool) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTool(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      setIsFullScreenDetailOpen(false);
    };
  }, [selectedTool, setIsFullScreenDetailOpen]);

  // 1. State for Pregnancy Dating
  const [datingMethod, setDatingMethod] = useState<DatingMethod>(profile.datingMethod);
  const [datingDate, setDatingDate] = useState(profile.datingInputDate);
  const [ivfDay, setIvfDay] = useState<3 | 5>(profile.ivfDay);
  const [cycleLen, setCycleLen] = useState(profile.cycleLength || 28);
  const datingRes = calcPregnancy(datingDate, datingMethod, ivfDay, cycleLen);

  // 2. State for Weight Gain
  const [heightCm, setHeightCm] = useState(profile.heightCm || 158);
  const [preWeight, setPreWeight] = useState(profile.prePregnancyWeightKg || 50);
  const [currWeight, setCurrWeight] = useState(profile.currentWeightKg || 56);
  const [weightWeek, setWeightWeek] = useState(currentDating.weeks || 28);
  const weightRes = analyzeWeightGain(heightCm, preWeight, currWeight, weightWeek);

  // 3. State for OGTT 75g
  const [ogttUnit, setOgttUnit] = useState<'mmol' | 'mgdl'>('mmol');
  const [fastingVal, setFastingVal] = useState(4.7);
  const [oneHourVal, setOneHourVal] = useState(8.6);
  const [twoHourVal, setTwoHourVal] = useState(7.3);
  const ogttRes = classifyOgtt(fastingVal, oneHourVal, twoHourVal, ogttUnit);

  // 4. State for Preeclampsia Screening
  const [peFactors, setPeFactors] = useState<PreeclampsiaRiskFactors>({
    firstPregnancy: true,
    ageOver35: false,
    bmiOver30: false,
    familyHistoryPE: false,
    intervalOver10Years: false,
    twinPregnancy: false,
    previousPE: false,
    chronicHypertension: false,
    preExistingDiabetes: false,
    kidneyOrAutoimmune: false,
  });
  const peRes = analyzePreeclampsia(peFactors);
  const togglePeFactor = (key: keyof PreeclampsiaRiskFactors) => {
    setPeFactors((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // 5. State for Home Blood Pressure
  const [bpSystolic, setBpSystolic] = useState('115');
  const [bpDiastolic, setBpDiastolic] = useState('72');
  const [bpSavedMsg, setBpSavedMsg] = useState(false);

  // Recommended 2 tools at the top based on current gestational week
  const recommendedTopTools = useMemo(() => {
    const w = currentDating.weeks;
    if (w >= 36) {
      return [
        {
          id: 'kick_counter' as ToolKey,
          title: 'Đếm thai máy',
          desc: 'Theo dõi 10 cử động của bé trong 2 giờ mỗi ngày',
          buttonLabel: 'Bắt đầu đếm',
          icon: Heart,
        },
        {
          id: 'contraction_timer' as ToolKey,
          title: 'Đếm cơn co',
          desc: 'Theo dõi độ dài và khoảng cách giữa các cơn gò chuyển dạ',
          buttonLabel: 'Mở bộ đếm',
          icon: Activity,
        },
      ];
    }
    if (w >= 24 && w < 28) {
      return [
        {
          id: 'ogtt' as ToolKey,
          title: 'Đường huyết OGTT',
          desc: 'Tra cứu kết quả nghiệm pháp dung nạp đường huyết tuần 24–28',
          buttonLabel: 'Nhập chỉ số',
          icon: Droplet,
        },
        {
          id: 'weight' as ToolKey,
          title: 'Theo dõi tăng cân',
          desc: 'Đối chiếu mức tăng cân của mẹ theo từng tuần thai',
          buttonLabel: 'Kiểm tra ngay',
          icon: Scale,
        },
      ];
    }
    return [
      {
        id: 'kick_counter' as ToolKey,
        title: 'Đếm thai máy',
        desc: 'Theo dõi 10 cử động của bé trong 2 giờ mỗi ngày',
        buttonLabel: 'Bắt đầu đếm',
        icon: Heart,
      },
      {
        id: 'weight' as ToolKey,
        title: 'Theo dõi tăng cân',
        desc: 'Đối chiếu mức tăng cân của mẹ ở tuần hiện tại',
        buttonLabel: 'Kiểm tra ngay',
        icon: Scale,
      },
    ];
  }, [currentDating.weeks]);

  const latestBpCheckup = useMemo(() => {
    return (
      [...checkupResults]
        .filter((r) => r.bpSystolic && r.bpDiastolic)
        .sort((a, b) => b.dateISO.localeCompare(a.dateISO))[0] || null
    );
  }, [checkupResults]);

  const todayKickSessions = useMemo(
    () => kickSessions.filter((s) => s.dateISO === todayISO),
    [kickSessions, todayISO]
  );

  const compactGroups: {
    groupTitle: string;
    items: {
      id: ToolKey;
      name: string;
      desc: string;
      status: string;
      icon: React.ComponentType<{ className?: string }>;
    }[];
  }[] = [
    {
      groupTitle: 'Theo dõi hằng ngày',
      items: [
        {
          id: 'kick_counter',
          name: 'Đếm thai máy (thai đạp)',
          desc: 'Theo dõi 10 cử động của bé trong 2 giờ mỗi ngày',
          status:
            todayKickSessions.length > 0
              ? `${todayKickSessions.length} phiên hôm nay`
              : kickSessions.length > 0
                ? `${kickSessions.length} phiên đã lưu`
                : 'Chưa đếm hôm nay',
          icon: Heart,
        },
        {
          id: 'vitamins',
          name: 'Thuốc theo đơn',
          desc: 'Nhắc lịch uống thuốc và vi chất theo đơn bác sĩ kê',
          status:
            vitamins.length > 0
              ? `${vitamins.filter((v) => v.takenDates.includes(todayISO)).length}/${vitamins.length} mục hôm nay`
              : 'Chưa ghi đơn thuốc',
          icon: Pill,
        },
        {
          id: 'home_bp',
          name: 'Huyết áp tại nhà',
          desc: 'Ghi chỉ số tâm thu, tâm trương và cảnh báo sớm',
          status: latestBpCheckup
            ? `${latestBpCheckup.bpSystolic}/${latestBpCheckup.bpDiastolic} mmHg`
            : 'Chưa có số đo',
          icon: HeartPulse,
        },
        {
          id: 'water',
          name: 'Uống nước',
          desc: 'Đếm số cốc nước mỗi ngày để duy trì đủ nước ối',
          status: `${waterGlasses}/${waterGoal} cốc hôm nay`,
          icon: GlassWater,
        },
        {
          id: 'dating',
          name: 'Tuổi thai & dự sinh',
          desc: 'Tính theo kinh cuối, siêu âm quý 1 hoặc ngày chuyển phôi',
          status: `${currentDating.weeks} tuần ${currentDating.days} ngày`,
          icon: Calendar,
        },
      ],
    },
    {
      groupTitle: 'Xét nghiệm và sàng lọc',
      items: [
        {
          id: 'ogtt',
          name: 'Đường huyết OGTT 75g',
          desc: 'Đối chiếu 3 chỉ số đường huyết lúc đói, sau 1 giờ và 2 giờ',
          status: 'Tầm soát tuần 24–28',
          icon: Droplet,
        },
        {
          id: 'preeclampsia',
          name: 'Nguy cơ tiền sản giật',
          desc: 'Điểm kiểm tra các yếu tố tiền sử để trao đổi cùng bác sĩ',
          status: '10 yếu tố tiền sử',
          icon: ShieldAlert,
        },
      ],
    },
    {
      groupTitle: 'Chuẩn bị sinh',
      items: [
        {
          id: 'contraction_timer',
          name: 'Đếm cơn co tử cung',
          desc: 'Đo độ dài cơn gò và tần suất lặp lại trong 60 phút',
          status: 'Theo dõi chuyển dạ',
          icon: Activity,
        },
        {
          id: 'hospital_bag',
          name: 'Túi đồ đi sinh',
          desc: 'Danh sách đồ dùng cần chuẩn bị cho mẹ, bé và giấy tờ',
          status: `Đã soạn ${checkedBagItemIds.length}/${DEFAULT_HOSPITAL_BAG.length} món`,
          icon: Briefcase,
        },
      ],
    },
    {
      groupTitle: 'Tra cứu và khác',
      items: [
        {
          id: 'doctor_questions',
          name: 'Câu hỏi cho bác sĩ',
          desc: 'Lưu sẵn các thắc mắc tại nhà để hỏi trong buổi khám',
          status: `${doctorQuestions.filter((q) => !q.answered).length} câu chờ hỏi`,
          icon: Stethoscope,
        },
        {
          id: 'exercises',
          name: 'Bài tập nhẹ cho mẹ',
          desc: 'Các động tác thư giãn lưng, hông kèm đồng hồ bấm giờ',
          status: `${PRENATAL_EXERCISES.length} bài tập hướng dẫn`,
          icon: Flame,
        },
        {
          id: 'podcast_music',
          name: 'Podcast & Nhạc thư giãn',
          desc: 'Nghe podcast trò chuyện và nhạc thai giáo dịu nhẹ cho mẹ và bé',
          status: activeAudio?.isPlaying
            ? 'Đang phát'
            : `${PODCAST_AND_MUSIC_TRACKS.length} nội dung`,
          icon: Headphones,
        },
        {
          id: 'baby_names',
          name: 'Đặt tên cho bé',
          desc: 'Gợi ý tên hay kèm ý nghĩa đẹp cho bé trai và bé gái',
          status: `${favoriteBabyNames.length} tên yêu thích`,
          icon: Baby,
        },
      ],
    },
  ];

  return (
    <div className="space-y-5 pb-28">
      <AnimatePresence mode="wait" initial={false}>
        {!selectedTool ? (
          <motion.div
            key="tools-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="space-y-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <h1 className="text-xl font-extrabold text-[#4A3540]">Công cụ</h1>
              </div>
            </div>

            {/* Top Group: Nên dùng ở tuần {X} */}
            <div className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6170]">
                Nên dùng
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {recommendedTopTools.map((tool, index) => {
                  const Icon = tool.icon;
                  const isFirst = index === 0;
                  return (
                    <div
                      key={tool.id}
                      className="liquid-glass-card rounded-3xl p-4 flex flex-col justify-between gap-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-[#FCEEF2] text-[#D96B84] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-extrabold text-[#4A3540]">{tool.title}</h3>
                          <p className="text-sm text-[#7A6170] mt-0.5 leading-relaxed">
                            {tool.desc}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedTool(tool.id)}
                        className={`w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-xs font-bold flex items-center justify-center transition-all ${
                          isFirst
                            ? 'liquid-glass-btn-primary'
                            : 'liquid-glass-btn text-[#4A3540]'
                        }`}
                      >
                        {tool.buttonLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Medium-Sized Tool Groups (Shows full name, status, and main content clearly) */}
            {compactGroups.map((group) => (
              <div key={group.groupTitle} className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6170]">
                  {group.groupTitle}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedTool(item.id)}
                        className="liquid-glass-card min-h-[96px] p-3.5 sm:p-4 rounded-2xl flex items-start gap-3.5 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-2xl bg-[#FCEEF2] text-[#D96B84] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <p className="text-sm sm:text-base font-extrabold text-[#4A3540] leading-snug">
                              {item.name}
                            </p>
                            <span className="px-2 py-0.5 rounded-full bg-[#FCEEF2] text-[#D96B84] text-[10px] font-bold shrink-0">
                              {item.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#7A6170] leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Calculation History Box */}
            {toolHistory.length > 0 && (
              <div className="rounded-3xl liquid-glass-card p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#E8899E]" />
                  <h3 className="text-xs font-bold text-[#4A3540]">
                    Lịch sử tính toán gần đây của mẹ
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {toolHistory.slice(0, 6).map((h) => (
                    <div
                      key={h.id}
                      className="rounded-2xl liquid-glass-subcard p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#7A6170]">
                        <span className="font-semibold text-[#D96B84]">{h.toolName}</span>
                        <span className="tabular-nums">{formatFullDate(h.dateISO)}</span>
                      </div>
                      <p className="text-[#4A3540]">{h.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          /* FULL-SCREEN TOOL DETAIL VIEW */
          <motion.div
            key={`tool-${selectedTool}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 z-40 flex flex-col liquid-glass-canvas"
          >
            {/* Sticky header — giống NotificationsTab */}
            <div className="liquid-glass-bar border-b shrink-0">
              <div className="max-w-3xl mx-auto px-4 sm:px-6 h-15 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTool(null)}
                  aria-label="Quay lại danh sách công cụ"
                  className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#D96B84] cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-xl font-extrabold text-[#4A3540]">
                  {compactGroups.flatMap((g) => g.items).find((t) => t.id === selectedTool)?.name ?? ''}
                </h1>
              </div>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 pb-24 space-y-4">
              <div className="rounded-3xl liquid-glass-card p-5 sm:p-6 space-y-5">
                {/* 1. KICK COUNTER */}
                {selectedTool === 'kick_counter' && <KickCounter />}

                {/* 2. CONTRACTION TIMER */}
                {selectedTool === 'contraction_timer' && <ContractionTimer />}

                {/* PODCAST & MUSIC */}
                {selectedTool === 'podcast_music' && <PodcastMusicTool />}

                {/* 3. WEIGHT GAIN */}
                {selectedTool === 'weight' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          Chiều cao (cm)
                        </label>
                        <input
                          type="number"
                          value={heightCm}
                          onChange={(e) => setHeightCm(Number(e.target.value) || 158)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          Cân trước bầu (kg)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={preWeight}
                          onChange={(e) => setPreWeight(Number(e.target.value) || 50)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          Cân hiện tại (kg)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={currWeight}
                          onChange={(e) => setCurrWeight(Number(e.target.value) || 56)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          Tuần thai
                        </label>
                        <input
                          type="number"
                          min={4}
                          max={42}
                          value={weightWeek}
                          onChange={(e) => setWeightWeek(Number(e.target.value) || 28)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="rounded-3xl liquid-glass-subcard p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm text-[#7A6170]">
                            BMI trước bầu: <strong className="tabular-nums">{weightRes.bmi}</strong> ·{' '}
                            {weightRes.bmiLabel}
                          </p>
                          <h3 className="text-base font-bold text-[#4A3540] mt-0.5">
                            {weightRes.statusTitle} (Đã tăng{' '}
                            <span className="text-[#D96B84] tabular-nums">
                              {weightRes.actualGain >= 0
                                ? `+${weightRes.actualGain}`
                                : weightRes.actualGain}{' '}
                              kg
                            </span>
                            )
                          </h3>
                        </div>
                        <div className="text-right text-xs">
                          <span className="text-[#7A6170]">Tham khảo tuần {weightWeek}:</span>
                          <p className="font-bold text-emerald-700 tabular-nums">
                            +{weightRes.expectedMinAtWeek} đến +{weightRes.expectedMaxAtWeek} kg
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-[#4A3540] leading-relaxed">
                        {weightRes.friendlyAdvice}
                      </p>
                      <p className="text-[11px] text-[#7A6170]">Đang chờ bác sĩ duyệt</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateProfile({
                          heightCm,
                          prePregnancyWeightKg: preWeight,
                          currentWeightKg: currWeight,
                        });
                        addToolHistory(
                          'Theo dõi tăng cân',
                          `Tuần ${weightWeek}: Tăng +${weightRes.actualGain} kg (${weightRes.statusTitle})`
                        );
                      }}
                      className="min-h-[44px] px-6 rounded-2xl liquid-glass-btn-primary text-xs font-bold cursor-pointer"
                    >
                      Lưu chỉ số cân nặng của mẹ
                    </button>
                  </div>
                )}

                {/* 4. THUỐC THEO ĐƠN (renamed from Lịch uống Vitamin & Thuốc bổ) */}
                {selectedTool === 'vitamins' && <PrescriptionMedicineView />}

                {/* 5. HUYẾT ÁP TẠI NHÀ */}
                {selectedTool === 'home_bp' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-semibold text-[#7A6170] block mb-1">
                          Huyết áp tâm thu (mmHg)
                        </label>
                        <input
                          type="number"
                          value={bpSystolic}
                          onChange={(e) => setBpSystolic(e.target.value)}
                          className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold text-[#4A3540]"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-[#7A6170] block mb-1">
                          Huyết áp tâm trương (mmHg)
                        </label>
                        <input
                          type="number"
                          value={bpDiastolic}
                          onChange={(e) => setBpDiastolic(e.target.value)}
                          className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold text-[#4A3540]"
                        />
                      </div>
                    </div>

                    {/* TODO: cần bác sĩ duyệt ngưỡng cảnh báo huyết áp 140/90 */}
                    {(Number(bpSystolic) >= 140 || Number(bpDiastolic) >= 90) && (
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-400 text-xs text-amber-950 font-semibold">
                        Huyết áp từ 140/90 mmHg trở lên — mẹ nên nghỉ ngơi, đo lại sau 15 phút và liên hệ bác sĩ nếu vẫn cao hoặc kèm đau đầu, hoa mắt.
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const sys = Number(bpSystolic);
                        const dia = Number(bpDiastolic);
                        if (!sys || !dia) return;
                        addCheckupResult({
                          dateISO: todayISO,
                          gaWeeks: currentDating.weeks,
                          gaDays: currentDating.days,
                          place: 'Đo tại nhà',
                          bpSystolic: sys,
                          bpDiastolic: dia,
                          doctorAdvice: '',
                          source: 'manual',
                          confirmedByMom: true,
                        });
                        addToolHistory('Huyết áp tại nhà', `${sys}/${dia} mmHg`);
                        setBpSavedMsg(true);
                        setTimeout(() => setBpSavedMsg(false), 2500);
                      }}
                      className="liquid-glass-btn-primary min-h-[44px] px-5 py-2.5 rounded-2xl text-xs font-bold"
                    >
                      Lưu huyết áp hôm nay
                    </button>

                    {bpSavedMsg && (
                      <p className="text-sm font-semibold text-emerald-700">
                        Đã lưu số đo huyết áp vào hồ sơ theo dõi của mẹ.
                      </p>
                    )}
                  </div>
                )}

                {/* 6. UỐNG NƯỚC */}
                {selectedTool === 'water' && (
                  <div className="space-y-4">
                    <div className="liquid-glass-subcard rounded-3xl p-6 text-center space-y-4">
                      <p className="text-3xl font-extrabold text-[#4A3540]">
                        {waterGlasses} / {waterGoal} cốc
                      </p>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => addWaterCup(-1)}
                          className="liquid-glass-btn min-h-[44px] px-5 rounded-2xl text-sm font-bold text-[#4A3540]"
                        >
                          - 1 cốc
                        </button>
                        <button
                          type="button"
                          onClick={() => addWaterCup(1)}
                          className="liquid-glass-btn-primary min-h-[44px] px-5 rounded-2xl text-sm font-bold"
                        >
                          + Thêm 1 cốc
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. DATING TOOL */}
                {selectedTool === 'dating' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl liquid-glass-subcard">
                      {[
                        { id: 'lmp', label: 'Kinh cuối' },
                        { id: 'edd', label: 'Siêu âm quý 1 / Dự sinh' },
                        { id: 'ivf', label: 'Chuyển phôi IVF' },
                      ].map((m) => {
                        const active = datingMethod === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDatingMethod(m.id as DatingMethod)}
                            className={`relative min-h-[44px] px-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                              active ? 'text-[#C95B75] font-bold' : 'text-[#6E5563]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="tools-dating-method-pill"
                                transition={IOS_FILTER_SPRING}
                                className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                              />
                            )}
                            <span className="relative z-10">{m.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold mb-1.5 text-[#4A3540]">
                          {datingMethod === 'lmp'
                            ? 'Ngày đầu kỳ kinh cuối'
                            : datingMethod === 'edd'
                            ? 'Ngày dự sinh bác sĩ ghi (siêu âm quý 1)'
                            : 'Ngày chuyển phôi IVF'}
                        </label>
                        <input
                          type="date"
                          value={datingDate}
                          onChange={(e) => setDatingDate(e.target.value)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-4 text-sm"
                        />
                      </div>

                      {datingMethod === 'lmp' && (
                        <div>
                          <label className="block text-sm font-semibold mb-1.5 text-[#4A3540]">
                            Chu kỳ kinh trung bình (ngày)
                          </label>
                          <input
                            type="number"
                            min={21}
                            max={40}
                            value={cycleLen}
                            onChange={(e) => setCycleLen(Number(e.target.value) || 28)}
                            className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-4 text-sm tabular-nums"
                          />
                        </div>
                      )}

                      {datingMethod === 'ivf' && (
                        <div>
                          <label className="block text-sm font-semibold mb-1.5 text-[#4A3540]">
                            Tuổi phôi
                          </label>
                          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl liquid-glass-subcard">
                            {[3, 5].map((d) => {
                              const active = ivfDay === d;
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setIvfDay(d as 3 | 5)}
                                  className={`relative min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                                    active ? 'text-[#C95B75] font-bold' : 'text-[#6E5563]'
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="tools-ivf-day-pill"
                                      transition={IOS_FILTER_SPRING}
                                      className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                                    />
                                  )}
                                  <span className="relative z-10">Phôi ngày {d}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="rounded-3xl liquid-glass-subcard p-5 space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-[#7A6170]">Tuổi thai hôm nay</p>
                          <p className="text-lg font-bold text-[#D96B84] tabular-nums">
                            {datingRes.weeks} tuần {datingRes.days} ngày
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-[#7A6170]">Ngày dự kiến sinh</p>
                          <p className="text-lg font-bold text-[#4A3540] tabular-nums">
                            {formatFullDate(datingRes.eddDate)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-[#7A6170]">Đếm ngược</p>
                          <p className="text-lg font-bold text-emerald-700 tabular-nums">
                            Còn {datingRes.remainingDays} ngày
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateProfile({
                          datingMethod,
                          datingInputDate: datingDate,
                          ivfDay,
                          cycleLength: cycleLen,
                        });
                        addToolHistory(
                          'Tuổi thai & dự sinh',
                          `${datingRes.weeks} tuần ${datingRes.days} ngày · Dự sinh ${formatFullDate(
                            datingRes.eddDate
                          )}`
                        );
                      }}
                      className="min-h-[44px] px-6 rounded-2xl liquid-glass-btn-primary text-xs font-bold cursor-pointer"
                    >
                      Cập nhật vào hồ sơ thai kỳ của mẹ
                    </button>
                  </div>
                )}

                {/* 8. OGTT 75G */}
                {selectedTool === 'ogtt' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-end flex-wrap gap-2">
                      <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass-subcard">
                        {[
                          { id: 'mmol', label: 'mmol/L' },
                          { id: 'mgdl', label: 'mg/dL' },
                        ].map((u) => {
                          const active = ogttUnit === u.id;
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => setOgttUnit(u.id as 'mmol' | 'mgdl')}
                              className={`relative min-h-[44px] px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                                active ? 'text-[#C95B75] font-bold' : 'text-[#6E5563]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="tools-ogtt-unit-pill"
                                  transition={IOS_FILTER_SPRING}
                                  className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                                />
                              )}
                              <span className="relative z-10">{u.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          1. Lúc đói (&lt; {ogttUnit === 'mmol' ? '5.1' : '92'})
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={fastingVal}
                          onChange={(e) => setFastingVal(Number(e.target.value) || 0)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          2. Sau 1 giờ (&lt; {ogttUnit === 'mmol' ? '10.0' : '180'})
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={oneHourVal}
                          onChange={(e) => setOneHourVal(Number(e.target.value) || 0)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold mb-1 text-[#4A3540]">
                          3. Sau 2 giờ (&lt; {ogttUnit === 'mmol' ? '8.5' : '153'})
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={twoHourVal}
                          onChange={(e) => setTwoHourVal(Number(e.target.value) || 0)}
                          className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div
                      className={`rounded-3xl p-5 space-y-3 border ${
                        ogttRes.isGdm
                          ? 'bg-amber-50/90 border-amber-400'
                          : 'bg-emerald-50/90 border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {ogttRes.isGdm ? (
                          <AlertTriangle className="w-5 h-5 text-amber-700" />
                        ) : (
                          <Check className="w-5 h-5 text-emerald-700" />
                        )}
                        <h3 className="text-base font-bold text-[#4A3540]">{ogttRes.headline}</h3>
                      </div>
                      <p className="text-sm text-[#4A3540] leading-relaxed">
                        {ogttRes.friendlyExplanation}
                      </p>
                      <p className="text-[11px] text-[#7A6170]">Đang chờ bác sĩ duyệt</p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        addToolHistory(
                          'Đường huyết OGTT',
                          `${ogttRes.fastingValue} - ${ogttRes.oneHourValue} - ${ogttRes.twoHourValue} mmol/L (${ogttRes.headline})`
                        )
                      }
                      className="min-h-[44px] px-6 rounded-2xl liquid-glass-btn-primary text-xs font-bold cursor-pointer"
                    >
                      Lưu kết quả OGTT vào lịch sử
                    </button>
                  </div>
                )}

                {/* 9. PREECLAMPSIA */}
                {selectedTool === 'preeclampsia' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        { key: 'firstPregnancy', label: 'Mang thai lần đầu (Con so)' },
                        { key: 'ageOver35', label: 'Tuổi mẹ từ 35 tuổi trở lên' },
                        { key: 'bmiOver30', label: 'BMI trước khi mang thai ≥ 30' },
                        { key: 'familyHistoryPE', label: 'Mẹ ruột hoặc chị em gái từng bị tiền sản giật' },
                        { key: 'intervalOver10Years', label: 'Cách lần sinh con trước trên 10 năm' },
                        { key: 'twinPregnancy', label: 'Đang mang song thai / đa thai' },
                        { key: 'previousPE', label: 'Từng bị tiền sản giật ở lần mang thai trước' },
                        { key: 'chronicHypertension', label: 'Có huyết áp cao từ trước khi mang thai' },
                        { key: 'preExistingDiabetes', label: 'Có tiểu đường từ trước khi mang thai' },
                        { key: 'kidneyOrAutoimmune', label: 'Có bệnh lý thận hoặc bệnh tự miễn' },
                      ].map((item) => {
                        const checked = peFactors[item.key as keyof PreeclampsiaRiskFactors];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => togglePeFactor(item.key as keyof PreeclampsiaRiskFactors)}
                            className={`min-h-[44px] rounded-2xl p-3 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              checked ? 'liquid-glass-active-pill' : 'liquid-glass-btn'
                            }`}
                          >
                            <span className="text-xs font-medium text-[#4A3540]">{item.label}</span>
                            <div
                              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                checked ? 'bg-[#D96B84] text-white' : 'border border-[#7A6170]/40'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-3xl liquid-glass-subcard p-5 space-y-3">
                      <h3 className="text-base font-bold text-[#D96B84]">{peRes.headline}</h3>
                      <p className="text-sm text-[#4A3540] leading-relaxed">
                        {peRes.friendlyMessage}
                      </p>
                      <ul className="space-y-1 text-sm text-[#4A3540] list-disc list-inside">
                        {peRes.actionChecklist.map((act, i) => (
                          <li key={i}>{act}</li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-[#7A6170]">Đang chờ bác sĩ duyệt</p>
                    </div>
                  </div>
                )}

                {/* 10. BABY NAMES */}
                {selectedTool === 'baby_names' && <BabyNamesDedicatedView />}

                {/* 11. DOCTOR QUESTIONS */}
                {selectedTool === 'doctor_questions' && <DoctorQuestionsDedicatedView />}

                {/* 12. HOSPITAL BAG */}
                {selectedTool === 'hospital_bag' && <HospitalBagDedicatedView />}

                {/* 13. EXERCISES */}
                {selectedTool === 'exercises' && <ExercisesDedicatedView />}
              </div>
              </div>{/* end max-w container */}
            </div>{/* end scrollable */}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* =========================================================
   THUỐC THEO ĐƠN (NO SUGGESTED DRUG NAMES OR DOSES - Phase 1.9)
   ========================================================= */
const PrescriptionMedicineView: React.FC = () => {
  const { vitamins, toggleVitaminTakenToday, addVitamin, deleteVitamin } = usePregnancyStore();

  const [newName, setNewName] = useState('');
  const [newDose, setNewDose] = useState('');
  const [newTime, setNewTime] = useState('08:00');

  const todayISO = getTodayISO();

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addVitamin(newName.trim(), newDose.trim(), newTime);
    setNewName('');
    setNewDose('');
  };

  return (
    <div className="space-y-5">
      {vitamins.length === 0 ? (
        <div className="p-4 rounded-2xl bg-white/55 text-sm text-[#7A6170]">
          Chưa có thuốc theo đơn nào được ghi. Mẹ hãy thêm thuốc theo đơn bác sĩ kê ở khung bên dưới.
        </div>
      ) : (
        <div className="space-y-2.5">
          {vitamins.map((v) => {
            const isTaken = v.takenDates.includes(todayISO);
            return (
              <div
                key={v.id}
                className={`w-full rounded-2xl p-3.5 flex items-center justify-between gap-2 transition-all ${
                  isTaken ? 'bg-emerald-50 border border-emerald-300' : 'liquid-glass-subcard'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#4A3540] truncate">{v.name}</span>
                    <span className="text-sm text-[#D96B84] font-semibold tabular-nums">
                      · {v.timeStr}
                    </span>
                  </div>
                  {v.dosageNote && (
                    <p className="text-sm text-[#7A6170] mt-0.5">{v.dosageNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleVitaminTakenToday(v.id, todayISO)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
                      isTaken
                        ? 'bg-emerald-600 text-white'
                        : 'liquid-glass-btn text-[#4A3540]'
                    }`}
                  >
                    {isTaken ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã uống</span>
                      </>
                    ) : (
                      <span>Đánh dấu</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteVitamin(v.id)}
                    aria-label="Xóa thuốc này"
                    className="min-h-[44px] min-w-[44px] rounded-xl text-[#7A6170] hover:text-[#B23B3B] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleAdd} className="rounded-2xl liquid-glass-subcard p-4 space-y-3">
        <p className="text-xs font-bold text-[#4A3540]">Thêm thuốc bác sĩ kê</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nhập tên trên đơn của bác sĩ"
            className="min-h-[44px] rounded-xl liquid-glass-input px-3 text-sm text-[#4A3540]"
          />
          <input
            type="text"
            value={newDose}
            onChange={(e) => setNewDose(e.target.value)}
            placeholder="Ghi chú cách uống bác sĩ dặn"
            className="min-h-[44px] rounded-xl liquid-glass-input px-3 text-sm text-[#4A3540]"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="flex-1 min-h-[44px] rounded-xl liquid-glass-input px-2 text-sm text-[#4A3540]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl liquid-glass-btn-primary text-xs font-bold cursor-pointer"
            >
              Thêm
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

/* =========================================================
   DEDICATED BABY NAMES VIEW
   ========================================================= */
const BabyNamesDedicatedView: React.FC = () => {
  const favoriteBabyNames = usePregnancyStore((s) => s.favoriteBabyNames);
  const toggleFavoriteBabyName = usePregnancyStore((s) => s.toggleFavoriteBabyName);
  const [filterGender, setFilterGender] = useState<'all' | 'girl' | 'boy' | 'unisex'>('all');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const filtered = BABY_NAME_SUGGESTIONS.filter(
    (item) => filterGender === 'all' || item.gender === filterGender
  );

  const handleShareList = () => {
    const text = `Danh sách tên đẹp cho bé yêu của gia đình mình: ${
      favoriteBabyNames.join(', ') || 'Chưa chọn tên'
    }`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-end flex-wrap gap-2">
        <button
          type="button"
          onClick={handleShareList}
          className="min-h-[44px] px-3.5 rounded-2xl liquid-glass-btn text-[#C95B75] text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{copiedMsg ? 'Đã sao chép!' : 'Chia sẻ với người thân'}</span>
        </button>
      </div>

      <div className="flex items-center gap-1 p-1.5 rounded-2xl liquid-glass-subcard overflow-x-auto max-w-full">
        {[
          { id: 'all', label: 'Tất cả' },
          { id: 'girl', label: 'Bé gái' },
          { id: 'boy', label: 'Bé trai' },
          { id: 'unisex', label: 'Cả hai' },
        ].map((g) => {
          const active = filterGender === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setFilterGender(g.id as typeof filterGender)}
              className={`relative shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active ? 'text-[#C95B75] font-bold' : 'text-[#6E5563]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tools-baby-gender-pill"
                  transition={IOS_FILTER_SPRING}
                  className="absolute inset-0 rounded-xl liquid-glass-active-pill"
                />
              )}
              <span className="relative z-10">{g.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map((item) => {
          const isFav = favoriteBabyNames.includes(item.name);
          return (
            <div
              key={item.id}
              className="rounded-2xl liquid-glass-subcard p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#4A3540]">{item.name}</span>
                  <span className="text-sm text-[#7A6170]">
                    · {item.gender === 'girl' ? 'Bé gái' : item.gender === 'boy' ? 'Bé trai' : 'Cả hai'}
                  </span>
                </div>
                <p className="text-sm text-[#7A6170] mt-0.5">{item.meaning}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleFavoriteBabyName(item.name)}
                className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                  isFav ? 'liquid-glass-btn-primary text-white' : 'liquid-glass-btn text-[#7A6170]'
                }`}
                aria-label="Yêu thích"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-white' : ''}`} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================
   DEDICATED DOCTOR QUESTIONS VIEW
   ========================================================= */
const DoctorQuestionsDedicatedView: React.FC = () => {
  const doctorQuestions = usePregnancyStore((s) => s.doctorQuestions);
  const addDoctorQuestion = usePregnancyStore((s) => s.addDoctorQuestion);
  const toggleDoctorQuestion = usePregnancyStore((s) => s.toggleDoctorQuestion);

  const [qText, setQText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim()) return;
    addDoctorQuestion(qText.trim());
    setQText('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={qText}
          onChange={(e) => setQText(e.target.value)}
          placeholder="Nhập câu hỏi mẹ muốn hỏi bác sĩ..."
          className="flex-1 min-h-[44px] rounded-2xl liquid-glass-input px-4 text-sm text-[#4A3540]"
        />
        <button
          type="submit"
          className="min-h-[44px] px-4 rounded-2xl liquid-glass-btn-primary text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {doctorQuestions.map((q) => (
          <button
            key={q.id}
            type="button"
            onClick={() => toggleDoctorQuestion(q.id)}
            className={`w-full min-h-[44px] rounded-2xl p-3.5 text-left flex items-start justify-between gap-3 transition-all cursor-pointer ${
              q.answered ? 'bg-emerald-50 border border-emerald-300' : 'liquid-glass-btn'
            }`}
          >
            <div>
              <p
                className={`text-sm font-semibold ${
                  q.answered ? 'line-through text-[#7A6170]' : 'text-[#4A3540]'
                }`}
              >
                {q.question}
              </p>
              {q.answerNote && (
                <p className="text-[11px] text-emerald-700 font-medium mt-1">{q.answerNote}</p>
              )}
            </div>
            <span className="text-[11px] font-semibold text-[#7A6170] shrink-0">
              {q.answered ? 'Đã hỏi ✓' : 'Chưa hỏi'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* =========================================================
   DEDICATED HOSPITAL BAG VIEW
   ========================================================= */
const HospitalBagDedicatedView: React.FC = () => {
  const checkedBagItemIds = usePregnancyStore((s) => s.checkedBagItemIds);
  const toggleBagItem = usePregnancyStore((s) => s.toggleBagItem);

  const progress = Math.round((checkedBagItemIds.length / DEFAULT_HOSPITAL_BAG.length) * 100);

  return (
    <div className="space-y-5">
      <div className="w-full h-2.5 rounded-full liquid-glass-subcard overflow-hidden">
        <div className="h-full bg-[#E8899E] transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {DEFAULT_HOSPITAL_BAG.map((item) => {
          const checked = checkedBagItemIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleBagItem(item.id)}
              className={`w-full min-h-[44px] rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                checked ? 'bg-emerald-50 border border-emerald-300' : 'liquid-glass-btn'
              }`}
            >
              <div>
                <p className="text-xs font-bold text-[#4A3540]">{item.name}</p>
                <p className="text-[11px] text-[#7A6170]">
                  {item.group} · Số lượng: {item.quantity}
                </p>
              </div>
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                  checked ? 'bg-emerald-600 text-white' : 'border border-[#7A6170]/40'
                }`}
              >
                {checked && <Check className="w-3.5 h-3.5" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================
   DEDICATED EXERCISES VIEW
   ========================================================= */
const ExercisesDedicatedView: React.FC = () => {
  const [selectedId, setSelectedId] = useState(PRENATAL_EXERCISES[0].id);
  const [secondsLeft, setSecondsLeft] = useState(PRENATAL_EXERCISES[0].durationSeconds);
  const [running, setRunning] = useState(false);

  const activeEx =
    PRENATAL_EXERCISES.find((e) => e.id === selectedId) || PRENATAL_EXERCISES[0];

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-3xl liquid-glass-subcard">
        {PRENATAL_EXERCISES.map((ex) => {
          const active = selectedId === ex.id;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                setSelectedId(ex.id);
                setSecondsLeft(ex.durationSeconds);
                setRunning(false);
              }}
              className={`relative min-h-[44px] rounded-2xl p-3 text-left transition-colors cursor-pointer ${
                active ? 'text-[#C95B75]' : 'text-[#6E5563]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tools-exercise-pill"
                  transition={IOS_FILTER_SPRING}
                  className="absolute inset-0 rounded-2xl liquid-glass-active-pill"
                />
              )}
              <span className="relative z-10 text-xl block">{ex.emoji}</span>
              <p className="relative z-10 text-xs font-bold text-[#4A3540] mt-1 line-clamp-2">
                {ex.title}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-3xl liquid-glass-subcard p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-[#4A3540]">{activeEx.title}</p>
            <p className="text-sm text-[#7A6170]">{activeEx.trimesterText}</p>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-[#D96B84] tabular-nums">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </div>
        </div>

        <p className="text-sm text-[#7A6170]">{activeEx.benefits}</p>

        <ol className="space-y-1.5 text-sm text-[#4A3540] list-decimal list-inside">
          {activeEx.steps.map((st, i) => (
            <li key={i}>{st}</li>
          ))}
        </ol>

        <p className="text-[11px] text-[#7A6170]">Đang chờ bác sĩ duyệt</p>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setRunning(!running)}
            className="flex-1 min-h-[44px] rounded-2xl liquid-glass-btn-primary font-bold text-xs cursor-pointer"
          >
            {running ? 'Tạm dừng bộ đếm' : 'Bắt đầu tập'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(activeEx.durationSeconds);
            }}
            className="min-h-[44px] px-4 rounded-2xl liquid-glass-btn text-xs font-bold text-[#7A6170] cursor-pointer"
          >
            Đặt lại
          </button>
        </div>
      </div>
    </div>
  );
};
