import { AudioTrackType } from '../utils/audioSynth';

export interface WeeklyMilestone {
  week: number;
  fruitName: string;
  fruitEmoji: string;
  lengthCm: string;
  weightGrams: string;
  babyDevelopment: string;
  momTip: string;
  dailyExercise: string;
  dailyMenu: string;
  warningSign: string;
  approvedBy?: string;
  source?: string;
}

// TODO: cần bác sĩ duyệt nội dung phát triển từng tuần
export const WEEKLY_MILESTONES: Record<number, WeeklyMilestone> = {
  4: {
    week: 4,
    fruitName: 'Hạt anh túc nhỏ xinh',
    fruitEmoji: '🌱',
    lengthCm: 'khoảng 0.2 cm',
    weightGrams: 'dưới 1 g (trung bình)',
    babyDevelopment:
      'Phôi thai vừa làm tổ ấm áp trong tử cung của mẹ và bắt đầu phân chia các lớp tế bào đầu tiên.',
    momTip:
      'Mẹ hãy hỏi bác sĩ về việc bổ sung Acid Folic mỗi ngày và nghỉ ngơi hợp lý nhé.',
    dailyExercise: 'Đi bộ thong thả 15 phút quanh nhà và hít thở sâu.',
    dailyMenu: 'Cháo cá chép đậu xanh, rau bina luộc, cam tươi.',
    warningSign: 'Ra máu âm đạo đỏ tươi kèm đau quặn bụng dưới một bên.',
  },
  8: {
    week: 8,
    fruitName: 'Quả mâm xôi ngọt ngào',
    fruitEmoji: '🍓',
    lengthCm: 'khoảng 1.6 cm',
    weightGrams: 'khoảng 1 g (trung bình)',
    babyDevelopment:
      'Tim bé đã bắt đầu đập nhịp nhàng, các ngón tay ngón chân nhỏ xíu đang dần hình thành.',
    momTip:
      'Nếu mẹ bị nghén buổi sáng, hãy chia nhỏ bữa ăn và nhấm nháp bánh quy lạt trước khi ngồi dậy.',
    dailyExercise: 'Tập hít thở bụng nhẹ nhàng 5 phút giúp giảm buồn nôn.',
    dailyMenu: 'Bánh mì nguyên cám, súp gà nấm hương, trà gừng ấm.',
    warningSign: 'Nôn nghén liên tục không ăn uống được gì trong 24 giờ.',
  },
  12: {
    week: 12,
    fruitName: 'Quả chanh vàng',
    fruitEmoji: '🍋',
    lengthCm: 'khoảng 5.4 cm',
    weightGrams: 'khoảng 14 g (trung bình)',
    babyDevelopment:
      'Bé đã có đầy đủ các cơ quan chính và bắt đầu biết co duỗi chân tay trong bụng mẹ.',
    momTip:
      'Tuần 11–13 là thời điểm quan trọng để mẹ đi siêu âm đo độ mờ da gáy và làm xét nghiệm sàng lọc quý 1.',
    dailyExercise: 'Chuỗi vận động giãn vai gáy và xoay cổ chân nhẹ nhàng.',
    dailyMenu: 'Cá hồi áp chảo, bông cải xanh hấp, cơm gạo lứt, sữa chua.',
    warningSign: 'Ra dịch hồng hoặc nâu kèm đau tức vùng thắt lưng kéo dài.',
  },
  16: {
    week: 16,
    fruitName: 'Quả bơ sáp',
    fruitEmoji: '🥑',
    lengthCm: 'khoảng 11.6 cm',
    weightGrams: 'khoảng 100 g (trung bình)',
    babyDevelopment:
      'Tai bé bắt đầu phát triển hoàn thiện hơn và dần cảm nhận được âm thanh trầm ấm từ mẹ.',
    momTip:
      'Mẹ có thể trò chuyện, đọc truyện hoặc bật nhạc êm dịu mỗi tối để thư giãn cùng bé.',
    dailyExercise: 'Bài tập nghiêng khung chậu nhẹ nhàng giảm mỏi lưng.',
    dailyMenu: 'Thịt bò xào đậu que, canh cua rau đay, bơ dầm sữa tươi ít đường.',
    warningSign: 'Đau nhói bụng dưới hoặc sốt cao.',
  },
  20: {
    week: 20,
    fruitName: 'Quả chuối chín',
    fruitEmoji: '🍌',
    lengthCm: 'khoảng 25 cm',
    weightGrams: 'khoảng 300 g (trung bình)',
    babyDevelopment:
      'Chúc mừng mẹ đã đi được nửa chặng đường! Bé bắt đầu máy rõ hơn và tập phản xạ nuốt nước ối.',
    momTip:
      'Đừng quên lịch siêu âm hình thái học ở mốc 20–22 tuần để bác sĩ khảo sát chi tiết các cơ quan của bé.',
    dailyExercise: 'Tập cơ sàn chậu Kegel nhẹ nhàng mỗi ngày.',
    dailyMenu: 'Tôm rim thịt nạc, canh bí đỏ đậu phộng, ổi tươi.',
    warningSign: 'Cơn gò tử cung cứng bụng lặp lại hoặc ra dịch âm đạo bất thường.',
  },
  24: {
    week: 24,
    fruitName: 'Bắp ngô ngọt',
    fruitEmoji: '🌽',
    lengthCm: 'khoảng 30 cm',
    weightGrams: 'khoảng 600 g (trung bình)',
    babyDevelopment:
      'Phổi bé đang phát triển các nhánh phế nang và gương mặt bé đã có lông mày, lông mi rõ nét.',
    momTip:
      'Từ tuần 24–28, mẹ nhớ hỏi bác sĩ về lịch xét nghiệm dung nạp đường huyết 75g (OGTT) nhé.',
    dailyExercise: 'Đi bộ thong thả 15–20 phút sau bữa tối.',
    dailyMenu: 'Ức gà nướng sốt mè, salad rau xanh dầu ô liu, khoai lang hấp.',
    warningSign: 'Phù đột ngột ở mặt và bàn tay kèm đau đầu hoặc hoa mắt.',
  },
  28: {
    week: 28,
    fruitName: 'Quả dừa tươi',
    fruitEmoji: '🥥',
    lengthCm: 'khoảng 37 cm',
    weightGrams: 'khoảng 1 kg (trung bình)',
    babyDevelopment:
      'Bé đã nặng khoảng 1 kg (trung bình), biết chớp mắt, nhận biết ánh sáng qua thành bụng mẹ và có chu kỳ ngủ – thức rõ ràng.',
    momTip:
      'Mẹ bắt đầu thói quen đếm thai máy mỗi ngày để theo dõi nhịp cử động quen thuộc của bé nhé.',
    dailyExercise: 'Kê chân lên gối mềm mỗi tối giúp giảm phù chân và mỏi bắp chân.',
    dailyMenu: 'Cá thu kho, canh rau ngót thịt bằm, hạt óc chó và sữa hạt không đường.',
    warningSign: 'Bé cử động ít hơn mọi ngày hoặc mẹ bị đau đầu, mờ mắt.',
  },
  32: {
    week: 32,
    fruitName: 'Quả dứa mật',
    fruitEmoji: '🍍',
    lengthCm: 'khoảng 42 cm',
    weightGrams: 'khoảng 1.7 kg (trung bình)',
    babyDevelopment:
      'Lớp mỡ dưới da bé dày lên giúp bé bầu bĩnh hơn, nhiều bé bắt đầu xoay đầu về phía khung chậu.',
    momTip:
      'Nằm nghiêng khi ngủ và kê gối đỡ bụng giúp mẹ dễ chịu hơn trong những tuần cuối.',
    dailyExercise: 'Tư thế Con Mèo - Con Bò nhẹ nhàng giúp giảm áp lực cột sống.',
    dailyMenu: 'Thịt heo luộc cuốn rau xanh, canh sườn nấu củ sen, táo.',
    warningSign: 'Ra máu âm đạo bất ngờ hoặc rỉ nước ối.',
  },
  36: {
    week: 36,
    fruitName: 'Quả đu đủ chín',
    fruitEmoji: '🍈',
    lengthCm: 'khoảng 47 cm',
    weightGrams: 'khoảng 2.6 kg (trung bình)',
    babyDevelopment:
      'Các cơ quan của bé gần như hoàn thiện, sẵn sàng cho cuộc sống bên ngoài bụng mẹ.',
    momTip:
      'Mẹ hãy kiểm tra lại túi đồ đi sinh và lưu sẵn số điện thoại bác sĩ, bệnh viện cho cả nhà nhé!',
    dailyExercise: 'Tập hít thở sâu và thư giãn vùng khung chậu.',
    dailyMenu: 'Cá chép hấp gừng, rau lang luộc, chè mè đen ấm.',
    warningSign: 'Cơn co tử cung đều đặn, vỡ ối hoặc thai máy giảm.',
  },
  40: {
    week: 40,
    fruitName: 'Quả dưa hấu tròn',
    fruitEmoji: '🍉',
    lengthCm: 'khoảng 51 cm',
    weightGrams: 'khoảng 3.4 kg (trung bình)',
    babyDevelopment:
      'Bé yêu đã đủ ngày đủ tháng, sẵn sàng chào đời trong vòng tay yêu thương của gia đình!',
    momTip:
      'Giữ tâm lý thư giãn, theo dõi cơn co tử cung và cử động thai đều đặn mỗi ngày.',
    dailyExercise: 'Đi bộ nhẹ trong nhà và tập thở đều.',
    dailyMenu: 'Các món ăn mềm dễ tiêu, giàu năng lượng để chuẩn bị đi sinh.',
    warningSign: 'Ra nhớt hồng kèm cơn co đều, vỡ ối hoặc bé cử động ít hơn thường ngày.',
  },
};

export function getMilestoneForWeek(week: number): WeeklyMilestone {
  const keys = Object.keys(WEEKLY_MILESTONES)
    .map(Number)
    .sort((a, b) => a - b);
  let closest = keys[0];
  for (const k of keys) {
    if (k <= week) closest = k;
  }
  const base = WEEKLY_MILESTONES[closest];
  return {
    ...base,
    week,
  };
}

export interface AntenatalMilestone {
  id: string;
  weekRange: string;
  weekStart: number;
  weekEnd: number;
  title: string;
  trimester: 1 | 2 | 3;
  tests: string[];
  sourceNote: string;
}

// TODO: cần bác sĩ duyệt danh mục 8 mốc khám thai
export const ANTENATAL_SCHEDULE: AntenatalMilestone[] = [
  {
    id: 'm1',
    weekRange: '6–8',
    weekStart: 6,
    weekEnd: 8,
    title: 'Khám xác nhận thai & tim thai',
    trimester: 1,
    tests: [
      'Siêu âm xác định vị trí túi thai và tim thai',
      'Khai thác tiền sử sản khoa, đo huyết áp, cân nặng ban đầu',
      'Tư vấn chế độ dinh dưỡng và bổ sung vi chất quý 1',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm2',
    weekRange: '11–13',
    weekStart: 11,
    weekEnd: 13,
    title: 'Độ mờ da gáy & Sàng lọc quý 1',
    trimester: 1,
    tests: [
      'Siêu âm đo khoảng sáng sau gáy (NT) và khảo sát hình thái sớm',
      'Xét nghiệm sàng lọc bất thường nhiễm sắc thể theo chỉ định bác sĩ',
      'Sàng lọc nguy cơ tiền sản giật quý 1 và xét nghiệm máu tổng quát mẹ',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm3',
    weekRange: '16–18',
    weekStart: 16,
    weekEnd: 18,
    title: 'Theo dõi phát triển & Tiêm phòng',
    trimester: 2,
    tests: [
      'Khám thai định kỳ: Đo huyết áp, cân nặng, nghe tim thai, xét nghiệm nước tiểu',
      'Xét nghiệm sàng lọc quý 2 (nếu chưa thực hiện ở quý 1)',
      'Tư vấn lịch tiêm phòng uốn ván theo tiền sử tiêm chủng của mẹ',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm4',
    weekRange: '20–22',
    weekStart: 20,
    weekEnd: 22,
    title: 'Siêu âm hình thái học quý 2',
    trimester: 2,
    tests: [
      'Siêu âm hình thái học khảo sát chi tiết cấu trúc tim, não, cột sống, mặt và tứ chi bé',
      'Đo chiều dài kênh cổ tử cung tầm soát nguy cơ sinh non',
      'Kiểm tra nước tiểu & huyết áp của mẹ',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm5',
    weekRange: '24–28',
    weekStart: 24,
    weekEnd: 28,
    title: 'Tầm soát Đường huyết thai kỳ (OGTT)',
    trimester: 2,
    tests: [
      'Nghiệm pháp dung nạp đường 75g (OGTT - lấy máu 3 thời điểm: lúc đói, sau 1 giờ, sau 2 giờ)',
      'Kiểm tra lịch tiêm phòng mũi tiếp theo',
      'Hướng dẫn mẹ cách theo dõi và đếm cử động thai hàng ngày từ tuần 28',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm6',
    weekRange: '30–32',
    weekStart: 30,
    weekEnd: 32,
    title: 'Siêu âm tăng trưởng & Doppler quý 3',
    trimester: 3,
    tests: [
      'Siêu âm đánh giá tốc độ tăng trưởng thai nhi (EFW, AC) và Doppler mạch máu',
      'Xác định ngôi thai, vị trí bánh nhau và lượng nước ối (AFI)',
      'Đo huyết áp và xét nghiệm nước tiểu theo dõi tiền sản giật',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm7',
    weekRange: '35–37',
    weekStart: 35,
    weekEnd: 37,
    title: 'Xét nghiệm trước sinh & Chuẩn bị hồ sơ sinh',
    trimester: 3,
    tests: [
      'Xét nghiệm tầm soát Liên cầu khuẩn nhóm B (GBS) theo chỉ định',
      'Đo biểu đồ tim thai và cơn gò tử cung (CTG)',
      'Hoàn tất hồ sơ xét nghiệm trước sinh',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
  {
    id: 'm8',
    weekRange: '38–40',
    weekStart: 38,
    weekEnd: 40,
    title: 'Khám theo dõi sát chờ đón bé chào đời',
    trimester: 3,
    tests: [
      'Đo CTG theo dõi tim thai và cơn gò tử cung định kỳ',
      'Siêu âm kiểm tra lượng nước ối, ngôi thai và ước lượng cân nặng bé',
      'Tư vấn các dấu hiệu chuyển dạ cần nhập viện ngay',
    ],
    sourceNote: 'Đang chờ bác sĩ duyệt',
  },
];

export type ArticleCategory = 'Dinh dưỡng' | 'Vận động' | 'Tâm lý' | 'Chuẩn bị sinh';

export interface DiscoverItem {
  id: string;
  type: 'course' | 'article' | 'music' | 'podcast';
  category: ArticleCategory;
  title: string;
  subtitle: string;
  imageUrl: string;
  recommendedWeekMin: number;
  recommendedWeekMax: number;
  emoji: string;
  authorName?: string;
  publishedLabel?: string;
  audioType?: AudioTrackType;
  contentParagraphs: string[];
  keyTakeaways: string[];
  approvedBy?: string;
  source?: string;
}

export interface ArticleComment {
  id: string;
  articleId: string;
  authorName: string;
  isAnonymous: boolean;
  createdAtLabel: string;
  content: string;
  likesCount: number;
  likedByMe?: boolean;
}

export type CommunityReactionType = 'like' | 'love' | 'care' | 'wow' | 'sad';

export interface CommunityComment {
  id: string;
  authorName: string;
  authorHandle: string;
  isAnonymous: boolean;
  isMine?: boolean;
  createdAtLabel: string;
  content: string;
  likesCount: number;
  likedByMe?: boolean;
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorHandle: string;
  isAnonymous: boolean;
  isMine?: boolean;
  createdAtLabel: string;
  category: string;
  content: string;
  imageDataUrl?: string;
  imageCaption?: string;
  reactions: Record<CommunityReactionType, number>;
  userReaction: CommunityReactionType | null;
  comments: CommunityComment[];
  repostCount: number;
  repostedByMe?: boolean;
  shareCount: number;
  saveCount: number;
}

export const DISCOVER_CONTENT: DiscoverItem[] = [
  {
    id: 'a1',
    type: 'article',
    category: 'Dinh dưỡng',
    title: 'Thực đơn cân bằng dinh dưỡng cho mẹ bầu: Vào con không vào mẹ',
    subtitle:
      'Cách kết hợp nhóm đạm sạch, rau xanh đậm và tinh bột hấp thu chậm trong từng tam cá nguyệt để bé tăng cân chuẩn.',
    imageUrl: '/src/assets/images/article_nutrition_meal_1796026464506.jpg',
    recommendedWeekMin: 1,
    recommendedWeekMax: 40,
    emoji: '🥗',
    authorName: 'Ban Biên Tập Y Khoa MD Care',
    publishedLabel: 'Cập nhật mới nhất',
    approvedBy: 'BS. Sản phụ khoa thẩm định',
    source: 'Hướng dẫn Dinh dưỡng Thai kỳ',
    contentParagraphs: [
      'Chế độ dinh dưỡng trong thai kỳ không nằm ở việc ăn gấp đôi khẩu phần mà là nâng cao mật độ vi chất trong từng bữa ăn. Khi mẹ ưu tiên thực phẩm tươi nguyên bản, lượng đường huyết sau ăn sẽ ổn định hơn và dưỡng chất được truyền qua nhau thai hiệu quả hơn.',
      'Trong mỗi bữa chính, mẹ hãy áp dụng quy tắc đĩa ăn cân đối: một nửa đĩa là rau củ nhiều màu sắc (bông cải xanh, rau bina, cà rốt, bí đỏ), một phần tư là nguồn đạm chất lượng cao (cá hồi, thịt bò nạc, ức gà, trứng, đậu phụ) và một phần tư là tinh bột phức hợp (gạo lứt, khoai lang, yến mạch).',
      'Đối với các bữa phụ lúc 10 giờ sáng và 4 giờ chiều, mẹ nên chọn sữa chua không đường trộn các loại hạt (óc chó, hạnh nhân, hạt chia) hoặc trái cây ít ngọt như bơ, ổi, táo, bưởi thay vì bánh ngọt công nghiệp.',
      'Đừng quên duy trì 2–2,5 lít nước lọc và sữa mỗi ngày, đồng thời uống sắt, canxi và DHA cách nhau tối thiểu 2 giờ theo đúng hướng dẫn của bác sĩ để hấp thu tối đa.',
    ],
    keyTakeaways: [
      'Chia thành 3 bữa chính vừa phải và 2–3 bữa phụ lành mạnh trong ngày.',
      'Không uống viên Sắt và Canxi cùng một thời điểm vì sẽ cản trở hấp thu lẫn nhau.',
      'Ưu tiên cá nhỏ hoặc cá hồi 2–3 bữa/tuần để bổ sung Omega-3 tự nhiên cho trí não bé.',
    ],
  },
  {
    id: 'a4',
    type: 'article',
    category: 'Dinh dưỡng',
    title: 'Kiểm soát đường huyết thai kỳ: Mẹ bầu nên ăn gì và kiêng gì?',
    subtitle:
      'Hướng dẫn chọn thực phẩm chỉ số đường huyết thấp (GI thấp) giúp mẹ vượt qua nghiệm pháp dung nạp đường OGTT nhẹ nhàng.',
    imageUrl: '/src/assets/images/article_blood_sugar_fruits_1796026467037.jpg',
    recommendedWeekMin: 20,
    recommendedWeekMax: 36,
    emoji: '🥑',
    authorName: 'Chuyên mục Dinh dưỡng Sản khoa',
    publishedLabel: 'Dành cho Tam cá nguyệt 2 & 3',
    approvedBy: 'BS. Nội tiết & Sản khoa',
    source: 'Cẩm nang Đái tháo đường thai kỳ',
    contentParagraphs: [
      'Từ tuần 24 đến tuần 28, hormone từ bánh nhau có thể làm tăng đề kháng insulin khiến đường huyết của mẹ tăng cao. Việc điều chỉnh thứ tự ăn trong bữa ăn có thể giúp giảm đỉnh đường huyết sau ăn tới 30%.',
      'Mẹ hãy bắt đầu bữa ăn bằng một bát rau luộc hoặc canh rau trước, sau đó ăn tới phần thịt cá, và cuối cùng mới ăn cơm hoặc tinh bột. Chất xơ từ rau sẽ tạo lớp màng làm chậm tốc độ hấp thu đường vào máu.',
      'Hạn chế nước ép trái cây đóng hộp, trà sữa và nước mía vì lượng đường lỏng hấp thu cực nhanh. Thay vào đó, mẹ hãy ăn trái cây nguyên múi để giữ trọn chất xơ.',
    ],
    keyTakeaways: [
      'Thứ tự ăn vàng: Ăn rau xanh trước -> Ăn đạm (thịt, cá, trứng) -> Ăn tinh bột sau cùng.',
      'Đi bộ nhẹ nhàng 10–15 phút sau bữa ăn chính 30 phút giúp hạ đường huyết tự nhiên.',
    ],
  },
  {
    id: 'a2',
    type: 'article',
    category: 'Vận động',
    title: '5 bài tập giãn cơ nhẹ nhàng giúp mẹ bầu giảm đau lưng và ngủ sâu giấc',
    subtitle:
      'Chuỗi vận động mỗi tối tại nhà giúp giải tỏa áp lực cột sống thắt lưng và hạn chế chuột rút bắp chân.',
    imageUrl: '/src/assets/images/article_prenatal_yoga_1796026466750.jpg',
    recommendedWeekMin: 12,
    recommendedWeekMax: 40,
    emoji: '🧘‍♀️',
    authorName: 'Chuyên gia Vật lý trị liệu Sản khoa',
    publishedLabel: 'Hướng dẫn thực hành',
    approvedBy: 'BS. Sản phụ khoa thẩm định',
    source: 'Y học Vận động Thai kỳ',
    contentParagraphs: [
      'Khi tử cung lớn dần, trọng tâm cơ thể mẹ chuyển về phía trước khiến cơ vùng thắt lưng và dây chằng chậu luôn phải căng ra để giữ thăng bằng. Duy trì giãn cơ nhẹ nhàng trước khi ngủ sẽ giúp giải phóng sự căng cứng này.',
      'Tư thế Con Mèo – Con Bò (Cat-Cow) là bài tập lý tưởng nhất: mẹ chống hai tay và đầu gối trên thảm êm, hít vào nâng nhẹ ngực, thở ra cuộn nhẹ lưng lên trên giúp em bé nằm ở vị trí thoải mái hơn.',
      'Ngoài ra, trước khi nằm xuống giường, mẹ hãy xoay tròn cổ chân 15 vòng mỗi bên và kê một chiếc gối mềm dưới bắp chân để máu tĩnh mạch lưu thông về tim dễ dàng, ngăn ngừa phù chân và chuột rút ban đêm.',
    ],
    keyTakeaways: [
      'Luôn tập trên thảm chống trượt và hít thở đều, tuyệt đối không nín thở khi tập.',
      'Dừng tập ngay và nghỉ ngơi nếu thấy bụng gò cứng, hoa mắt hoặc khó thở.',
    ],
  },
  {
    id: 'a5',
    type: 'article',
    category: 'Vận động',
    title: 'Đi bộ và tập Kegel đúng cách trong 3 tháng cuối giúp mẹ dễ sinh thường',
    subtitle:
      'Tăng cường độ dẻo dai cho nhóm cơ sàn chậu và khung chậu để quá trình chuyển dạ diễn ra thuận lợi, nhanh hồi phục.',
    imageUrl: '/src/assets/images/article_prenatal_yoga_1796026466750.jpg',
    recommendedWeekMin: 26,
    recommendedWeekMax: 40,
    emoji: '🚶‍♀️',
    authorName: 'Ban Biên Tập Y Khoa MD Care',
    publishedLabel: 'Tam cá nguyệt thứ 3',
    approvedBy: 'BS. Sản phụ khoa thẩm định',
    source: 'Hướng dẫn Tiền sản',
    contentParagraphs: [
      'Nhóm cơ sàn chậu đóng vai trò như một chiếc võng nâng đỡ tử cung, bàng quang và trực tràng. Khi tập Kegel đều đặn từ tam cá nguyệt thứ hai và thứ ba, mẹ sẽ kiểm soát hơi rặn tốt hơn khi sinh và giảm hẳn tình trạng són tiểu sau sinh.',
      'Cách thực hiện rất đơn giản: mẹ thả lỏng cơ bụng và cơ đùi, siết nhẹ cơ sàn chậu (giống cảm giác nín tiểu) giữ trong 5 giây rồi thả lỏng hoàn toàn 5 giây. Thực hiện 10 lần mỗi hiệp, 2–3 hiệp mỗi ngày.',
      'Kết hợp đi bộ thong thả mỗi chiều trong không gian thoáng mát sẽ giúp đầu bé dễ dàng chúc xuống khung chậu ở những tuần cuối.',
    ],
    keyTakeaways: [
      'Không tập Kegel trong lúc đang đi tiểu để tránh gây ứ đọng nước tiểu.',
      'Mang giày đế mềm, chống trượt và luôn mang theo chai nước nhỏ khi đi bộ.',
    ],
  },
  {
    id: 'a3',
    type: 'article',
    category: 'Tâm lý',
    title: 'Ôm ấp cảm xúc mẹ bầu: Chăm sóc sức khỏe tinh thần trong suốt thai kỳ',
    subtitle:
      'Hiểu về sự thay đổi hormone, cách vượt qua nỗi lo âu trước sinh và gắn kết yêu thương cùng người bạn đời.',
    imageUrl: '/src/assets/images/article_emotional_wellness_1796026469685.jpg',
    recommendedWeekMin: 1,
    recommendedWeekMax: 40,
    emoji: '🌷',
    authorName: 'Chuyên gia Tâm lý Thai sản',
    publishedLabel: 'Chăm sóc tinh thần',
    approvedBy: 'ThS. Tâm lý Lâm sàng',
    source: 'Cẩm nang Tâm lý Mẹ bầu',
    contentParagraphs: [
      'Sự gia tăng mạnh mẽ của hormone Estrogen và Progesterone trong thai kỳ tác động trực tiếp lên các chất dẫn truyền thần kinh, khiến mẹ bầu đôi khi cảm thấy nhạy cảm, dễ tủi thân hoặc lo lắng về việc làm mẹ.',
      'Mẹ hãy nhớ rằng mọi cảm xúc của mẹ đều hoàn toàn tự nhiên và xứng đáng được lắng nghe. Thay vì giữ trong lòng, hãy trò chuyện thẳng thắn với chồng hoặc người thân về những điều khiến mẹ mệt mỏi để cùng san sẻ.',
      'Mỗi buổi tối, dành chút thời gian viết lại những dòng tâm sự vào Nhật ký thai kỳ, nghe một bản nhạc không lời êm dịu và đặt tay lên bụng trò chuyện cùng con sẽ giúp cơ thể tiết ra Oxytocin — hormone của sự bình an và hạnh phúc.',
    ],
    keyTakeaways: [
      'Ưu tiên giấc ngủ đủ 7–8 tiếng mỗi đêm và chợp mắt nhẹ vào buổi trưa.',
      'Tham gia cộng đồng các mẹ bầu cùng tháng dự sinh để chia sẻ và đồng cảm.',
    ],
  },
  {
    id: 'm_1',
    type: 'music',
    category: 'Tâm lý',
    title: 'Thai giáo âm nhạc: Giai điệu Hộp Nhạc & Piano giúp bé phát triển thính giác',
    subtitle:
      'Cách lựa chọn âm lượng, tần số âm thanh êm dịu từ tuần 16 để kích thích kết nối thần kinh thính giác và giúp mẹ thư giãn.',
    imageUrl: '/src/assets/images/article_prenatal_music_1796026469969.jpg',
    recommendedWeekMin: 16,
    recommendedWeekMax: 40,
    emoji: '🎵',
    authorName: 'Chuyên mục Thai giáo MD Care',
    publishedLabel: 'Thai giáo & Thư giãn',
    audioType: 'music_box',
    approvedBy: 'BS. Sản phụ khoa thẩm định',
    source: 'Thực hành Thai giáo An toàn',
    contentParagraphs: [
      'Từ khoảng tuần thứ 16–20 của thai kỳ, cấu trúc ốc tai của bé đã phát triển đủ để cảm nhận các rung động âm thanh trầm ấm truyền qua nước ối. Giọng nói dịu dàng của mẹ và ba cùng những bản nhạc không lời tiết tấu chậm là món quà tuyệt vời nhất cho bé.',
      'Khi nghe nhạc thai giáo, mẹ nên bật loa ngoài ở mức âm lượng vừa phải (dưới 50 dB, tương đương cuộc trò chuyện nhẹ nhàng) thay vì áp sát tai nghe vào thành bụng, vì nước ối có khả năng khuếch đại âm thanh.',
      'Khi mẹ cảm thấy thư thái, nhịp tim mẹ chậm lại và đều đặn hơn — chính trạng thái bình yên của mẹ là tín hiệu thai giáo tốt nhất giúp bé phát triển khỏe mạnh.',
    ],
    keyTakeaways: [
      'Ưu tiên mở loa ngoài với âm lượng êm dịu mỗi tối trước khi ngủ.',
      'Kết hợp trò chuyện hoặc đọc truyện ngắn cho bé nghe.',
    ],
  },
  {
    id: 'c1',
    type: 'course',
    category: 'Chuẩn bị sinh',
    title: 'Tuần 12: Siêu âm quý 1 & Đo độ mờ da gáy — Mẹ cần chuẩn bị gì?',
    subtitle:
      'Tìm hiểu ý nghĩa chỉ số khoảng sáng sau gáy (NT) và các xét nghiệm sàng lọc quan trọng trong 3 tháng đầu thai kỳ.',
    imageUrl: '/src/assets/images/article_emotional_wellness_1796026469685.jpg',
    recommendedWeekMin: 6,
    recommendedWeekMax: 16,
    emoji: '🎓',
    authorName: 'Hội đồng Y khoa MD Care',
    publishedLabel: 'Cột mốc Tam cá nguyệt 1',
    approvedBy: 'BS. Chẩn đoán Trước sinh',
    source: 'Hướng dẫn Khám thai Định kỳ',
    contentParagraphs: [
      'Khoảng thời gian từ tuần 11 đến 13 tuần 6 ngày là thời điểm vàng duy nhất trong thai kỳ để đo khoảng sáng sau gáy (NT) qua siêu âm. Sau tuần thứ 14, lớp dịch này sẽ tự hấp thu nên kết quả đo không còn chính xác nữa.',
      'Bên cạnh siêu âm đo độ mờ da gáy, bác sĩ sẽ tư vấn cho mẹ các xét nghiệm máu sàng lọc bất thường nhiễm sắc thể (như Double Test hoặc NIPT) cùng xét nghiệm tầm soát nguy cơ tiền sản giật quý 1.',
      'Mẹ không bắt buộc phải nhịn ăn khi đi siêu âm độ mờ da gáy, trừ khi bác sĩ hẹn làm kèm xét nghiệm đường huyết lúc đói. Hãy mặc trang phục rộng rãi và ghi sẵn các thắc mắc vào ứng dụng để hỏi bác sĩ.',
    ],
    keyTakeaways: [
      'Đặt lịch khám đúng trong khung 11 tuần 0 ngày đến 13 tuần 6 ngày.',
      'Mang theo các kết quả siêu âm đầu tiên để bác sĩ đối chiếu tuổi thai chính xác.',
    ],
  },
  {
    id: 'c2',
    type: 'course',
    category: 'Chuẩn bị sinh',
    title: 'Tuần 28: Cách theo dõi và đếm cử động thai hàng ngày chuẩn y khoa tại nhà',
    subtitle:
      'Phương pháp đếm 10 cử động trong 2 giờ giúp mẹ nhận biết sớm sức khỏe của bé trong 3 tháng cuối.',
    imageUrl: '/src/assets/images/article_prenatal_music_1796026469969.jpg',
    recommendedWeekMin: 24,
    recommendedWeekMax: 40,
    emoji: '💓',
    authorName: 'Hội đồng Y khoa MD Care',
    publishedLabel: 'Cột mốc Tam cá nguyệt 3',
    approvedBy: 'BS. Sản phụ khoa thẩm định',
    source: 'Hướng dẫn Theo dõi Thai máy',
    contentParagraphs: [
      'Từ tuần 28 trở đi, hệ thần kinh của bé đã trưởng thành hơn với chu kỳ ngủ – thức rõ rệt mỗi đợt. Theo dõi cử động thai hàng ngày là cách đơn giản và tin cậy nhất để mẹ biết bé vẫn đang khỏe mạnh trong buồng tử cung.',
      'Mỗi ngày, mẹ hãy chọn một khung giờ cố định khi bé thường thức (thường là sau bữa ăn tối), nằm nghiêng sang trái hoặc ngồi tựa lưng thoải mái và đếm từng đợt bé đạp, trườn hoặc xoay người.',
      'Một thai kỳ khỏe mạnh thông thường sẽ có tối thiểu 10 cử động riêng biệt trong vòng 2 giờ. Lưu ý rằng tiếng nấc cụt đều đặn của bé không được tính là một lần thai máy.',
    ],
    keyTakeaways: [
      'Mục tiêu chuẩn: Đạt ít nhất 10 cử động thai trong vòng 2 giờ.',
      'Đi khám ngay lập tức nếu bé cử động ít hơn 10 lần trong 2 giờ hoặc giảm hẳn so với mọi ngày.',
    ],
  },
  {
    id: 'c3',
    type: 'course',
    category: 'Chuẩn bị sinh',
    title: 'Chuẩn bị đi sinh: Phân biệt cơn gò chuyển dạ thật và dấu hiệu cần nhập viện ngay',
    subtitle:
      'Checklist nhận biết cơn gò chuyển dạ thật với cơn gò sinh lý Braxton Hicks và danh sách hồ sơ cần mang tới bệnh viện.',
    imageUrl: '/src/assets/images/article_birth_preparation_1796026470808.jpg',
    recommendedWeekMin: 30,
    recommendedWeekMax: 42,
    emoji: '🎀',
    authorName: 'Hội đồng Y khoa MD Care',
    publishedLabel: 'Hành trang đi sinh',
    approvedBy: 'BS. Sản phụ khoa thẩm định',
    source: 'Hướng dẫn Chuyển dạ & Sinh nở',
    contentParagraphs: [
      'Từ sau tuần 34, nhiều mẹ bắt đầu cảm nhận những cơn gò sinh lý (Braxton Hicks) làm bụng cứng lên thoáng qua nhưng không gây đau nhiều, xuất hiện thưa thớt và sẽ giảm đi khi mẹ đổi tư thế hoặc uống nước ấm.',
      'Ngược lại, cơn gò chuyển dạ thật có tính chất đều đặn, khoảng cách giữa các cơn ngắn dần, cường độ đau tăng dần từ vùng lưng lan ra phía trước bụng dưới.',
      'Mẹ hãy gom toàn bộ CCCD, thẻ BHYT, sổ khám thai, phiếu siêu âm các mốc và kết quả xét nghiệm máu/GBS vào một bìa hồ sơ đặt ngay trên cùng của giỏ đồ đi sinh để gia đình lấy ngay khi cần.',
    ],
    keyTakeaways: [
      'Quy tắc 5-1-1 cho con so: Cơn gò cách nhau mỗi 5 phút, kéo dài 1 phút, lặp lại liên tục trong 1 giờ.',
      'Nhập viện ngay không cần chờ đếm cơn co nếu rỉ ối/vỡ ối, ra máu đỏ tươi hoặc thai máy giảm.',
    ],
  },
];

export const INITIAL_ARTICLE_COMMENTS: Record<string, ArticleComment[]> = {
  a1: [
    {
      id: 'ac-1',
      articleId: 'a1',
      authorName: 'minhthu.mom',
      isAnonymous: false,
      createdAtLabel: '2h',
      content:
        'Mình áp dụng quy tắc ăn rau trước rồi mới ăn đạm và cơm lứt theo bài viết được 3 tuần nay, trộm vía đi siêu âm bé tăng cân đúng chuẩn mà mẹ không bị nặng nề!',
      likesCount: 14,
    },
    {
      id: 'ac-2',
      articleId: 'a1',
      authorName: 'Mẹ bầu ẩn danh',
      isAnonymous: true,
      createdAtLabel: '5h',
      content:
        'Bài viết dễ hiểu quá, trước giờ mình cứ uống chung sắt với sữa tươi buổi sáng, đọc xong mới biết cần tách ra 2 tiếng để không cản trở hấp thu.',
      likesCount: 9,
    },
  ],
  a4: [
    {
      id: 'ac-3',
      articleId: 'a4',
      authorName: 'ngoclan_98',
      isAnonymous: false,
      createdAtLabel: '1d',
      content:
        'Tuần trước mình vừa đi test tiểu đường thai kỳ 75g, nhờ đổi bữa phụ sang hạt óc chó với sữa chua không đường nên cả 3 chỉ số đều đẹp luôn các mẹ ạ.',
      likesCount: 19,
    },
  ],
  a2: [
    {
      id: 'ac-4',
      articleId: 'a2',
      authorName: 'baohan.family',
      isAnonymous: false,
      createdAtLabel: '3h',
      content:
        'Động tác Con Mèo - Con Bò cứu cái lưng của mình thật sự! Tối nào tập xong nằm nghiêng kê gối cũng dễ ngủ hơn hẳn.',
      likesCount: 11,
    },
  ],
  c2: [
    {
      id: 'ac-5',
      articleId: 'c2',
      authorName: 'thuha.baby',
      isAnonymous: false,
      createdAtLabel: '4h',
      content:
        'Bé nhà mình cứ tầm 9h tối sau khi mẹ uống sữa xong là đạp rộn ràng nhất, bấm đếm trong công cụ MD Care một lúc là đủ 10 lần luôn.',
      likesCount: 16,
    },
  ],
  c3: [
    {
      id: 'ac-6',
      articleId: 'c3',
      authorName: 'Mẹ bầu ẩn danh',
      isAnonymous: true,
      createdAtLabel: '6h',
      content:
        'Cảm ơn bài viết đã phân biệt rõ cơn gò sinh lý và cơn gò thật, mình mang thai tập đầu hay bị cứng bụng thoáng qua nên đọc xong yên tâm hơn nhiều.',
      likesCount: 22,
    },
  ],
};

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'cp-1',
    authorName: 'thanhtruc.97',
    authorHandle: 'thanhtruc.97',
    isAnonymous: false,
    createdAtLabel: '45p',
    category: 'Dinh dưỡng',
    content:
      'Hôm nay mình vừa đi xét nghiệm dung nạp đường huyết OGTT về, kết quả cả 3 lần lấy máu đều đạt chuẩn! Chia sẻ với các mẹ đĩa cơm cá hồi áp chảo, bông cải xanh và bơ hạt óc chó mình hay ăn. Chúc các mẹ sắp đi test đường huyết đều vượt ải nhẹ nhàng nhé!',
    imageDataUrl: '/src/assets/images/article_nutrition_meal_1796026464506.jpg',
    reactions: {
      like: 18,
      love: 24,
      care: 9,
      wow: 3,
      sad: 0,
    },
    userReaction: null,
    comments: [
      {
        id: 'cc-101',
        authorName: 'khanhlinh.mom',
        authorHandle: 'khanhlinh.mom',
        isAnonymous: false,
        createdAtLabel: '30p',
        content:
          'Chúc mừng mẹ Trúc nhé! Tuần sau mình cũng tới lịch xét nghiệm OGTT rồi, nhìn phần ăn ngon và khoa học quá.',
        likesCount: 5,
      },
      {
        id: 'cc-102',
        authorName: 'Mẹ bầu ẩn danh',
        authorHandle: 'an_danh',
        isAnonymous: true,
        createdAtLabel: '12p',
        content:
          'Mẹ cho mình hỏi trước hôm đi xét nghiệm mình nhịn ăn từ mấy giờ tối hôm trước vậy ạ?',
        likesCount: 2,
      },
    ],
    repostCount: 12,
    shareCount: 7,
    saveCount: 15,
  },
  {
    id: 'cp-2',
    authorName: 'Mẹ bầu ẩn danh',
    authorHandle: 'an_danh',
    isAnonymous: true,
    createdAtLabel: '2h',
    category: 'Tâm lý',
    content:
      'Mình đăng ẩn danh tâm sự với các mẹ một chút ạ... Mình mang thai bé đầu, dạo này hay bị nhạy cảm, đêm ngủ cứ trằn trọc lo không biết sau này mình có chăm con khéo không. Có mẹ nào từng trải qua cảm giác này không, cho mình xin chút động lực với ạ 💗',
    reactions: {
      like: 12,
      love: 31,
      care: 42,
      wow: 0,
      sad: 2,
    },
    userReaction: null,
    comments: [
      {
        id: 'cc-201',
        authorName: 'phuongthao.vn',
        authorHandle: 'phuongthao.vn',
        isAnonymous: false,
        createdAtLabel: '1h',
        content:
          'Ôm mẹ một cái thật chặt nhé! Hồi đầu mình cũng y hệt vậy do hormone thay đổi đó. Mẹ cứ nghe nhạc nhẹ trước khi ngủ và tâm sự với chồng nhiều hơn nhé!',
        likesCount: 14,
      },
    ],
    repostCount: 8,
    shareCount: 4,
    saveCount: 11,
  },
  {
    id: 'cp-3',
    authorName: 'dieuanh.family',
    authorHandle: 'dieuanh.family',
    isAnonymous: false,
    createdAtLabel: '5h',
    category: 'Chuẩn bị sinh',
    content:
      'Mình đã xếp gọn toàn bộ giỏ đồ đi sinh cho hai mẹ con theo đúng checklist trên ứng dụng MD Care! Kinh nghiệm của mình là chia đồ của bé vào từng túi zip nhỏ ghi rõ "Ngày 1", "Ngày 2", "Ngày xuất viện" để lúc vào viện bố hoặc bà lấy đồ cho bé cực nhanh không bị rối.',
    imageDataUrl: '/src/assets/images/article_birth_preparation_1796026470808.jpg',
    reactions: {
      like: 35,
      love: 48,
      care: 11,
      wow: 14,
      sad: 0,
    },
    userReaction: null,
    comments: [
      {
        id: 'cc-301',
        authorName: 'maihuong.99',
        authorHandle: 'maihuong.99',
        isAnonymous: false,
        createdAtLabel: '3h',
        content:
          'Mẹo chia túi zip theo từng ngày hay quá mẹ Diệu Anh ơi! Mình lưu bài lại ngay để cuối tháng soạn giỏ đồ cho gọn.',
        likesCount: 8,
      },
    ],
    repostCount: 26,
    shareCount: 19,
    saveCount: 34,
  },
];

export interface HospitalBagItem {
  id: string;
  group: 'Mẹ bầu' | 'Em bé' | 'Giấy tờ & Hồ sơ';
  name: string;
  quantity: string;
}

export const DEFAULT_HOSPITAL_BAG: HospitalBagItem[] = [
  { id: 'hb1', group: 'Giấy tờ & Hồ sơ', name: 'CCCD/CMND + Thẻ BHYT (bản gốc & bản sao)', quantity: '1 bộ' },
  { id: 'hb2', group: 'Giấy tờ & Hồ sơ', name: 'Toàn bộ sổ khám thai, phiếu siêu âm & kết quả xét nghiệm', quantity: '1 tập hồ sơ' },
  { id: 'hb3', group: 'Mẹ bầu', name: 'Áo cài nút trước ngực + Váy/Quần rộng sau sinh', quantity: '3 – 4 bộ' },
  { id: 'hb4', group: 'Mẹ bầu', name: 'Bỉm quần cho mẹ sau sinh & Băng vệ sinh ban đêm', quantity: '1 gói' },
  { id: 'hb5', group: 'Mẹ bầu', name: 'Quần lót giấy mặc 1 lần + Tất chân ấm', quantity: '2 gói + 3 đôi' },
  { id: 'hb6', group: 'Mẹ bầu', name: 'Bình giữ nhiệt nước ấm + Cốc, bàn chải, khăn mặt mềm', quantity: '1 bộ' },
  { id: 'hb7', group: 'Em bé', name: 'Áo sơ sinh buộc dây / cài chéo mềm mại', quantity: '5 – 6 chiếc' },
  { id: 'hb8', group: 'Em bé', name: 'Tã dán sơ sinh + Khăn ướt không mùi', quantity: '1 bịch' },
  { id: 'hb9', group: 'Em bé', name: 'Khăn xô sữa + Khăn tắm sợi tre mềm', quantity: '10 khăn sữa + 3 khăn tắm' },
  { id: 'hb10', group: 'Em bé', name: 'Mũ thóp, bao tay, bao chân, chăn ủ ấm đón bé', quantity: '3 bộ' },
];

export interface BabyNameSuggestion {
  id: string;
  name: string;
  gender: 'girl' | 'boy' | 'unisex';
  meaning: string;
}

export const BABY_NAME_SUGGESTIONS: BabyNameSuggestion[] = [
  { id: 'bn1', name: 'An Nhiên', gender: 'girl', meaning: 'Cuộc đời con luôn bình an, tự tại, trong trẻo và hạnh phúc.' },
  { id: 'bn2', name: 'Tuệ Nhi', gender: 'girl', meaning: 'Cô gái nhỏ thông tuệ, dịu dàng, giàu lòng nhân ái.' },
  { id: 'bn3', name: 'Bảo Ngọc', gender: 'girl', meaning: 'Viên ngọc quý giá được ba mẹ nâng niu, trân trọng.' },
  { id: 'bn4', name: 'Khánh Ngân', gender: 'girl', meaning: 'Tiếng chuông ngân vang mang lại niềm vui và sung túc.' },
  { id: 'bn5', name: 'Minh Khôi', gender: 'boy', meaning: 'Chàng trai sáng sủa, khôi ngô, trí tuệ minh mẫn.' },
  { id: 'bn6', name: 'Gia Bảo', gender: 'boy', meaning: 'Bảo vật quý giá của cả gia đình, sống hiếu thảo và bản lĩnh.' },
  { id: 'bn7', name: 'Đăng Khoa', gender: 'boy', meaning: 'Con học rộng tài cao, luôn tỏa sáng như ngọn đèn trí tuệ.' },
  { id: 'bn8', name: 'Thiên Ân', gender: 'unisex', meaning: 'Món quà ân đức tuyệt vời mà bầu trời ban tặng cho ba mẹ.' },
  { id: 'bn9', name: 'Minh Anh', gender: 'unisex', meaning: 'Thông minh, tinh anh, rạng rỡ và luôn được mọi người yêu mến.' },
  { id: 'bn10', name: 'Bình An', gender: 'unisex', meaning: 'Lời chúc con một đời khỏe mạnh, êm đềm, sóng gió nào cũng qua.' },
];

export interface PrenatalExercise {
  id: string;
  title: string;
  trimesterText: string;
  durationSeconds: number;
  benefits: string;
  steps: string[];
  emoji: string;
}

// TODO: cần bác sĩ duyệt hướng dẫn bài tập vận động nhẹ
export const PRENATAL_EXERCISES: PrenatalExercise[] = [
  {
    id: 'ex1',
    title: 'Hít Thở Bụng Sâu',
    trimesterText: 'Mọi tam cá nguyệt',
    durationSeconds: 180,
    benefits: 'Giúp mẹ thư giãn nhịp thở và giữ bình tĩnh.',
    steps: [
      'Ngồi thoải mái trên thảm hoặc tựa lưng vào gối mềm, một tay đặt lên ngực, một tay ôm nhẹ bụng bầu.',
      'Hít vào thật chậm bằng mũi trong 4 giây sao cho bụng phồng nhẹ lên.',
      'Thở ra từ từ bằng miệng trong 6 giây.',
    ],
    emoji: '🌬️',
  },
  {
    id: 'ex2',
    title: 'Bài Tập Cơ Sàn Chậu Kegel',
    trimesterText: 'Tam cá nguyệt 2 & 3',
    durationSeconds: 120,
    benefits: 'Hỗ trợ nhóm cơ sàn chậu dẻo dai hơn.',
    steps: [
      'Thả lỏng cơ bụng, cơ đùi và mông; hít thở bình thường không nín thở.',
      'Siết nhẹ nhóm cơ sàn chậu và giữ trong 5 giây.',
      'Thả lỏng hoàn toàn trong 5 giây rồi lặp lại 10 lần mỗi hiệp.',
    ],
    emoji: '🌸',
  },
  {
    id: 'ex3',
    title: 'Tư Thế Con Mèo – Con Bò',
    trimesterText: 'Tam cá nguyệt 2 & 3',
    durationSeconds: 180,
    benefits: 'Giúp thư giãn vùng thắt lưng cho mẹ.',
    steps: [
      'Chống hai tay và hai đầu gối xuống thảm yoga, giữ lưng phẳng tự nhiên.',
      'Hít vào, nhẹ nhàng nâng cằm, mở ngực (lưu ý không võng lưng quá sâu).',
      'Thở ra, cuộn tròn lưng nhẹ lên trên, mắt nhìn về phía bụng bầu.',
    ],
    emoji: '🐱',
  },
];

export interface AudioLibraryTrack {
  id: string;
  category: 'podcast' | 'music';
  title: string;
  subtitle: string;
  durationLabel: string;
  audioType: AudioTrackType;
  emoji: string;
}

export const PODCAST_AND_MUSIC_TRACKS: AudioLibraryTrack[] = [
  {
    id: 'pod-1',
    category: 'podcast',
    title: 'Podcast: Trò chuyện cùng bé mỗi tối',
    subtitle: 'Gợi ý cách thủ thỉ giúp mẹ thư giãn và gắn kết cảm xúc cùng bé yêu.',
    durationLabel: '12 phút',
    audioType: 'podcast_talk',
    emoji: '🎙️',
  },
  {
    id: 'pod-2',
    category: 'podcast',
    title: 'Podcast: Hiểu nhịp thai máy của bé',
    subtitle: 'Chia sẻ nhẹ nhàng về thời điểm bé thức, bé ngủ và cách theo dõi bình tĩnh.',
    durationLabel: '10 phút',
    audioType: 'podcast_talk',
    emoji: '🎧',
  },
  {
    id: 'pod-3',
    category: 'podcast',
    title: 'Podcast: Thư giãn hít thở giảm lo âu',
    subtitle: 'Hướng dẫn thả lỏng vai gáy, hít thở sâu trong tam cá nguyệt 2 & 3.',
    durationLabel: '8 phút',
    audioType: 'podcast_talk',
    emoji: '🌸',
  },
  {
    id: 'mus-1',
    category: 'music',
    title: 'Piano Ru Ngủ Êm Dịu',
    subtitle: 'Giai điệu piano chậm rãi giúp mẹ thả lỏng và bé cảm nhận nhịp bình yên.',
    durationLabel: 'Liên tục',
    audioType: 'piano_lullaby',
    emoji: '🎹',
  },
  {
    id: 'mus-2',
    category: 'music',
    title: 'Hộp Nhạc Thai Giáo Nhẹ Nhàng',
    subtitle: 'Âm thanh hộp nhạc trong trẻo, tần số dịu nhẹ phù hợp nghe khi nghỉ ngơi.',
    durationLabel: 'Liên tục',
    audioType: 'music_box',
    emoji: '🎼',
  },
  {
    id: 'mus-3',
    category: 'music',
    title: 'Tiếng Mưa Rơi & Thiên Nhiên',
    subtitle: 'Âm thanh mưa nhẹ giúp xoa dịu căng thẳng và dễ chìm vào giấc ngủ.',
    durationLabel: 'Liên tục',
    audioType: 'rain_nature',
    emoji: '🌧️',
  },
  {
    id: 'mus-4',
    category: 'music',
    title: 'Âm Thanh Ấm Áp Trong Tử Cung',
    subtitle: 'Tiếng ồn trắng tần số trầm ấm tạo cảm giác an toàn cho cả mẹ và bé.',
    durationLabel: 'Liên tục',
    audioType: 'womb_white_noise',
    emoji: '🤍',
  },
];
