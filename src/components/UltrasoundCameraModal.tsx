import React, { useState, useRef } from 'react';
import { X, Zap, Image as ImageIcon, Camera, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { getTodayISO } from '../utils/formatDate';
import { estimateEfwHadlock } from '../utils/fetalGrowth';

interface ExtractedField {
  key: string;
  value?: string | number | null;
  confidence: number;
  note?: string;
}

interface UltrasoundAiResponse {
  examDate?: string | null;
  gaWeeks?: number | null;
  gaDays?: number | null;
  bpdMm?: number | null;
  hcMm?: number | null;
  acMm?: number | null;
  flMm?: number | null;
  efwGrams?: number | null;
  fetalHeartRate?: number | null;
  afiCm?: number | null;
  unitsDetected?: string | null;
  fields?: ExtractedField[];
}

interface EditableFieldItem {
  key: string;
  label: string;
  unit: string;
  value: string;
  confidence: number;
  note?: string;
}

interface UltrasoundCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (resultId: string) => void;
}

const FIELD_DEFINITIONS: { key: string; label: string; unit: string }[] = [
  { key: 'examDate', label: 'Ngày khám', unit: 'YYYY-MM-DD' },
  { key: 'gaWeeks', label: 'Tuổi thai (tuần)', unit: 'tuần' },
  { key: 'gaDays', label: 'Tuổi thai (ngày lẻ)', unit: 'ngày' },
  { key: 'bpdMm', label: 'Đường kính lưỡng đỉnh (BPD)', unit: 'mm' },
  { key: 'hcMm', label: 'Chu vi đầu (HC)', unit: 'mm' },
  { key: 'acMm', label: 'Chu vi bụng (AC)', unit: 'mm' },
  { key: 'flMm', label: 'Chiều dài xương đùi (FL)', unit: 'mm' },
  { key: 'efwGrams', label: 'Cân nặng ước tính (EFW)', unit: 'g' },
  { key: 'fetalHeartRate', label: 'Nhịp tim thai', unit: 'lần/phút' },
  { key: 'afiCm', label: 'Chỉ số nước ối (AFI)', unit: 'cm' },
];

async function compressImageToDataUrl(
  file: File,
  maxDimension = 1600
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể khởi tạo khung xử lý ảnh'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.84);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType });
      };
      img.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh'));
    reader.readAsDataURL(file);
  });
}

export function UltrasoundCameraModal({ isOpen, onClose, onSaved }: UltrasoundCameraModalProps) {
  const { consent, addCheckupResult } = usePregnancyStore();
  const dating = usePregnancyDating();

  const [step, setStep] = useState<'camera' | 'verify'>('camera');
  const [flashOn, setFlashOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [editableFields, setEditableFields] = useState<EditableFieldItem[]>([]);
  const [confirmedCheckbox, setConfirmedCheckbox] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);

    if (!consent.healthData) {
      setErrorMessage(
        'Mẹ cần đồng ý xử lý dữ liệu sức khỏe thai kỳ trước khi dùng tính năng AI đọc phiếu.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const { dataUrl, base64, mimeType } = await compressImageToDataUrl(file, 1600);
      setPhotoDataUrl(dataUrl);

      const response = await fetch('/api/read-ultrasound', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          consentHealthData: consent.healthData,
        }),
      });

      const data: UltrasoundAiResponse & { error?: string } = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Không thể đọc phiếu siêu âm lúc này.');
      }

      const fieldMap = new Map<string, ExtractedField>();
      if (Array.isArray(data.fields)) {
        data.fields.forEach((f) => {
          if (f && f.key) fieldMap.set(f.key, f);
        });
      }

      const topLevelValues: Record<string, string | number | null | undefined> = {
        examDate: data.examDate || getTodayISO(),
        gaWeeks: data.gaWeeks ?? dating.weeks,
        gaDays: data.gaDays ?? dating.days,
        bpdMm: data.bpdMm,
        hcMm: data.hcMm,
        acMm: data.acMm,
        flMm: data.flMm,
        efwGrams: data.efwGrams,
        fetalHeartRate: data.fetalHeartRate,
        afiCm: data.afiCm,
      };

      const builtFields: EditableFieldItem[] = FIELD_DEFINITIONS.map((def) => {
        const extracted = fieldMap.get(def.key);
        const rawVal = topLevelValues[def.key] ?? extracted?.value;
        const valStr = rawVal !== null && rawVal !== undefined ? String(rawVal) : '';
        const confidence = extracted?.confidence ?? (valStr ? 0.9 : 0.5);
        return {
          key: def.key,
          label: def.label,
          unit: def.unit,
          value: valStr,
          confidence,
          note: extracted?.note,
        };
      });

      setEditableFields(builtFields);
      setConfirmedCheckbox(false);
      setStep('verify');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi khi đọc phiếu siêu âm. Mẹ có thể thử chụp lại hoặc nhập tay.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleFieldChange = (key: string, newValue: string) => {
    setEditableFields((prev) =>
      prev.map((item) => (item.key === key ? { ...item, value: newValue } : item))
    );
  };

  const readCount = editableFields.filter((f) => f.value.trim() !== '').length;
  const reviewCount = editableFields.filter(
    (f) => f.confidence < 0.8 || Boolean(f.note && f.note.trim() !== '')
  ).length;

  const handleSave = () => {
    if (!confirmedCheckbox) return;

    const getNum = (key: string): number | undefined => {
      const found = editableFields.find((f) => f.key === key);
      if (!found || found.value.trim() === '') return undefined;
      const n = Number(found.value);
      return Number.isFinite(n) ? n : undefined;
    };

    const getStr = (key: string): string => {
      return editableFields.find((f) => f.key === key)?.value.trim() || '';
    };

    const bpdMm = getNum('bpdMm');
    const hcMm = getNum('hcMm');
    const acMm = getNum('acMm');
    const flMm = getNum('flMm');
    let efwGrams = getNum('efwGrams');

    if (!efwGrams) {
      const estimated = estimateEfwHadlock(bpdMm, hcMm, acMm, flMm);
      if (estimated !== null) {
        efwGrams = estimated;
      }
    }

    const newId = addCheckupResult({
      dateISO: getStr('examDate') || getTodayISO(),
      gaWeeks: getNum('gaWeeks') ?? dating.weeks,
      gaDays: getNum('gaDays') ?? dating.days,
      place: 'Phiếu siêu âm (AI đọc)',
      bpdMm,
      hcMm,
      acMm,
      flMm,
      efwGrams,
      fetalHeartRate: getNum('fetalHeartRate'),
      afiCm: getNum('afiCm'),
      doctorAdvice: '',
      photoDataUrl,
      source: 'ai',
      confirmedByMom: true,
    });

    onSaved?.(newId);
    onClose();
  };

  if (step === 'camera') {
    return (
      <div className="fixed inset-0 z-[160] bg-[#1C1418] text-white flex flex-col justify-between">
        <div className="px-4 py-4 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng màn hình chụp phiếu siêu âm"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold tracking-tight">Chụp phiếu siêu âm</h2>
          <button
            type="button"
            onClick={() => setFlashOn(!flashOn)}
            aria-label="Bật hoặc tắt đèn flash"
            className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${
              flashOn ? 'bg-[#F3A9BB] text-[#1C1418]' : 'bg-white/10 text-white'
            }`}
          >
            <Zap className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 py-4 relative">
          <div className="w-full max-w-md aspect-[3/4] relative rounded-3xl border border-white/15 bg-white/[0.03] flex flex-col items-center justify-center p-6">
            <div className="absolute top-3 left-3 w-9 h-9 border-t-4 border-l-4 border-[#F3A9BB] rounded-tl-2xl pointer-events-none" />
            <div className="absolute top-3 right-3 w-9 h-9 border-t-4 border-r-4 border-[#F3A9BB] rounded-tr-2xl pointer-events-none" />
            <div className="absolute bottom-3 left-3 w-9 h-9 border-b-4 border-l-4 border-[#F3A9BB] rounded-bl-2xl pointer-events-none" />
            <div className="absolute bottom-3 right-3 w-9 h-9 border-b-4 border-r-4 border-[#F3A9BB] rounded-br-2xl pointer-events-none" />

            {isLoading ? (
              <div className="flex flex-col items-center text-center gap-3">
                <Loader2 className="w-10 h-10 text-[#F3A9BB] animate-spin" />
                <p className="text-sm font-semibold text-white">Đang đọc chỉ số từ phiếu siêu âm...</p>
                <p className="text-xs text-white/70">Ảnh đang được nén và trích xuất tự động</p>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center gap-3 max-w-xs">
                <div className="w-14 h-14 rounded-2xl bg-[#F3A9BB]/15 border border-[#F3A9BB]/40 flex items-center justify-center text-[#F3A9BB]">
                  <Camera className="w-7 h-7" />
                </div>
                <p className="text-sm font-medium text-white/90 leading-relaxed">
                  Đặt cả phiếu trong khung, đủ sáng, không bị lóa
                </p>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="mt-4 w-full max-w-md p-3.5 rounded-2xl bg-[#B23B3B]/30 border border-[#F3A9BB]/40 text-xs text-white flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#F3A9BB] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelected}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
        />

        <div className="px-6 py-6 bg-black/40 border-t border-white/10 flex items-center justify-between max-w-lg mx-auto w-full">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <ImageIcon className="w-4 h-4 text-[#F3A9BB]" />
            <span>Chọn ảnh từ thư viện</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => cameraInputRef.current?.click()}
            aria-label="Chụp ảnh phiếu siêu âm"
            className="w-16 h-16 rounded-full border-4 border-[#F3A9BB] p-1 flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
          >
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
              <Camera className="w-6 h-6 text-[#1C1418]" />
            </div>
          </button>

          <div className="min-h-[44px] px-3 py-2 flex items-center justify-center text-xs font-semibold text-white/75">
            Trang 1/1
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[160] liquid-glass-canvas flex flex-col overflow-hidden">
      <div className="liquid-glass-bar px-4 py-3.5 flex items-center justify-between sticky top-0 z-20">
        <button
          type="button"
          onClick={() => setStep('camera')}
          aria-label="Quay lại chụp phiếu"
          className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#4A3540]"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-base font-bold text-[#4A3540]">Kiểm tra số AI đọc</h2>
        <div className="w-11" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 max-w-2xl mx-auto w-full space-y-4 pb-36">
        <div className="liquid-glass-card rounded-2xl p-4 flex items-center gap-4">
          {photoDataUrl && (
            <img
              src={photoDataUrl}
              alt="Ảnh phiếu siêu âm"
              className="w-16 h-20 object-cover rounded-xl border border-[#E8899E]/30 shrink-0"
            />
          )}
          <div className="text-sm text-[#4A3540] leading-relaxed">
            <p className="font-semibold">
              AI đọc được {readCount} mục. {reviewCount} mục cần mẹ so lại với phiếu. Mẹ chạm vào ô để sửa.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {editableFields.map((field) => {
            const needsReview = field.confidence < 0.8 || Boolean(field.note && field.note.trim() !== '');
            return (
              <div
                key={field.key}
                className={`rounded-2xl p-3.5 transition-all ${
                  needsReview
                    ? 'bg-amber-50/95 border-2 border-amber-500/80 shadow-sm'
                    : 'liquid-glass-card'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor={`ai-field-${field.key}`}
                    className="text-xs font-bold text-[#4A3540]"
                  >
                    {field.label}
                  </label>
                  <span className="text-[11px] font-semibold text-[#7A6170]">{field.unit}</span>
                </div>
                <input
                  id={`ai-field-${field.key}`}
                  type={field.key === 'examDate' ? 'date' : 'text'}
                  value={field.value}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  placeholder="Chưa có số liệu"
                  className="liquid-glass-input w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold text-[#4A3540]"
                />
                {needsReview && (
                  <p className="mt-1.5 text-xs font-medium text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>
                      {field.note && field.note.trim() !== ''
                        ? field.note
                        : 'Chữ hơi mờ trên phiếu — mẹ kiểm tra lại'}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="liquid-glass-bar p-4 border-t border-white/60 sticky bottom-0 z-20">
        <div className="max-w-2xl mx-auto space-y-3">
          <label className="flex items-center gap-3 cursor-pointer select-none min-h-[44px]">
            <input
              type="checkbox"
              checked={confirmedCheckbox}
              onChange={(e) => setConfirmedCheckbox(e.target.checked)}
              className="w-5 h-5 rounded accent-[#D96B84]"
            />
            <span className="text-sm font-semibold text-[#4A3540]">
              Tôi đã so các số trên với phiếu
            </span>
          </label>
          <button
            type="button"
            disabled={!confirmedCheckbox}
            onClick={handleSave}
            className="liquid-glass-btn-primary w-full min-h-[44px] py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Lưu lần khám</span>
          </button>
        </div>
      </div>
    </div>
  );
}
