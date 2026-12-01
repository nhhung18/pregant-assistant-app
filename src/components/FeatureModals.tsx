import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  Check,
  Plus,
  Share2,
  QrCode,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import {
  DEFAULT_HOSPITAL_BAG,
  BABY_NAME_SUGGESTIONS,
  PRENATAL_EXERCISES,
} from '../data/pregnancyData';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { formatFullDate, getTodayISO } from '../utils/formatDate';
import { KickCounter } from './KickCounter';
import { ContractionTimer } from './ContractionTimer';

export const FeatureModals: React.FC = () => {
  const activeSubModal = usePregnancyStore((s) => s.activeSubModal);
  const setActiveSubModal = usePregnancyStore((s) => s.setActiveSubModal);

  const visibleModal = activeSubModal === 'qr_connect' ? 'qr_connect' : null;

  return (
    <AnimatePresence>
      {visibleModal && (
        <motion.div
          key="feature-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center liquid-glass-backdrop p-0 sm:p-4 overflow-y-auto"
        >
          <motion.div
            key={visibleModal}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.75 }}
            className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl liquid-glass-modal p-5 sm:p-7 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setActiveSubModal(null)}
                aria-label="Đóng cửa sổ"
                className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#7A6170]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {visibleModal === 'qr_connect' && <QrConnectModalContent />}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const VitaminsModalContent: React.FC = () => {
  const vitamins = usePregnancyStore((s) => s.vitamins);
  const toggleVitaminTakenToday = usePregnancyStore((s) => s.toggleVitaminTakenToday);
  const addVitamin = usePregnancyStore((s) => s.addVitamin);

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
      <div>
        <h3 className="text-lg font-bold text-[#4A3540]">Thuốc theo đơn</h3>
        <p className="text-xs text-[#7A6170]">
          Mẹ tự ghi lại thuốc hoặc vi chất đã được bác sĩ kê đơn để nhắc giờ uống hằng ngày.
        </p>
      </div>

      <div className="space-y-2.5">
        {vitamins.map((v) => {
          const isTaken = v.takenDates.includes(todayISO);
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => toggleVitaminTakenToday(v.id, todayISO)}
              className={`w-full min-h-[44px] rounded-2xl p-4 text-left flex items-center justify-between transition-all cursor-pointer ${
                isTaken ? 'bg-emerald-50 border border-emerald-300' : 'liquid-glass-btn'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#4A3540]">{v.name}</span>
                  <span className="text-xs text-[#D96B84] font-semibold tabular-nums">
                    · {v.timeStr}
                  </span>
                </div>
                {v.dosageNote && (
                  <p className="text-xs text-[#7A6170] mt-0.5">{v.dosageNote}</p>
                )}
              </div>
              <div
                className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 ${
                  isTaken ? 'bg-emerald-600 text-white' : 'liquid-glass-subcard text-[#7A6170]'
                }`}
              >
                {isTaken ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Đã uống hôm nay</span>
                  </>
                ) : (
                  <span>Đánh dấu đã uống</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="rounded-2xl liquid-glass-subcard p-4 space-y-3">
        <p className="text-xs font-bold text-[#4A3540]">Thêm thuốc bác sĩ kê</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nhập tên trên đơn"
            className="min-h-[44px] rounded-xl liquid-glass-input px-3 text-xs"
          />
          <input
            type="text"
            value={newDose}
            onChange={(e) => setNewDose(e.target.value)}
            placeholder="Ghi chú cách uống"
            className="min-h-[44px] rounded-xl liquid-glass-input px-3 text-xs"
          />
          <div className="flex gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="flex-1 min-h-[44px] rounded-xl liquid-glass-input px-2 text-xs"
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

const BabyNamesModalContent: React.FC = () => {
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
      <div>
        <h3 className="text-lg font-bold text-[#4A3540]">Đặt tên cho bé</h3>
        <p className="text-xs text-[#7A6170]">
          Đã lưu {favoriteBabyNames.length} tên yêu thích
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass-subcard overflow-x-auto max-w-full">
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
                className={`relative shrink-0 min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-[#C95B75] font-bold liquid-glass-active-pill' : 'text-[#6E5563]'
                }`}
              >
                <span className="relative z-10">{g.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleShareList}
          className="min-h-[44px] px-3.5 rounded-xl liquid-glass-btn text-[#C95B75] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{copiedMsg ? 'Đã sao chép!' : 'Chia sẻ'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {filtered.map((item) => {
          const isFav = favoriteBabyNames.includes(item.name);
          return (
            <div
              key={item.id}
              className="rounded-2xl liquid-glass-subcard p-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#4A3540]">{item.name}</span>
                  <span className="text-xs text-[#7A6170]">
                    · {item.gender === 'girl' ? 'Bé gái' : item.gender === 'boy' ? 'Bé trai' : 'Cả hai'}
                  </span>
                </div>
                <p className="text-xs text-[#7A6170] mt-0.5">{item.meaning}</p>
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

const DoctorQuestionsModalContent: React.FC = () => {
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
      <div>
        <h3 className="text-lg font-bold text-[#4A3540]">Câu hỏi cho bác sĩ</h3>
        <p className="text-xs text-[#7A6170]">
          Ghi sẵn tại nhà để khi vào phòng khám mẹ không bị quên
        </p>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={qText}
          onChange={(e) => setQText(e.target.value)}
          placeholder="Nhập câu hỏi mẹ muốn hỏi bác sĩ..."
          className="flex-1 min-h-[44px] rounded-2xl liquid-glass-input px-4 text-xs text-[#4A3540]"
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
                className={`text-xs font-semibold ${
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

const HospitalBagModalContent: React.FC = () => {
  const checkedBagItemIds = usePregnancyStore((s) => s.checkedBagItemIds);
  const toggleBagItem = usePregnancyStore((s) => s.toggleBagItem);

  const progress = Math.round((checkedBagItemIds.length / DEFAULT_HOSPITAL_BAG.length) * 100);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-[#4A3540]">Túi đồ đi sinh</h3>
        <p className="text-xs text-[#7A6170]">
          Nên xếp sẵn vào giỏ từ tuần 35 — Đã chuẩn bị {checkedBagItemIds.length}/
          {DEFAULT_HOSPITAL_BAG.length} món ({progress}%)
        </p>
      </div>

      <div className="w-full h-2.5 rounded-full liquid-glass-subcard overflow-hidden">
        <div className="h-full bg-[#E8899E] transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="space-y-2">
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

const ExercisesModalContent: React.FC = () => {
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
      <div>
        <h3 className="text-lg font-bold text-[#4A3540]">Bài tập nhẹ cho mẹ bầu</h3>
        <p className="text-xs text-[#7A6170]">
          Vận động nhẹ nhàng giúp thư giãn lưng và hông
        </p>
      </div>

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
                active ? 'liquid-glass-active-pill text-[#C95B75]' : 'text-[#6E5563]'
              }`}
            >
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
            <p className="text-xs text-[#7A6170]">{activeEx.trimesterText}</p>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-[#D96B84] tabular-nums">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </div>
        </div>

        <p className="text-xs text-[#7A6170]">{activeEx.benefits}</p>

        <ol className="space-y-1.5 text-xs text-[#4A3540] list-decimal list-inside">
          {activeEx.steps.map((st, i) => (
            <li key={i}>{st}</li>
          ))}
        </ol>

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

const QrConnectModalContent: React.FC = () => {
  const profile = usePregnancyStore((s) => s.profile);
  const kickSessions = usePregnancyStore((s) => s.kickSessions);
  const dating = usePregnancyDating();

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-[#4A3540]">Kết nối Bác sĩ / Phòng khám</h3>
        <p className="text-xs text-[#7A6170]">
          Mã QR tóm tắt tuổi thai, PARA và lịch sử đếm thai máy của mẹ
        </p>
      </div>

      <div className="rounded-3xl liquid-glass-subcard p-6 text-center space-y-3">
        <div className="w-44 h-44 mx-auto rounded-2xl liquid-glass-card p-4 flex flex-col items-center justify-center">
          <QrCode className="w-32 h-32 text-[#4A3540]" />
        </div>
        <div>
          <p className="text-sm font-bold text-[#4A3540]">
            Thai phụ: {profile.momName || 'Mẹ bầu'}{' '}
            {profile.birthYear ? `(${profile.birthYear})` : ''}
          </p>
          <p className="text-xs text-[#D96B84] font-semibold">
            Tuổi thai: {dating.weeks} tuần {dating.days} ngày · Dự sinh:{' '}
            {formatFullDate(dating.eddDate)}
          </p>
          <p className="text-xs text-[#7A6170] mt-1">
            {profile.paraText || 'Chưa ghi PARA'} · Đã ghi {kickSessions.length} phiên đếm thai máy
          </p>
        </div>
      </div>

      <div className="rounded-2xl liquid-glass-subcard p-4 text-center">
        <p className="text-xs font-semibold text-[#7A6170]">
          Sắp có: kết nối với phòng khám dùng ứng dụng dành cho bác sĩ
        </p>
      </div>
    </div>
  );
};
