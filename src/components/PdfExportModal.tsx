import React, { useState } from 'react';
import { X, Share2, Printer, FileText } from 'lucide-react';
import { usePregnancyStore } from '../store/usePregnancyStore';
import { usePregnancyDating } from '../hooks/usePregnancyDating';
import { formatFullDate, formatDayMonth, getTodayISO } from '../utils/formatDate';
import { getPercentile } from '../utils/fetalGrowth';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PdfExportModal({ isOpen, onClose }: PdfExportModalProps) {
  const {
    profile,
    checkupResults,
    kickSessions,
    journalEntries,
    doctorQuestions,
  } = usePregnancyStore();
  const dating = usePregnancyDating();

  const [includeMomInfo, setIncludeMomInfo] = useState(true);
  const [includeCheckups, setIncludeCheckups] = useState(true);
  const [includeGrowthChart, setIncludeGrowthChart] = useState(true);
  const [includeKicks7d, setIncludeKicks7d] = useState(false);
  const [includeEmotionJournal, setIncludeEmotionJournal] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const sortedResults = [...checkupResults].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentKicks = kickSessions.filter((s) => new Date(s.dateISO) >= sevenDaysAgo);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const summaryText = `Hồ sơ thai kỳ - ${profile.momName || 'Mẹ bầu'}\nTuổi thai: ${dating.weeks} tuần ${dating.days} ngày\nDự sinh: ${formatFullDate(dating.eddDate)}\nSố lần khám đã ghi: ${checkupResults.length}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Hồ sơ thai kỳ - MD Care',
          text: summaryText,
        });
      } catch {
        // User cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(summaryText);
        setShareFeedback('Đã sao chép tóm tắt hồ sơ thai kỳ');
        setTimeout(() => setShareFeedback(null), 2500);
      } catch {
        setShareFeedback('Trình duyệt chưa hỗ trợ chia sẻ trực tiếp, mẹ hãy bấm Tải PDF');
      }
    }
  };

  const chartPoints = sortedResults
    .filter((r) => typeof r.efwGrams === 'number' && r.efwGrams > 0)
    .map((r) => {
      const w = Math.min(40, Math.max(20, r.gaWeeks));
      const x = 40 + ((w - 20) / 20) * 320;
      const maxG = 4000;
      const y = 140 - (Math.min(maxG, r.efwGrams!) / maxG) * 110;
      return { x, y, week: r.gaWeeks, efw: r.efwGrams! };
    });

  return (
    <div className="fixed inset-0 z-[150] liquid-glass-backdrop flex flex-col overflow-y-auto print:bg-white print:static print:overflow-visible">
      <div className="liquid-glass-bar px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 print:hidden">
        <div className="flex items-center gap-2.5">
          <FileText className="w-5 h-5 text-[#D96B84]" />
          <h2 className="text-base font-bold text-[#4A3540]">Xuất hồ sơ PDF cho bác sĩ</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ xuất PDF"
          className="liquid-glass-btn min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#4A3540]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 max-w-3xl mx-auto w-full p-4 space-y-5 pb-32 print:p-0 print:max-w-none">
        <div className="liquid-glass-card rounded-2xl p-4 space-y-3 print:hidden">
          <h3 className="text-sm font-bold text-[#4A3540]">Chọn mục đưa vào hồ sơ</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl bg-white/60 cursor-pointer">
              <input
                type="checkbox"
                checked={includeMomInfo}
                onChange={(e) => setIncludeMomInfo(e.target.checked)}
                className="w-4 h-4 accent-[#D96B84]"
              />
              <span className="text-xs font-semibold text-[#4A3540]">Thông tin của mẹ</span>
            </label>

            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl bg-white/60 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCheckups}
                onChange={(e) => setIncludeCheckups(e.target.checked)}
                className="w-4 h-4 accent-[#D96B84]"
              />
              <span className="text-xs font-semibold text-[#4A3540]">Các lần khám và chỉ số</span>
            </label>

            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl bg-white/60 cursor-pointer">
              <input
                type="checkbox"
                checked={includeGrowthChart}
                onChange={(e) => setIncludeGrowthChart(e.target.checked)}
                className="w-4 h-4 accent-[#D96B84]"
              />
              <span className="text-xs font-semibold text-[#4A3540]">Biểu đồ tăng trưởng</span>
            </label>

            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl bg-white/60 cursor-pointer">
              <input
                type="checkbox"
                checked={includeKicks7d}
                onChange={(e) => setIncludeKicks7d(e.target.checked)}
                className="w-4 h-4 accent-[#D96B84]"
              />
              <span className="text-xs font-semibold text-[#4A3540]">Đếm thai máy 7 ngày</span>
            </label>

            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl bg-white/60 cursor-pointer sm:col-span-2">
              <input
                type="checkbox"
                checked={includeEmotionJournal}
                onChange={(e) => setIncludeEmotionJournal(e.target.checked)}
                className="w-4 h-4 accent-[#D96B84]"
              />
              <span className="text-xs font-semibold text-[#4A3540]">
                Nhật ký cảm xúc <span className="text-[#7A6170] font-normal">(riêng tư, mặc định tắt)</span>
              </span>
            </label>
          </div>
        </div>

        {/* Printable A4 Sheet Preview */}
        <div className="bg-white text-[#222222] rounded-2xl shadow-lg p-6 sm:p-8 border border-gray-200 space-y-5 print:shadow-none print:border-none print:rounded-none print:p-4">
          <div className="border-b-2 border-[#E8899E] pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold text-[#4A3540]">Hồ sơ thai kỳ</h1>
              <p className="text-xs text-[#7A6170]">MD Care — Trợ lý thai kỳ</p>
            </div>
            <div className="text-xs text-[#4A3540] font-medium">
              Ngày xuất: <span className="font-bold">{formatFullDate(getTodayISO())}</span>
            </div>
          </div>

          {includeMomInfo && (
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#4A3540] uppercase tracking-wider">
                Thông tin của mẹ
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs">
                <div>
                  <span className="text-gray-500 block">Họ tên mẹ</span>
                  <span className="font-bold text-gray-900">{profile.momName || 'Chưa ghi'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Năm sinh</span>
                  <span className="font-bold text-gray-900">{profile.birthYear || 'Chưa ghi'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Tuổi thai hiện tại</span>
                  <span className="font-bold text-gray-900">
                    {dating.weeks} tuần {dating.days} ngày
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Ngày dự sinh</span>
                  <span className="font-bold text-gray-900">{formatFullDate(dating.eddDate)}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Tiền sử sản khoa (PARA)</span>
                  <span className="font-bold text-gray-900">{profile.paraText || 'Chưa ghi'}</span>
                </div>
                {profile.medicalNotes && (
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-gray-500 block">Ghi chú bệnh lý / dị ứng</span>
                    <span className="font-bold text-gray-900">{profile.medicalNotes}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {includeCheckups && (
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#4A3540] uppercase tracking-wider">
                Các lần khám và chỉ số
              </h2>
              {sortedResults.length === 0 ? (
                <p className="text-xs text-gray-500 italic">Chưa có lần khám nào được ghi.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse border border-gray-200">
                    <thead>
                      <tr className="bg-gray-100 text-left text-gray-700">
                        <th className="p-2 border border-gray-200">Tuần</th>
                        <th className="p-2 border border-gray-200">EFW</th>
                        <th className="p-2 border border-gray-200">Percentile</th>
                        <th className="p-2 border border-gray-200">Huyết áp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedResults.map((r) => {
                        const pct = r.efwGrams
                          ? getPercentile('efw', r.efwGrams, r.gaWeeks, r.gaDays)
                          : null;
                        return (
                          <tr key={r.id} className="border-t border-gray-200">
                            <td className="p-2 border border-gray-200 font-semibold">
                              Tuần {r.gaWeeks} ({formatDayMonth(r.dateISO)})
                            </td>
                            <td className="p-2 border border-gray-200">
                              {r.efwGrams ? `${r.efwGrams} g` : '—'}
                            </td>
                            <td className="p-2 border border-gray-200">
                              {pct !== null ? `P${pct}` : 'Chưa tính được percentile'}
                            </td>
                            <td className="p-2 border border-gray-200">
                              {r.bpSystolic && r.bpDiastolic
                                ? `${r.bpSystolic}/${r.bpDiastolic} mmHg`
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {includeGrowthChart && (
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#4A3540] uppercase tracking-wider">
                Biểu đồ cân nặng ước tính (EFW)
              </h2>
              <div className="border border-gray-200 rounded-xl p-3 bg-gray-50">
                <svg viewBox="0 0 380 165" className="w-full h-40">
                  <line x1="40" y1="20" x2="40" y2="140" stroke="#CBD5E1" strokeWidth="1" />
                  <line x1="40" y1="140" x2="360" y2="140" stroke="#CBD5E1" strokeWidth="1" />
                  {[20, 24, 28, 32, 36, 40].map((w) => {
                    const x = 40 + ((w - 20) / 20) * 320;
                    return (
                      <g key={w}>
                        <line x1={x} y1="140" x2={x} y2="144" stroke="#94A3B8" />
                        <text x={x} y="156" fontSize="9" textAnchor="middle" fill="#64748B">
                          {w}t
                        </text>
                      </g>
                    );
                  })}
                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#D96B84"
                      strokeWidth="2.5"
                      points={chartPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  )}
                  {chartPoints.map((p, idx) => (
                    <g key={idx}>
                      <circle cx={p.x} cy={p.y} r="4" fill="#D96B84" />
                      <text
                        x={p.x}
                        y={Math.max(15, p.y - 8)}
                        fontSize="9"
                        fontWeight="bold"
                        textAnchor="middle"
                        fill="#4A3540"
                      >
                        {p.efw}g
                      </text>
                    </g>
                  ))}
                  {chartPoints.length === 0 && (
                    <text x="200" y="85" fontSize="11" textAnchor="middle" fill="#94A3B8">
                      Chưa có số liệu cân nặng thai nhi (EFW)
                    </text>
                  )}
                </svg>
              </div>
            </div>
          )}

          {includeKicks7d && (
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#4A3540] uppercase tracking-wider">
                Đếm thai máy 7 ngày gần nhất
              </h2>
              {recentKicks.length === 0 ? (
                <p className="text-xs text-gray-500 italic">Chưa có phiên đếm thai máy trong 7 ngày qua.</p>
              ) : (
                <ul className="text-xs space-y-1 text-gray-800">
                  {recentKicks.map((k) => (
                    <li key={k.id} className="flex justify-between border-b border-gray-100 py-1">
                      <span>{formatFullDate(k.dateISO)}</span>
                      <span className="font-semibold">
                        {k.kickCount} lần cử động / {k.durationMinutes} phút
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {includeEmotionJournal && (
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-[#4A3540] uppercase tracking-wider">
                Nhật ký cảm xúc
              </h2>
              {journalEntries.length === 0 ? (
                <p className="text-xs text-gray-500 italic">Chưa có ghi chép nhật ký.</p>
              ) : (
                <ul className="text-xs space-y-1.5 text-gray-800">
                  {journalEntries.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="border-b border-gray-100 pb-1">
                      <span className="font-bold">{formatFullDate(entry.dateISO)}:</span>{' '}
                      {entry.mood} {entry.title || entry.content}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-[#4A3540] uppercase tracking-wider">
              Câu hỏi mẹ muốn hỏi bác sĩ
            </h2>
            {doctorQuestions.length === 0 ? (
              <p className="text-xs text-gray-500 italic">Chưa có câu hỏi nào được ghi.</p>
            ) : (
              <ul className="list-disc list-inside text-xs space-y-1 text-gray-800">
                {doctorQuestions.map((q) => (
                  <li key={q.id}>
                    {q.question}
                    {q.answerNote ? ` — Ghi chú: ${q.answerNote}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 border-t border-gray-200 text-[11px] text-gray-600 leading-relaxed">
            Percentile theo INTERGROWTH-21st. Số liệu do mẹ nhập hoặc AI đọc từ phiếu và đã được mẹ xác nhận. Tài liệu tham khảo, không thay thế hồ sơ của cơ sở y tế.
          </div>
        </div>
      </div>

      <div className="liquid-glass-bar p-4 border-t border-white/60 sticky bottom-0 z-20 print:hidden">
        <div className="max-w-3xl mx-auto flex flex-col gap-2">
          {shareFeedback && (
            <p className="text-xs text-center font-semibold text-[#D96B84]">{shareFeedback}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="liquid-glass-btn min-h-[44px] py-2.5 px-4 rounded-2xl text-sm font-bold text-[#4A3540] flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 text-[#D96B84]" />
              <span>Chia sẻ</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="liquid-glass-btn-primary min-h-[44px] py-2.5 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Tải PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
