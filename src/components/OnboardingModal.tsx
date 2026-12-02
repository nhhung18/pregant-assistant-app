import React, { useState } from 'react';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  FileText,
  X,
} from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { DatingMethod, calcPregnancy } from '../utils/obstetricEngine';
import { formatFullDate, getTodayISO } from '../utils/formatDate';

export const OnboardingModal: React.FC = () => {
  const {
    hasCompletedOnboarding,
    completeOnboarding,
    loadDemoData,
  } = usePregnancyStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  // Step 1: Mom info
  const [momName, setMomName] = useState('');
  const [birthYear, setBirthYear] = useState('1996');
  const [heightCm, setHeightCm] = useState('158');
  const [preWeightKg, setPreWeightKg] = useState('50');
  const [currentWeightKg, setCurrentWeightKg] = useState('54');

  // Step 2: Dating method (Kinh cuối | Theo siêu âm quý 1 / ngày dự sinh bác sĩ ghi | Chuyển phôi IVF)
  const [datingMethod, setDatingMethod] = useState<DatingMethod>('edd');
  const [datingInputDate, setDatingInputDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  });
  const [ivfDay, setIvfDay] = useState<3 | 5>(5);
  const [cycleLength, setCycleLength] = useState('28');
  const [doctorPhone, setDoctorPhone] = useState('');

  // Step 3: Consent
  const [consentHealthData, setConsentHealthData] = useState(false);
  const [consentAiImprovement, setConsentAiImprovement] = useState(false); // Default OFF per Phase 4.1

  if (hasCompletedOnboarding) return null;

  const previewDating = calcPregnancy(
    datingInputDate || getTodayISO(),
    datingMethod,
    ivfDay,
    Number(cycleLength) || 28
  );

  const handleFinishOnboarding = () => {
    if (!consentHealthData) return;

    const h = Number(heightCm) || 158;
    const preW = Number(preWeightKg) || 50;
    const curW = Number(currentWeightKg) || preW;
    const cyc = Number(cycleLength) || 28;

    completeOnboarding(
      {
        momName: momName.trim() || 'Mẹ bầu',
        birthYear: String(birthYear || '1996'),
        heightCm: h,
        prePregnancyWeightKg: preW,
        currentWeightKg: curW,
        datingMethod,
        datingInputDate,
        ivfDay,
        cycleLength: cyc,
        doctorPhone: doctorPhone.trim(),
      },
      {
        healthData: true,
        aiImprovement: consentAiImprovement,
        acceptedAt: new Date().toISOString(),
        policyVersion: '1.0',
      }
    );
  };

  return (
    <div className="fixed inset-0 z-[200] liquid-glass-canvas flex items-center justify-center p-4 overflow-y-auto">
      <div className="liquid-glass-modal rounded-3xl p-5 sm:p-7 w-full max-w-lg space-y-5 my-auto">
        {/* Top Progress Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/An_T_m_Logo_3cc1b460.png"
              alt="Logo MD Care"
              className="w-9 h-9 rounded-xl object-cover border border-[#E8899E]/40"
            />
            <div>
              <p className="text-xs font-bold text-[#D96B84]">MD Care — Trợ lý thai kỳ</p>
              <p className="text-[11px] font-semibold text-[#7A6170]">Bước {step}/3</p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadDemoData}
            className="liquid-glass-btn min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-bold text-[#D96B84] flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Xem thử với dữ liệu mẫu</span>
          </button>
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${
                s <= step ? 'bg-[#D96B84]' : 'bg-white/70'
              }`}
            />
          ))}
        </div>

        {/* STEP 1: THÔNG TIN CỦA MẸ */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-lg font-extrabold text-[#4A3540]">Chào đón mẹ đến với MD Care</h1>
              <p className="text-xs text-[#7A6170] mt-0.5">
                Mẹ cho ứng dụng biết một vài thông tin cơ bản để đồng hành sát nhất nhé.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1">
                  Tên hoặc biệt danh của mẹ
                </label>
                <input
                  type="text"
                  value={momName}
                  onChange={(e) => setMomName(e.target.value)}
                  placeholder="Ví dụ: Mẹ Bắp"
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A3540] block mb-1">Năm sinh</label>
                  <input
                    type="number"
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4A3540] block mb-1">
                    Chiều cao (cm)
                  </label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4A3540] block mb-1">
                    Cân nặng trước bầu (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={preWeightKg}
                    onChange={(e) => setPreWeightKg(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4A3540] block mb-1">
                    Cân nặng hiện tại (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="liquid-glass-btn-primary w-full min-h-[44px] py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
            >
              <span>Tiếp tục</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: CÁCH TÍNH TUỔI THAI */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-lg font-extrabold text-[#4A3540]">Cách tính tuổi thai</h1>
              <p className="text-xs text-[#7A6170] mt-0.5">
                Chọn cách tính tuổi thai mẹ đang dùng theo sổ khám.
              </p>
            </div>

            <div className="space-y-2">
              {[
                {
                  id: 'edd' as DatingMethod,
                  label: 'Theo siêu âm quý 1 / ngày dự sinh bác sĩ ghi',
                },
                {
                  id: 'lmp' as DatingMethod,
                  label: 'Kinh cuối',
                },
                {
                  id: 'ivf' as DatingMethod,
                  label: 'Chuyển phôi IVF',
                },
              ].map((opt) => {
                const active = datingMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDatingMethod(opt.id)}
                    className={`w-full min-h-[44px] px-4 py-3 rounded-2xl text-left text-xs font-bold flex items-center justify-between transition-all ${
                      active
                        ? 'liquid-glass-active-pill text-[#C95B75] ring-2 ring-[#D96B84]/50'
                        : 'liquid-glass-btn text-[#4A3540]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="w-4 h-4 text-[#D96B84]" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1">
                  {datingMethod === 'edd'
                    ? 'Ngày dự sinh bác sĩ ghi trên phiếu siêu âm quý 1'
                    : datingMethod === 'lmp'
                    ? 'Ngày đầu tiên của kỳ kinh cuối'
                    : 'Ngày chuyển phôi IVF'}
                </label>
                <input
                  type="date"
                  value={datingInputDate}
                  onChange={(e) => setDatingInputDate(e.target.value)}
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                />
              </div>

              {datingMethod === 'lmp' && (
                <div>
                  <label className="text-xs font-bold text-[#4A3540] block mb-1">
                    Chu kỳ kinh trung bình (ngày)
                  </label>
                  <input
                    type="number"
                    min={21}
                    max={40}
                    value={cycleLength}
                    onChange={(e) => setCycleLength(e.target.value)}
                    className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
                  />
                </div>
              )}

              {datingMethod === 'ivf' && (
                <div>
                  <label className="text-xs font-bold text-[#4A3540] block mb-1">Tuổi phôi</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[3, 5].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setIvfDay(d as 3 | 5)}
                        className={`min-h-[44px] rounded-xl text-xs font-bold ${
                          ivfDay === d
                            ? 'liquid-glass-active-pill text-[#C95B75]'
                            : 'liquid-glass-btn text-[#4A3540]'
                        }`}
                      >
                        Phôi ngày {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1">
                  Số điện thoại bác sĩ / phòng khám (để gọi nhanh khi cần, không bắt buộc)
                </label>
                <input
                  type="tel"
                  value={doctorPhone}
                  onChange={(e) => setDoctorPhone(e.target.value)}
                  placeholder="Để trống nếu mẹ chưa muốn ghi"
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
                />
              </div>
            </div>

            {/* Preview calculated age */}
            <div className="liquid-glass-subcard rounded-2xl p-3.5 flex items-center justify-between text-xs">
              <span className="text-[#7A6170] font-medium">Tuổi thai ước tính:</span>
              <span className="font-extrabold text-[#4A3540]">
                {previewDating.weeks} tuần {previewDating.days} ngày · Dự sinh{' '}
                {formatFullDate(previewDating.eddDate)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="liquid-glass-btn min-h-[44px] px-4 rounded-2xl text-xs font-bold text-[#4A3540] flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="liquid-glass-btn-primary flex-1 min-h-[44px] py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
              >
                <span>Tiếp tục</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: DỮ LIỆU CỦA MẸ, MẸ QUYẾT ĐỊNH (Phase 4.1) */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
              <h1 className="text-lg font-extrabold text-[#4A3540]">
                Dữ liệu của mẹ, mẹ quyết định
              </h1>
            </div>

            {/* 4 Commitments Card */}
            <div className="liquid-glass-subcard rounded-2xl p-4 space-y-2.5">
              {[
                'Lưu trên điện thoại của mẹ — Hồ sơ nằm trong máy mẹ, không tự tải lên mạng',
                'Chỉ chia sẻ khi mẹ chọn — Mẹ quyết định ai được xem và thu hồi bất cứ lúc nào',
                'Không bán dữ liệu cho quảng cáo — Không chia sẻ với hãng sữa, tã hay bên thứ ba',
                'Mẹ xóa được toàn bộ — Xuất file hoặc xóa sạch chỉ với một nút',
              ].map((text, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-[#4A3540]">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span className="leading-relaxed font-medium">{text}</span>
                </div>
              ))}
            </div>

            {/* Medical Disclaimer Box */}
            <div className="rounded-2xl p-3.5 bg-amber-50/90 border border-amber-300 text-xs font-semibold text-amber-950 leading-relaxed">
              MD Care giúp mẹ theo dõi, không chẩn đoán bệnh. Khi lo lắng, mẹ hãy đi khám, kể cả khi app không báo gì.
            </div>

            {/* Checkboxes */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentHealthData}
                    onChange={(e) => setConsentHealthData(e.target.checked)}
                    className="w-5 h-5 rounded accent-[#D96B84] mt-0.5 shrink-0"
                  />
                  <span className="text-xs font-bold text-[#4A3540] leading-relaxed">
                    Tôi đồng ý để MD Care xử lý dữ liệu sức khỏe thai kỳ của tôi nhằm theo dõi và nhắc nhở.
                  </span>
                </label>
                <div className="pl-8">
                  <button
                    type="button"
                    onClick={() => setShowPolicyModal(true)}
                    className="text-xs font-bold text-[#D96B84] underline inline-flex items-center gap-1 min-h-[36px]"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Xem chính sách dữ liệu sức khỏe (1 trang, dễ đọc)</span>
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentAiImprovement}
                  onChange={(e) => setConsentAiImprovement(e.target.checked)}
                  className="w-5 h-5 rounded accent-[#D96B84] mt-0.5 shrink-0"
                />
                <span className="text-xs font-medium text-[#7A6170] leading-relaxed">
                  Cho phép dùng phiếu siêu âm đã ẩn danh để cải thiện AI đọc phiếu
                </span>
              </label>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="liquid-glass-btn min-h-[44px] px-4 rounded-2xl text-xs font-bold text-[#4A3540] flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>
              <button
                type="button"
                disabled={!consentHealthData}
                onClick={handleFinishOnboarding}
                className="liquid-glass-btn-primary flex-1 min-h-[44px] py-3 rounded-2xl text-sm font-bold disabled:opacity-50"
              >
                Bắt đầu với hồ sơ của mẹ
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 1-page Readable Health Data Policy Modal */}
      {showPolicyModal && (
        <div className="fixed inset-0 z-[210] liquid-glass-backdrop flex items-center justify-center p-4">
          <div className="liquid-glass-modal rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#4A3540]">
                Chính sách dữ liệu sức khỏe
              </h3>
              <button
                type="button"
                onClick={() => setShowPolicyModal(false)}
                aria-label="Đóng chính sách"
                className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#7A6170]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs text-[#4A3540] space-y-2.5 leading-relaxed">
              <p>
                <strong>1. Nơi lưu trữ:</strong> Toàn bộ thông tin thai kỳ, lịch khám, nhật ký và hình ảnh phiếu khám được lưu trực tiếp trên trình duyệt điện thoại của mẹ (IndexedDB).
              </p>
              <p>
                <strong>2. Khi sử dụng tính năng AI đọc phiếu siêu âm:</strong> Ảnh phiếu siêu âm sẽ được nén trên máy và gửi qua kết nối mã hóa tới máy chủ để trích xuất các con số sinh trắc, sau đó trả kết quả ngay cho mẹ kiểm tra. Máy chủ không lưu trữ ảnh phiếu của mẹ.
              </p>
              <p>
                <strong>3. Quyền kiểm soát của mẹ:</strong> Mẹ có thể xuất toàn bộ hồ sơ ra tệp JSON/PDF hoặc xóa sạch dữ liệu bất cứ lúc nào trong mục Cài đặt & Quyền riêng tư.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPolicyModal(false)}
              className="liquid-glass-btn-primary w-full min-h-[44px] rounded-2xl text-xs font-bold"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
