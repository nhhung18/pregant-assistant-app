import React, { useState, useRef } from 'react';
import {
  User,
  Shield,
  Download,
  Upload,
  Trash2,
  FileText,
  QrCode,
  UserPlus,
  Check,
  AlertTriangle,
  X,
} from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { DatingMethod } from '../utils/obstetricEngine';
import { formatFullDate, getTodayISO } from '../utils/formatDate';
import { PdfExportModal } from './PdfExportModal';

interface ProfileTabProps {
  mode: 'profile' | 'settings';
}

export const ProfileTab: React.FC<ProfileTabProps> = ({ mode }) => {
  const {
    profile,
    updateProfile,
    consent,
    updateConsent,
    exportFullDataJSON,
    importFullData,
    resetAllData,
  } = usePregnancyStore();

  const dating = usePregnancyDating();

  const [savedBanner, setSavedBanner] = useState(false);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile Form states
  const [name, setName] = useState(profile.momName || '');
  const [birthYear, setBirthYear] = useState(String(profile.birthYear || '1996'));
  const [para, setPara] = useState(profile.paraText || '0000 (Con so)');
  const [heightCm, setHeightCm] = useState(String(profile.heightCm || 158));
  const [preWeight, setPreWeight] = useState(String(profile.prePregnancyWeightKg || 50));
  const [currWeight, setCurrWeight] = useState(String(profile.currentWeightKg || 55));
  const [datingMethod, setDatingMethod] = useState<DatingMethod>(profile.datingMethod || 'edd');
  const [datingInputDate, setDatingInputDate] = useState(
    profile.datingInputDate || getTodayISO()
  );
  const [ivfDay, setIvfDay] = useState<3 | 5>(profile.ivfDay || 5);
  const [cycleLength, setCycleLength] = useState(String(profile.cycleLength || 28));
  const [doctorName, setDoctorName] = useState(profile.doctorName || '');
  const [doctorPhone, setDoctorPhone] = useState(profile.doctorPhone || '');
  const [hospitalName, setHospitalName] = useState(profile.hospitalName || '');
  const [medicalConditions, setMedicalConditions] = useState(profile.medicalNotes || '');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(heightCm) || 158;
    const preW = Number(preWeight) || 50;
    const curW = Number(currWeight) || preW;
    const cyc = Number(cycleLength) || 28;

    updateProfile({
      momName: name.trim(),
      birthYear: String(birthYear || '1996'),
      paraText: para.trim(),
      heightCm: h,
      prePregnancyWeightKg: preW,
      currentWeightKg: curW,
      datingMethod,
      datingInputDate,
      ivfDay,
      cycleLength: cyc,
      doctorName: doctorName.trim(),
      doctorPhone: doctorPhone.trim(),
      hospitalName: hospitalName.trim(),
      medicalNotes: medicalConditions.trim(),
    });

    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleDownloadBackupJson = () => {
    const jsonStr = exportFullDataJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `an-tam-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      const res = importFullData(content);
      if (res.ok) {
        setImportStatus({
          ok: true,
          msg: 'Đã khôi phục toàn bộ hồ sơ thai kỳ thành công.',
        });
      } else {
        setImportStatus({
          ok: false,
          msg: res.error || 'Tệp không hợp lệ hoặc không đúng định dạng sao lưu của MD Care.',
        });
      }
      if (e.target) e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleConfirmDeleteAll = () => {
    if (deleteConfirmText !== 'XÓA') return;
    resetAllData();
    setShowDeleteModal(false);
    setDeleteConfirmText('');
  };

  // ============================================================================
  // MODE: SETTINGS -> "CHIA SẺ VÀ QUYỀN RIÊNG TƯ" (Phase 4.2)
  // ============================================================================
  if (mode === 'settings') {
    return (
      <div className="space-y-4 pb-28">
        <div className="pt-1">
          <h1 className="text-xl font-extrabold text-[#4A3540]">Chia sẻ và quyền riêng tư</h1>
          <p className="text-xs font-semibold text-[#7A6170]">
            Quản lý quyền riêng tư, xuất hồ sơ PDF và sao lưu dữ liệu trên điện thoại của mẹ
          </p>
        </div>

        {/* 1. Card: Người thân đang xem */}
        <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#4A3540]">Người thân đang xem</h2>
            <span className="text-xs font-semibold text-[#7A6170]">Chưa chia sẻ với ai</span>
          </div>
          <button
            type="button"
            disabled
            className="liquid-glass-btn w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-xs font-bold text-[#7A6170] flex items-center justify-center gap-2 opacity-70 cursor-not-allowed"
          >
            <UserPlus className="w-4 h-4 text-[#D96B84]" />
            <span>+ Mời người thân (Sắp có)</span>
          </button>
        </div>

        {/* 2. Card: Bác sĩ, phòng khám */}
        <div className="liquid-glass-card rounded-3xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#4A3540]">Bác sĩ, phòng khám</h2>
          <p className="text-xs text-[#7A6170] leading-relaxed">
            Chưa kết nối. Mẹ có thể xuất PDF1 trang để đưa bác sĩ khi đi khám.
          </p>
          <button
            type="button"
            disabled
            className="liquid-glass-btn w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-xs font-bold text-[#7A6170] flex items-center justify-center gap-2 opacity-60 cursor-not-allowed"
          >
            <QrCode className="w-4 h-4 text-[#7A6170]" />
            <span>Kết nối bằng mã QR (sắp có)</span>
          </button>
        </div>

        {/* 3. Card: Dữ liệu của mẹ */}
        <div className="liquid-glass-card rounded-3xl p-4 space-y-3.5">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#D96B84]" />
            <h2 className="text-sm font-bold text-[#4A3540]">Dữ liệu của mẹ</h2>
          </div>

          <div className="space-y-2.5 text-xs">
            {/* Nơi lưu */}
            <div className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white/65 flex items-center justify-between">
              <span className="font-semibold text-[#4A3540]">Nơi lưu</span>
              <span className="font-bold text-emerald-700">Trên điện thoại</span>
            </div>

            {/* Xuất hồ sơ PDF cho bác sĩ */}
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white/65 hover:bg-white/90 flex items-center justify-between font-bold text-[#4A3540] transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D96B84]" />
                <span>Xuất hồ sơ PDF cho bác sĩ</span>
              </span>
              <span className="text-[#D96B84]">Mở bản xem trước →</span>
            </button>

            {/* Sao lưu toàn bộ (JSON) */}
            <button
              type="button"
              onClick={handleDownloadBackupJson}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white/65 hover:bg-white/90 flex items-center justify-between font-bold text-[#4A3540] transition-colors"
            >
              <span className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#D96B84]" />
                <span>Sao lưu toàn bộ (JSON)</span>
              </span>
              <span className="text-[#D96B84]">Tải xuống</span>
            </button>

            {/* Khôi phục từ file */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white/65 hover:bg-white/90 flex items-center justify-between font-bold text-[#4A3540] transition-colors"
            >
              <span className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#D96B84]" />
                <span>Khôi phục từ file</span>
              </span>
              <span className="text-[#7A6170]">Chọn tệp .json</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            {importStatus && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  importStatus.ok
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                    : 'bg-red-50 text-red-800 border border-red-300'
                }`}
              >
                {importStatus.msg}
              </div>
            )}

            {/* Toggle: Dùng phiếu đã ẩn danh để cải thiện AI */}
            <label className="min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-white/65 flex items-center justify-between gap-3 cursor-pointer">
              <span className="font-semibold text-[#4A3540]">
                Dùng phiếu đã ẩn danh để cải thiện AI
              </span>
              <input
                type="checkbox"
                checked={Boolean(consent.aiImprovement)}
                onChange={(e) => updateConsent({ aiImprovement: e.target.checked })}
                className="w-5 h-5 accent-[#D96B84] shrink-0"
              />
            </label>
          </div>
        </div>

        {/* 4. Red-bordered Card: Xóa toàn bộ dữ liệu */}
        <div className="rounded-3xl p-4 bg-[#FDF2F2] border-2 border-[#E6B0B0] space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B23B3B] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-extrabold text-[#8A2525]">Xóa toàn bộ dữ liệu</h2>
              <p className="text-xs text-[#9E4242] mt-0.5 leading-relaxed">
                Xóa sạch toàn bộ hồ sơ của mẹ, các lần khám, biểu đồ, nhật ký và lịch đếm thai máy khỏi thiết bị này.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setShowDeleteModal(true);
            }}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-[#B23B3B] hover:bg-[#962D2D] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa toàn bộ dữ liệu</span>
          </button>
        </div>

        {/* Confirmation Modal requiring typing "XÓA" */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-[180] liquid-glass-backdrop flex items-center justify-center p-4">
            <div className="liquid-glass-modal rounded-3xl p-6 max-w-md w-full space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#8A2525]">
                  Xác nhận xóa toàn bộ dữ liệu
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  aria-label="Đóng cửa sổ xác nhận xóa"
                  className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#7A6170]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-[#4A3540] leading-relaxed">
                Hành động này không thể hoàn tác. Mẹ nên tải bản sao lưu trước khi xóa để có thể khôi phục khi cần.
              </p>

              <button
                type="button"
                onClick={handleDownloadBackupJson}
                className="liquid-glass-btn w-full min-h-[44px] py-2.5 px-4 rounded-2xl text-xs font-bold text-[#4A3540] flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-[#D96B84]" />
                <span>Tải bản sao lưu trước</span>
              </button>

              <div>
                <label className="text-xs font-bold text-[#4A3540] block mb-1.5">
                  Nhập chữ <span className="text-[#B23B3B]">XÓA</span> vào ô dưới đây để xác nhận:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Gõ chữ XÓA"
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold text-[#4A3540]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="liquid-glass-btn min-h-[44px] rounded-2xl text-xs font-bold text-[#4A3540]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={deleteConfirmText !== 'XÓA'}
                  onClick={handleConfirmDeleteAll}
                  className="min-h-[44px] rounded-2xl bg-[#B23B3B] text-white text-xs font-bold disabled:opacity-40"
                >
                  Xóa sạch dữ liệu
                </button>
              </div>
            </div>
          </div>
        )}

        <PdfExportModal isOpen={showPdfModal} onClose={() => setShowPdfModal(false)} />
      </div>
    );
  }

  // ============================================================================
  // MODE: PROFILE -> HỒ SƠ THAI KỲ CỦA MẸ
  // ============================================================================
  return (
    <div className="space-y-4 pb-28">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-extrabold text-[#4A3540]">Hồ sơ thai kỳ của mẹ</h1>
          <p className="text-xs font-semibold text-[#7A6170]">
            Tuổi thai: {dating.weeks} tuần {dating.days} ngày · Dự sinh{' '}
            {formatFullDate(dating.eddDate)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPdfModal(true)}
          className="liquid-glass-btn min-h-[44px] px-3.5 rounded-2xl text-xs font-bold text-[#4A3540] flex items-center gap-1.5"
        >
          <FileText className="w-4 h-4 text-[#D96B84]" />
          <span>Xuất PDF</span>
        </button>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-4">
        <div className="liquid-glass-card rounded-3xl p-4 space-y-3.5">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#D96B84]" />
            <h2 className="text-sm font-bold text-[#4A3540]">Thông tin cá nhân của mẹ</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Họ tên hoặc tên gọi của mẹ
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên của mẹ"
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">Năm sinh</label>
              <input
                type="number"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Tiền sử sản khoa (PARA)
              </label>
              <input
                type="text"
                value={para}
                onChange={(e) => setPara(e.target.value)}
                placeholder="Ví dụ: 0000 (Con so)"
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Chiều cao (cm)
              </label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Cân trước bầu (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={preWeight}
                onChange={(e) => setPreWeight(e.target.value)}
                className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Cân hiện tại (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={currWeight}
                onChange={(e) => setCurrWeight(e.target.value)}
                className="liquid-glass-input w-full min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold text-[#4A3540]"
              />
            </div>
          </div>
        </div>

        {/* Cách tính tuổi thai */}
        <div className="liquid-glass-card rounded-3xl p-4 space-y-3.5">
          <h2 className="text-sm font-bold text-[#4A3540]">Cách tính tuổi thai</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'edd' as DatingMethod, label: 'Theo siêu âm quý 1 / ngày dự sinh bác sĩ ghi' },
              { id: 'lmp' as DatingMethod, label: 'Kinh cuối' },
              { id: 'ivf' as DatingMethod, label: 'Chuyển phôi IVF' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDatingMethod(opt.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-left transition-all ${
                  datingMethod === opt.id
                    ? 'liquid-glass-active-pill text-[#C95B75]'
                    : 'liquid-glass-btn text-[#4A3540]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                {datingMethod === 'edd'
                  ? 'Ngày dự sinh bác sĩ ghi'
                  : datingMethod === 'lmp'
                  ? 'Ngày đầu kỳ kinh cuối'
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
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">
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
                <label className="text-xs font-semibold text-[#7A6170] block mb-1">Tuổi phôi</label>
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
          </div>
        </div>

        {/* Liên hệ y tế của mẹ */}
        <div className="liquid-glass-card rounded-3xl p-4 space-y-3.5">
          <h2 className="text-sm font-bold text-[#4A3540]">Thông tin theo dõi y tế (do mẹ tự ghi)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Tên bác sĩ đang theo dõi
              </label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="Tự ghi tên bác sĩ của mẹ"
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Số điện thoại bác sĩ / phòng khám (dùng cho nút SOS)
              </label>
              <input
                type="tel"
                value={doctorPhone}
                onChange={(e) => setDoctorPhone(e.target.value)}
                placeholder="Nhập số điện thoại liên hệ"
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Cơ sở y tế dự kiến sinh
              </label>
              <input
                type="text"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="Tự ghi tên cơ sở y tế"
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#7A6170] block mb-1">
                Ghi chú dị ứng / tiền sử sức khỏe
              </label>
              <input
                type="text"
                value={medicalConditions}
                onChange={(e) => setMedicalConditions(e.target.value)}
                placeholder="Ví dụ: Dị ứng kháng sinh..."
                className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm text-[#4A3540]"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="liquid-glass-btn-primary w-full min-h-[44px] py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>Lưu cập nhật hồ sơ</span>
        </button>

        {savedBanner && (
          <p className="text-xs font-bold text-center text-emerald-700">
            Đã lưu hồ sơ thai kỳ của mẹ.
          </p>
        )}
      </form>

      <PdfExportModal isOpen={showPdfModal} onClose={() => setShowPdfModal(false)} />
    </div>
  );
};
