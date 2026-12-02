export type DatingMethod = 'lmp' | 'edd' | 'ivf';

export interface PregnancyDatingResult {
  lmpDate: string;
  eddDate: string;
  conceptionDate: string;
  totalDays: number;
  weeks: number;
  days: number;
  remainingDays: number;
  trimester: 1 | 2 | 3;
  trimesterLabel: string;
  progressPercent: number;
}

export function calcPregnancy(
  inputDateStr: string,
  method: DatingMethod = 'lmp',
  ivfDay: 3 | 5 = 5,
  cycleLength: number = 28,
  referenceDate: Date = new Date()
): PregnancyDatingResult {
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const parsed = inputDateStr ? new Date(inputDateStr + 'T00:00:00') : new Date(NaN);
  const validInput = isNaN(parsed.getTime())
    ? new Date(ref.getTime() - 196 * 86400000)
    : parsed;

  const cycleAdjustment = (cycleLength || 28) - 28;
  let lmp: Date;
  let edd: Date;
  let conception: Date;

  if (method === 'lmp') {
    lmp = new Date(validInput.getTime() + cycleAdjustment * 86400000);
    edd = new Date(lmp.getTime() + 280 * 86400000);
    conception = new Date(lmp.getTime() + 14 * 86400000);
  } else if (method === 'edd') {
    edd = new Date(validInput.getTime());
    lmp = new Date(edd.getTime() - 280 * 86400000);
    conception = new Date(lmp.getTime() + 14 * 86400000);
  } else {
    conception = new Date(validInput.getTime() - ivfDay * 86400000);
    lmp = new Date(conception.getTime() - 14 * 86400000);
    edd = new Date(lmp.getTime() + 280 * 86400000);
  }

  const diffMs = ref.getTime() - lmp.getTime();
  const rawTotalDays = Math.floor(diffMs / 86400000);
  const totalDays = Math.max(0, Math.min(294, rawTotalDays));
  const weeks = Math.floor(totalDays / 7);
  const days = totalDays % 7;
  const remainingDays = Math.max(0, 280 - totalDays);

  let trimester: 1 | 2 | 3 = 1;
  let trimesterLabel = 'Tam cá nguyệt 1';
  if (weeks >= 28) {
    trimester = 3;
    trimesterLabel = 'Tam cá nguyệt 3';
  } else if (weeks >= 14) {
    trimester = 2;
    trimesterLabel = 'Tam cá nguyệt 2';
  }

  const progressPercent = Math.min(100, Math.max(2, Math.round((totalDays / 280) * 100)));

  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    lmpDate: fmt(lmp),
    eddDate: fmt(edd),
    conceptionDate: fmt(conception),
    totalDays,
    weeks,
    days,
    remainingDays,
    trimester,
    trimesterLabel,
    progressPercent,
  };
}

export interface WeightGainAnalysis {
  bmi: number;
  bmiCategory: 'underweight' | 'normal' | 'overweight' | 'obese';
  bmiLabel: string;
  totalRecommendedMin: number;
  totalRecommendedMax: number;
  expectedMinAtWeek: number;
  expectedMaxAtWeek: number;
  actualGain: number;
  status: 'below' | 'optimal' | 'above';
  statusTitle: string;
  friendlyAdvice: string;
  weeklyCurve: { week: number; minGain: number; maxGain: number }[];
}

// TODO: cần bác sĩ duyệt ngưỡng tăng cân theo BMI
export function analyzeWeightGain(
  heightCm: number,
  prePregnancyWeightKg: number,
  currentWeightKg: number,
  gestationalWeek: number
): WeightGainAnalysis {
  const hMeter = Math.max(1.2, (heightCm || 158) / 100);
  const preW = prePregnancyWeightKg || 50;
  const curW = currentWeightKg || preW;
  const bmi = Number((preW / (hMeter * hMeter)).toFixed(1));
  const actualGain = Number((curW - preW).toFixed(1));

  let bmiCategory: WeightGainAnalysis['bmiCategory'] = 'normal';
  let bmiLabel = 'BMI trước bầu 18.5 – 24.9';
  let totalMin = 11.5;
  let totalMax = 16.0;
  let weeklyRateMin = 0.35;
  let weeklyRateMax = 0.5;

  if (bmi < 18.5) {
    bmiCategory = 'underweight';
    bmiLabel = 'Nhẹ cân trước bầu (BMI < 18.5)';
    totalMin = 12.5;
    totalMax = 18.0;
    weeklyRateMin = 0.44;
    weeklyRateMax = 0.58;
  } else if (bmi >= 25 && bmi < 30) {
    bmiCategory = 'overweight';
    bmiLabel = 'Thừa cân trước bầu (BMI 25 – 29.9)';
    totalMin = 7.0;
    totalMax = 11.5;
    weeklyRateMin = 0.23;
    weeklyRateMax = 0.33;
  } else if (bmi >= 30) {
    bmiCategory = 'obese';
    bmiLabel = 'BMI trước bầu ≥ 30';
    totalMin = 5.0;
    totalMax = 9.0;
    weeklyRateMin = 0.17;
    weeklyRateMax = 0.27;
  }

  const calcExpectedForWeek = (w: number) => {
    if (w <= 13) {
      const ratio = w / 13;
      return {
        min: Number((0.5 * ratio).toFixed(1)),
        max: Number((2.0 * ratio).toFixed(1)),
      };
    }
    const extraWeeks = w - 13;
    return {
      min: Number((0.5 + extraWeeks * weeklyRateMin).toFixed(1)),
      max: Number((2.0 + extraWeeks * weeklyRateMax).toFixed(1)),
    };
  };

  const expected = calcExpectedForWeek(gestationalWeek);
  let status: WeightGainAnalysis['status'] = 'optimal';
  let statusTitle = 'Mức tăng cân nằm trong khoảng tham khảo';
  let friendlyAdvice = `Ở tuần ${gestationalWeek}, mẹ đã tăng ${actualGain} kg (khoảng tham khảo: ${expected.min} – ${expected.max} kg). Mẹ duy trì chế độ ăn đa dạng và trao đổi thêm với bác sĩ khi đi khám nhé.`;

  if (actualGain < expected.min) {
    const diff = Number((expected.min - actualGain).toFixed(1));
    status = 'below';
    statusTitle = `Thấp hơn khoảng tham khảo ${diff} kg`;
    friendlyAdvice = `Ở tuần ${gestationalWeek}, khoảng tăng cân tham khảo là ${expected.min} – ${expected.max} kg. Mẹ có thể hỏi thêm ý kiến bác sĩ về chế độ dinh dưỡng trong lần khám tới nhé.`;
  } else if (actualGain > expected.max) {
    const diff = Number((actualGain - expected.max).toFixed(1));
    status = 'above';
    statusTitle = `Cao hơn khoảng tham khảo ${diff} kg`;
    friendlyAdvice = `Ở tuần ${gestationalWeek}, khoảng tăng cân tham khảo là ${expected.min} – ${expected.max} kg. Mẹ hãy trao đổi cùng bác sĩ để điều chỉnh thực đơn phù hợp nhé.`;
  }

  const weeklyCurve: { week: number; minGain: number; maxGain: number }[] = [];
  for (let w = 4; w <= 40; w += 4) {
    const range = calcExpectedForWeek(w);
    weeklyCurve.push({ week: w, minGain: range.min, maxGain: range.max });
  }

  return {
    bmi,
    bmiCategory,
    bmiLabel,
    totalRecommendedMin: totalMin,
    totalRecommendedMax: totalMax,
    expectedMinAtWeek: expected.min,
    expectedMaxAtWeek: expected.max,
    actualGain,
    status,
    statusTitle,
    friendlyAdvice,
    weeklyCurve,
  };
}

export interface OgttEvaluation {
  fastingValue: number;
  oneHourValue: number;
  twoHourValue: number;
  fastingHigh: boolean;
  oneHourHigh: boolean;
  twoHourHigh: boolean;
  elevatedCount: number;
  isGdm: boolean;
  headline: string;
  friendlyExplanation: string;
  dietTips: string[];
}

// TODO: cần bác sĩ duyệt ngưỡng đường huyết OGTT 75g
export const OGTT_THRESHOLD_FASTING_MMOL = 5.1; // TODO: cần bác sĩ duyệt
export const OGTT_THRESHOLD_1H_MMOL = 10.0; // TODO: cần bác sĩ duyệt
export const OGTT_THRESHOLD_2H_MMOL = 8.5; // TODO: cần bác sĩ duyệt

export function classifyOgtt(
  fasting: number,
  oneHour: number,
  twoHour: number,
  unit: 'mmol' | 'mgdl' = 'mmol'
): OgttEvaluation {
  const fMmol = unit === 'mgdl' ? Number((fasting / 18).toFixed(2)) : fasting;
  const h1Mmol = unit === 'mgdl' ? Number((oneHour / 18).toFixed(2)) : oneHour;
  const h2Mmol = unit === 'mgdl' ? Number((twoHour / 18).toFixed(2)) : twoHour;

  const fastingHigh = fMmol >= OGTT_THRESHOLD_FASTING_MMOL;
  const oneHourHigh = h1Mmol >= OGTT_THRESHOLD_1H_MMOL;
  const twoHourHigh = h2Mmol >= OGTT_THRESHOLD_2H_MMOL;

  const elevatedCount = [fastingHigh, oneHourHigh, twoHourHigh].filter(Boolean).length;
  const isGdm = elevatedCount >= 1;

  if (!isGdm) {
    return {
      fastingValue: fMmol,
      oneHourValue: h1Mmol,
      twoHourValue: h2Mmol,
      fastingHigh,
      oneHourHigh,
      twoHourHigh,
      elevatedCount: 0,
      isGdm: false,
      headline: 'Cả 3 chỉ số nằm dưới ngưỡng tham khảo',
      friendlyExplanation:
        'Các chỉ số đường huyết mẹ nhập hiện nằm dưới ngưỡng tham khảo. Bác sĩ khám trực tiếp sẽ là người đọc kết quả chính thức cho mẹ.',
      dietTips: [
        'Ưu tiên ngũ cốc nguyên hạt, rau xanh và đạm lành mạnh.',
        'Đi bộ nhẹ nhàng 15–20 phút sau bữa ăn chính nếu bác sĩ cho phép.',
      ],
    };
  }

  return {
    fastingValue: fMmol,
    oneHourValue: h1Mmol,
    twoHourValue: h2Mmol,
    fastingHigh,
    oneHourHigh,
    twoHourHigh,
    elevatedCount,
    isGdm: true,
    headline: `Có ${elevatedCount}/3 chỉ số chạm hoặc vượt ngưỡng tham khảo`,
    friendlyExplanation:
      'Mẹ hãy mang phiếu xét nghiệm này trao đổi trực tiếp với bác sĩ để được tư vấn chế độ dinh dưỡng và hướng theo dõi phù hợp.',
    dietTips: [
      'Chia nhỏ bữa ăn theo hướng dẫn của bác sĩ.',
      'Hạn chế đồ uống có đường và tinh bột tinh chế.',
      'Mang kết quả này hỏi bác sĩ ở buổi khám gần nhất.',
    ],
  };
}

// --- Doppler động mạch rốn ---

export const DOPPLER_UMB_SD_HIGH = 3.0; // TODO: cần bác sĩ duyệt
export const DOPPLER_UMB_PI_HIGH = 1.4; // TODO: cần bác sĩ duyệt

export interface DopplerFlag {
  abnormal: boolean;
  message: string;
}

/** Chỉ đánh giá ngưỡng khi tuần thai >= 30; sớm hơn tỉ lệ S/D tự nhiên cao hơn. */
export function flagUmbilicalDoppler(
  gaWeeks: number,
  umbASd?: number,
  umbAPi?: number
): DopplerFlag {
  if (gaWeeks < 30) return { abnormal: false, message: '' };
  const sdHigh = umbASd !== undefined && umbASd >= DOPPLER_UMB_SD_HIGH;
  const piHigh = umbAPi !== undefined && umbAPi >= DOPPLER_UMB_PI_HIGH;
  if (sdHigh || piHigh) {
    const parts: string[] = [];
    if (sdHigh) parts.push(`S/D = ${umbASd}`);
    if (piHigh) parts.push(`PI = ${umbAPi}`);
    return {
      abnormal: true,
      message: `Chỉ số Doppler (${parts.join(', ')}) chạm hoặc vượt ngưỡng tham khảo. Mẹ hãy trao đổi với bác sĩ trong lần khám tới.`,
    };
  }
  return { abnormal: false, message: '' };
}

// --- Xét nghiệm nước tiểu ---

export type UrineDipstickLevel = 'neg' | 'trace' | '1+' | '2+' | '3+' | '4+';

export interface UrineFlag {
  proteinPositive: boolean;
  glucosePositive: boolean;
  message: string;
}

const URINE_POSITIVE_LEVELS: UrineDipstickLevel[] = ['1+', '2+', '3+', '4+'];

export function flagUrineDipstick(
  protein?: UrineDipstickLevel,
  glucose?: UrineDipstickLevel
): UrineFlag {
  const proteinPositive = protein !== undefined && URINE_POSITIVE_LEVELS.includes(protein);
  const glucosePositive = glucose !== undefined && URINE_POSITIVE_LEVELS.includes(glucose);
  if (proteinPositive || glucosePositive) {
    const parts: string[] = [];
    if (proteinPositive) parts.push(`protein ${protein}`);
    if (glucosePositive) parts.push(`glucose ${glucose}`);
    return {
      proteinPositive,
      glucosePositive,
      message: `Xét nghiệm nước tiểu (${parts.join(', ')}) có kết quả dương tính. Mẹ hãy trao đổi với bác sĩ để được đánh giá thêm.`,
    };
  }
  return { proteinPositive: false, glucosePositive: false, message: '' };
}

export interface PreeclampsiaRiskFactors {
  firstPregnancy: boolean;
  ageOver35: boolean;
  bmiOver30: boolean;
  familyHistoryPE: boolean;
  intervalOver10Years: boolean;
  twinPregnancy: boolean;
  previousPE: boolean;
  chronicHypertension: boolean;
  preExistingDiabetes: boolean;
  kidneyOrAutoimmune: boolean;
}

export interface PreeclampsiaResult {
  highRiskCount: number;
  moderateRiskCount: number;
  recommendationLevel: 'low' | 'discuss_aspirin' | 'high_priority_aspirin';
  headline: string;
  friendlyMessage: string;
  actionChecklist: string[];
}

// TODO: cần bác sĩ duyệt bảng câu hỏi yếu tố nguy cơ tiền sản giật
export function analyzePreeclampsia(factors: PreeclampsiaRiskFactors): PreeclampsiaResult {
  const highKeys: (keyof PreeclampsiaRiskFactors)[] = [
    'previousPE',
    'chronicHypertension',
    'preExistingDiabetes',
    'kidneyOrAutoimmune',
    'twinPregnancy',
  ];
  const modKeys: (keyof PreeclampsiaRiskFactors)[] = [
    'firstPregnancy',
    'ageOver35',
    'bmiOver30',
    'familyHistoryPE',
    'intervalOver10Years',
  ];

  const highRiskCount = highKeys.filter((k) => factors[k]).length;
  const moderateRiskCount = modKeys.filter((k) => factors[k]).length;

  if (highRiskCount >= 1 || moderateRiskCount >= 2) {
    return {
      highRiskCount,
      moderateRiskCount,
      recommendationLevel: 'high_priority_aspirin',
      headline: `Ghi nhận ${
        highRiskCount > 0
          ? `${highRiskCount} yếu tố nguy cơ chính`
          : `${moderateRiskCount} yếu tố nguy cơ trung bình`
      }`,
      friendlyMessage:
        'Mẹ có yếu tố tiền sử cần lưu ý. Mẹ hãy trao đổi sớm với bác sĩ sản khoa trong lần khám tới để bác sĩ đánh giá và chỉ định sàng lọc phù hợp.',
      actionChecklist: [
        'Trao đổi với bác sĩ về xét nghiệm sàng lọc tiền sản giật quý 1.',
        'Tuyệt đối không tự ý dùng bất kỳ thuốc dự phòng nào khi chưa có đơn của bác sĩ.',
        'Đo và ghi nhận huyết áp đều đặn mỗi lần đi khám thai.',
      ],
    };
  }

  if (moderateRiskCount === 1) {
    return {
      highRiskCount: 0,
      moderateRiskCount: 1,
      recommendationLevel: 'discuss_aspirin',
      headline: 'Ghi nhận 1 yếu tố tiền sử cần lưu ý',
      friendlyMessage:
        'Mẹ hãy thông báo yếu tố này cho bác sĩ trong buổi khám thai định kỳ để bác sĩ theo dõi huyết áp và tư vấn cụ thể.',
      actionChecklist: [
        'Khám thai và đo huyết áp đầy đủ theo lịch hẹn của bác sĩ.',
      ],
    };
  }

  return {
    highRiskCount: 0,
    moderateRiskCount: 0,
    recommendationLevel: 'low',
    headline: 'Chưa ghi nhận yếu tố nguy cơ từ danh sách trên',
    friendlyMessage:
      'Hiện tại mẹ chưa đánh dấu yếu tố nguy cơ nào trong danh sách. Mẹ vẫn nhớ đo huyết áp định kỳ mỗi lần đi khám thai nhé.',
    actionChecklist: [
      'Đo huyết áp và kiểm tra nước tiểu định kỳ vào mỗi lần khám thai.',
    ],
  };
}
