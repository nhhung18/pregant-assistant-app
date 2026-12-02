import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import { DatingMethod } from '../utils/obstetricEngine';
import { AudioTrackType, audioEngine } from '../utils/audioSynth';
import { getTodayISO } from '../utils/formatDate';
import {
  ArticleComment,
  CommunityPost,
  CommunityReactionType,
  INITIAL_ARTICLE_COMMENTS,
  INITIAL_COMMUNITY_POSTS,
} from '../data/pregnancyData';

const indexedDBStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const value = await get(name);
      return value || null;
    } catch {
      return localStorage.getItem(name);
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await set(name, value);
    } catch {
      localStorage.setItem(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await del(name);
    } catch {
      localStorage.removeItem(name);
    }
  },
};

export const CURRENT_SCHEMA_VERSION = 2;

export type MoodEmoji = '😊' | '😐' | '😢' | '😴' | '🤢' | '💪';

export interface PregnancyProfile {
  momName: string;
  birthYear: string;
  datingMethod: DatingMethod;
  datingInputDate: string;
  ivfDay: 3 | 5;
  cycleLength: number;
  heightCm: number;
  prePregnancyWeightKg: number;
  currentWeightKg: number;
  paraText: string;
  medicalNotes: string;
  doctorName: string;
  doctorPhone: string;
  hospitalName: string;
  emergencyContactPhone: string;
  interests: string[];
  notificationsEnabled: boolean;
}

export interface PrivacyConsent {
  healthData: boolean;
  aiImprovement: boolean;
  acceptedAt: string;
  policyVersion: string;
}

export interface KickSession {
  id: string;
  dateISO: string;
  startTime: string;
  durationMinutes: number;
  kickCount: number;
  note: string;
}

export interface ContractionRecord {
  id: string;
  dateISO: string;
  startTimeMs: number;
  endTimeMs: number;
  durationSec: number;
  intervalSec: number | null;
}

export interface JournalEntry {
  id: string;
  dateISO: string;
  weekNumber: number;
  mood: MoodEmoji;
  title: string;
  content: string;
  photoDataUrl?: string;
}

export interface SymptomLog {
  id: string;
  dateISO: string;
  weekNumber: number;
  symptomName: string;
  severity: 'Nhẹ' | 'Vừa' | 'Nặng';
  note: string;
}

export interface Appointment {
  id: string;
  dateISO: string;
  timeStr: string;
  title?: string;
  place: string;
  note: string;
  checklistDone: string[];
}

export interface CheckupResult {
  id: string;
  dateISO: string;
  gaWeeks: number;
  gaDays: number;
  place: string;
  momWeightKg?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  bpdMm?: number;
  hcMm?: number;
  acMm?: number;
  flMm?: number;
  efwGrams?: number;
  fetalHeartRate?: number;
  afiCm?: number;
  umbASd?: number;
  umbAPi?: number;
  umbARi?: number;
  mcaPi?: number;
  urineProtein?: import('../utils/obstetricEngine').UrineDipstickLevel;
  urineGlucose?: import('../utils/obstetricEngine').UrineDipstickLevel;
  doctorAdvice: string;
  photoDataUrl?: string;
  source: 'manual' | 'ai' | 'doctor';
  confirmedByMom: boolean;
}

export interface HomeBpLog {
  id: string;
  dateISO: string;
  timeStr: string;
  systolic: number;
  diastolic: number;
  note?: string;
}

export interface ToolCalculationRecord {
  id: string;
  dateISO: string;
  toolName: string;
  summary: string;
}

export interface VitaminReminder {
  id: string;
  name: string;
  dosageNote: string;
  timeStr: string;
  takenDates: string[];
}

export interface DoctorQuestion {
  id: string;
  question: string;
  answered: boolean;
  answerNote?: string;
}

export interface ActiveAudioTrack {
  id: string;
  title: string;
  subtitle: string;
  audioType: AudioTrackType;
  isPlaying: boolean;
}

export type AppTab =
  | 'home'
  | 'appointments'
  | 'discover'
  | 'tools'
  | 'journal'
  | 'profile'
  | 'settings'
  | 'notifications';

export type ToolsOpenSubView =
  | null
  | 'kick_counter'
  | 'contraction_timer'
  | 'vitamins'
  | 'baby_names'
  | 'doctor_questions'
  | 'hospital_bag'
  | 'exercises'
  | 'podcast_music'
  | 'qr_connect'
  | 'weight'
  | 'dating'
  | 'ogtt'
  | 'preeclampsia'
  | 'home_bp'
  | 'water';

export type CheckupSubViewType =
  | 'overview'
  | 'add'
  | 'detail'
  | 'growth_chart'
  | 'scan_ai'
  | 'schedule_modal';

interface PregnancyStoreState {
  hasCompletedOnboarding: boolean;
  isDemoMode: boolean;
  activeTab: AppTab;
  isFullScreenDetailOpen: boolean;
  isSosOpen: boolean;
  isPdfExportOpen: boolean;
  checkupSubView: CheckupSubViewType;
  selectedCheckupId: string | null;
  activeSubModal: ToolsOpenSubView;
  darkMode: boolean;
  consent: PrivacyConsent;
  waterCupsToday: { dateISO: string; cups: number };
  profile: PregnancyProfile;
  kickSessions: KickSession[];
  contractions: ContractionRecord[];
  journalEntries: JournalEntry[];
  symptomLogs: SymptomLog[];
  appointments: Appointment[];
  checkupResults: CheckupResult[];
  skippedMilestoneIds: string[];
  homeBpLogs: HomeBpLog[];
  toolHistory: ToolCalculationRecord[];
  completedCourseIds: string[];
  checkedBagItemIds: string[];
  favoriteBabyNames: string[];
  vitamins: VitaminReminder[];
  doctorQuestions: DoctorQuestion[];
  activeAudio: ActiveAudioTrack | null;

  // Article Reader & Bookmarks & Community Feed State
  selectedArticleId: string | null;
  articleReturnTab: AppTab;
  savedArticleIds: string[];
  savedCommunityPostIds: string[];
  followedAuthorHandles: string[];
  readerFontSize: 'sm' | 'base' | 'lg' | 'xl';
  readerTheme: 'pink' | 'light' | 'sepia' | 'dark';
  articleComments: Record<string, ArticleComment[]>;
  communityPosts: CommunityPost[];

  setActiveTab: (tab: AppTab) => void;
  setIsFullScreenDetailOpen: (open: boolean) => void;
  setIsSosOpen: (open: boolean) => void;
  setIsPdfExportOpen: (open: boolean) => void;
  setCheckupSubView: (
    view: CheckupSubViewType,
    checkupId?: string | null
  ) => void;
  setActiveSubModal: (modal: ToolsOpenSubView) => void;
  openToolDirect: (tool: Exclude<ToolsOpenSubView, null>) => void;
  openCheckupDirect: (view: CheckupSubViewType, checkupId?: string | null) => void;
  completeOnboarding: (
    partialProfile: Partial<PregnancyProfile>,
    consentData?: Partial<PrivacyConsent>
  ) => void;
  updateProfile: (partial: Partial<PregnancyProfile>) => void;
  updateConsent: (partial: Partial<PrivacyConsent>) => void;
  toggleDarkMode: () => void;
  addWaterCup: (delta: number) => void;
  addKickSession: (session: Omit<KickSession, 'id'>) => void;
  addContraction: (record: Omit<ContractionRecord, 'id'>) => void;
  clearContractions: () => void;
  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => void;
  deleteJournalEntry: (id: string) => void;
  addSymptomLog: (log: Omit<SymptomLog, 'id'>) => void;
  addAppointment: (appt: Omit<Appointment, 'id'>) => void;
  deleteAppointment: (id: string) => void;
  toggleAppointmentChecklist: (appointmentId: string, itemText: string) => void;
  addCheckupResult: (result: Omit<CheckupResult, 'id'>) => string;
  deleteCheckupResult: (id: string) => void;
  skipMilestone: (milestoneId: string) => void;
  addHomeBpLog: (log: Omit<HomeBpLog, 'id'>) => void;
  addToolHistory: (toolName: string, summary: string) => void;
  toggleCourseCompleted: (courseId: string) => void;
  toggleBagItem: (itemId: string) => void;
  toggleFavoriteBabyName: (name: string) => void;
  toggleVitaminTakenToday: (vitaminId: string, todayISO: string) => void;
  addVitamin: (name: string, dosageNote: string, timeStr: string) => void;
  deleteVitamin: (id: string) => void;
  addDoctorQuestion: (question: string) => void;
  toggleDoctorQuestion: (id: string) => void;
  playAudioTrack: (track: Omit<ActiveAudioTrack, 'isPlaying'>) => void;
  togglePlayPauseAudio: () => void;
  stopAudioTrack: () => void;
  loadDemoData: () => void;
  exportFullDataJSON: () => string;
  importFullData: (jsonStr: string) => { ok: boolean; error?: string };
  resetAllData: () => Promise<void>;

  // Article Reader & Community Actions
  openArticlePage: (articleId: string, fromTab?: AppTab) => void;
  closeArticlePage: () => void;
  toggleSaveArticle: (articleId: string) => void;
  setReaderFontSize: (size: 'sm' | 'base' | 'lg' | 'xl') => void;
  setReaderTheme: (theme: 'pink' | 'light' | 'sepia' | 'dark') => void;
  addArticleComment: (
    articleId: string,
    content: string,
    isAnonymous: boolean
  ) => void;
  toggleLikeArticleComment: (articleId: string, commentId: string) => void;
  addCommunityPost: (payload: {
    content: string;
    category: string;
    isAnonymous: boolean;
    imageDataUrl?: string;
    imageCaption?: string;
  }) => void;
  reactToCommunityPost: (postId: string, reaction: CommunityReactionType) => void;
  toggleRepostCommunityPost: (postId: string) => void;
  toggleFollowAuthor: (authorHandle: string) => void;
  addCommunityComment: (
    postId: string,
    content: string,
    isAnonymous: boolean
  ) => void;
  toggleLikeCommunityComment: (postId: string, commentId: string) => void;
  shareCommunityPost: (postId: string) => void;
  toggleSaveCommunityPost: (postId: string) => void;
}

function getDefaultLmpDate(): string {
  const now = new Date();
  const lmp = new Date(now.getTime() - 196 * 86400000);
  return `${lmp.getFullYear()}-${String(lmp.getMonth() + 1).padStart(2, '0')}-${String(
    lmp.getDate()
  ).padStart(2, '0')}`;
}

function getOffsetDateISO(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const EMPTY_PROFILE: PregnancyProfile = {
  momName: '',
  birthYear: '',
  datingMethod: 'lmp',
  datingInputDate: getDefaultLmpDate(),
  ivfDay: 5,
  cycleLength: 28,
  heightCm: 0,
  prePregnancyWeightKg: 0,
  currentWeightKg: 0,
  paraText: '',
  medicalNotes: '',
  doctorName: '',
  doctorPhone: '',
  hospitalName: '',
  emergencyContactPhone: '115',
  interests: [],
  notificationsEnabled: false,
};

export const EMPTY_CONSENT: PrivacyConsent = {
  healthData: false,
  aiImprovement: false,
  acceptedAt: '',
  policyVersion: '1.0',
};

export const usePregnancyStore = create<PregnancyStoreState>()(
  persist(
    (set, getState) => ({
      hasCompletedOnboarding: false,
      isDemoMode: false,
      activeTab: 'home',
      isFullScreenDetailOpen: false,
      isSosOpen: false,
      isPdfExportOpen: false,
      checkupSubView: 'overview',
      selectedCheckupId: null,
      activeSubModal: null,
      darkMode: false,
      consent: EMPTY_CONSENT,
      waterCupsToday: { dateISO: getTodayISO(), cups: 0 },
      profile: EMPTY_PROFILE,
      kickSessions: [],
      contractions: [],
      journalEntries: [],
      symptomLogs: [],
      appointments: [],
      checkupResults: [],
      skippedMilestoneIds: [],
      homeBpLogs: [],
      toolHistory: [],
      completedCourseIds: [],
      checkedBagItemIds: [],
      favoriteBabyNames: [],
      vitamins: [],
      doctorQuestions: [],
      activeAudio: null,
      selectedArticleId: null,
      articleReturnTab: 'discover',
      savedArticleIds: [],
      savedCommunityPostIds: [],
      followedAuthorHandles: ['thanhtruc.97'],
      readerFontSize: 'base',
      readerTheme: 'pink',
      articleComments: INITIAL_ARTICLE_COMMENTS,
      communityPosts: INITIAL_COMMUNITY_POSTS,

      setActiveTab: (tab) =>
        set({
          activeTab: tab,
          selectedArticleId: null,
          isFullScreenDetailOpen: false,
          checkupSubView: 'overview',
        }),

      setIsFullScreenDetailOpen: (open) => set({ isFullScreenDetailOpen: open }),
      setIsSosOpen: (open) => set({ isSosOpen: open }),
      setIsPdfExportOpen: (open) => set({ isPdfExportOpen: open }),

      setCheckupSubView: (view, checkupId = null) =>
        set({
          checkupSubView: view,
          selectedCheckupId: checkupId,
          isFullScreenDetailOpen: view === 'add' || view === 'detail' || view === 'growth_chart',
        }),

      setActiveSubModal: (modal) => set({ activeSubModal: modal }),

      openToolDirect: (tool) =>
        set({
          activeTab: 'tools',
          activeSubModal: tool,
          isFullScreenDetailOpen: tool !== 'qr_connect',
        }),

      openCheckupDirect: (view, checkupId = null) =>
        set({
          activeTab: 'appointments',
          checkupSubView: view,
          selectedCheckupId: checkupId,
          isFullScreenDetailOpen: view === 'add' || view === 'detail' || view === 'growth_chart',
        }),

      completeOnboarding: (partialProfile, consentData) =>
        set((state) => ({
          hasCompletedOnboarding: true,
          isDemoMode: false,
          profile: { ...state.profile, ...partialProfile },
          consent: {
            ...state.consent,
            ...consentData,
            acceptedAt: consentData?.acceptedAt || new Date().toISOString(),
            policyVersion: '1.0',
          },
        })),

      updateProfile: (partial) =>
        set((state) => ({
          profile: { ...state.profile, ...partial },
        })),

      updateConsent: (partial) =>
        set((state) => ({
          consent: { ...state.consent, ...partial },
        })),

      toggleDarkMode: () =>
        set((state) => {
          const next = !state.darkMode;
          if (typeof document !== 'undefined') {
            document.documentElement.classList.toggle('dark', next);
          }
          return { darkMode: next };
        }),

      addWaterCup: (delta) =>
        set((state) => {
          const today = getTodayISO();
          const current = state.waterCupsToday.dateISO === today ? state.waterCupsToday.cups : 0;
          const nextCups = Math.max(0, Math.min(12, current + delta));
          return { waterCupsToday: { dateISO: today, cups: nextCups } };
        }),

      addKickSession: (session) =>
        set((state) => ({
          kickSessions: [{ ...session, id: `ks-${Date.now()}` }, ...state.kickSessions],
        })),

      addContraction: (record) =>
        set((state) => ({
          contractions: [{ ...record, id: `ct-${Date.now()}` }, ...state.contractions],
        })),

      clearContractions: () => set({ contractions: [] }),

      addJournalEntry: (entry) =>
        set((state) => ({
          journalEntries: [{ ...entry, id: `je-${Date.now()}` }, ...state.journalEntries],
        })),

      deleteJournalEntry: (id) =>
        set((state) => ({
          journalEntries: state.journalEntries.filter((e) => e.id !== id),
        })),

      addSymptomLog: (log) =>
        set((state) => ({
          symptomLogs: [{ ...log, id: `sl-${Date.now()}` }, ...state.symptomLogs],
        })),

      addAppointment: (appt) =>
        set((state) => ({
          appointments: [{ ...appt, id: `ap-${Date.now()}` }, ...state.appointments],
        })),

      deleteAppointment: (id) =>
        set((state) => ({
          appointments: state.appointments.filter((a) => a.id !== id),
        })),

      toggleAppointmentChecklist: (appointmentId, itemText) =>
        set((state) => ({
          appointments: state.appointments.map((a) => {
            if (a.id !== appointmentId) return a;
            const exists = a.checklistDone.includes(itemText);
            return {
              ...a,
              checklistDone: exists
                ? a.checklistDone.filter((i) => i !== itemText)
                : [...a.checklistDone, itemText],
            };
          }),
        })),

      addCheckupResult: (result) => {
        const newId = `cr-${Date.now()}`;
        set((state) => ({
          checkupResults: [{ ...result, id: newId }, ...state.checkupResults].sort((a, b) =>
            b.dateISO.localeCompare(a.dateISO)
          ),
          profile:
            typeof result.momWeightKg === 'number' && result.momWeightKg > 0
              ? { ...state.profile, currentWeightKg: result.momWeightKg }
              : state.profile,
        }));
        return newId;
      },

      deleteCheckupResult: (id) =>
        set((state) => ({
          checkupResults: state.checkupResults.filter((r) => r.id !== id),
        })),

      skipMilestone: (milestoneId) =>
        set((state) => ({
          skippedMilestoneIds: state.skippedMilestoneIds.includes(milestoneId)
            ? state.skippedMilestoneIds
            : [...state.skippedMilestoneIds, milestoneId],
        })),

      addHomeBpLog: (log) =>
        set((state) => ({
          homeBpLogs: [{ ...log, id: `bp-${Date.now()}` }, ...state.homeBpLogs],
        })),

      addToolHistory: (toolName, summary) =>
        set((state) => ({
          toolHistory: [
            { id: `th-${Date.now()}`, dateISO: getTodayISO(), toolName, summary },
            ...state.toolHistory.slice(0, 14),
          ],
        })),

      toggleCourseCompleted: (courseId) =>
        set((state) => {
          const exists = state.completedCourseIds.includes(courseId);
          return {
            completedCourseIds: exists
              ? state.completedCourseIds.filter((id) => id !== courseId)
              : [...state.completedCourseIds, courseId],
          };
        }),

      toggleBagItem: (itemId) =>
        set((state) => {
          const exists = state.checkedBagItemIds.includes(itemId);
          return {
            checkedBagItemIds: exists
              ? state.checkedBagItemIds.filter((id) => id !== itemId)
              : [...state.checkedBagItemIds, itemId],
          };
        }),

      toggleFavoriteBabyName: (name) =>
        set((state) => {
          const exists = state.favoriteBabyNames.includes(name);
          return {
            favoriteBabyNames: exists
              ? state.favoriteBabyNames.filter((n) => n !== name)
              : [...state.favoriteBabyNames, name],
          };
        }),

      toggleVitaminTakenToday: (vitaminId, todayISO) =>
        set((state) => ({
          vitamins: state.vitamins.map((v) => {
            if (v.id !== vitaminId) return v;
            const taken = v.takenDates.includes(todayISO);
            return {
              ...v,
              takenDates: taken
                ? v.takenDates.filter((d) => d !== todayISO)
                : [...v.takenDates, todayISO],
            };
          }),
        })),

      addVitamin: (name, dosageNote, timeStr) =>
        set((state) => ({
          vitamins: [
            ...state.vitamins,
            { id: `v-${Date.now()}`, name, dosageNote, timeStr, takenDates: [] },
          ],
        })),

      deleteVitamin: (id) =>
        set((state) => ({
          vitamins: state.vitamins.filter((v) => v.id !== id),
        })),

      addDoctorQuestion: (question) =>
        set((state) => ({
          doctorQuestions: [
            { id: `dq-${Date.now()}`, question, answered: false },
            ...state.doctorQuestions,
          ],
        })),

      toggleDoctorQuestion: (id) =>
        set((state) => ({
          doctorQuestions: state.doctorQuestions.map((q) =>
            q.id === id ? { ...q, answered: !q.answered } : q
          ),
        })),

      playAudioTrack: (track) => {
        audioEngine.start(track.audioType);
        set({ activeAudio: { ...track, isPlaying: true } });
      },

      togglePlayPauseAudio: () => {
        const current = getState().activeAudio;
        if (!current) return;
        if (current.isPlaying) {
          audioEngine.stop();
          set({ activeAudio: { ...current, isPlaying: false } });
        } else {
          audioEngine.start(current.audioType);
          set({ activeAudio: { ...current, isPlaying: true } });
        }
      },

      stopAudioTrack: () => {
        audioEngine.stop();
        set({ activeAudio: null });
      },

      loadDemoData: () => {
        // Không dùng tên người thật, số điện thoại thật hay tên bệnh viện thật (Quy tắc 7)
        const demoLmp = getOffsetDateISO(-199); // 28 tuần 3 ngày
        set({
          hasCompletedOnboarding: true,
          isDemoMode: true,
          consent: {
            healthData: true,
            aiImprovement: false,
            acceptedAt: new Date().toISOString(),
            policyVersion: '1.0',
          },
          profile: {
            momName: 'Mẹ Bầu (Mẫu)',
            birthYear: '1997',
            datingMethod: 'lmp',
            datingInputDate: demoLmp,
            ivfDay: 5,
            cycleLength: 28,
            heightCm: 158,
            prePregnancyWeightKg: 50,
            currentWeightKg: 58.2,
            paraText: 'Con so (Mang thai lần đầu)',
            medicalNotes: 'Dữ liệu mẫu minh họa',
            doctorName: 'Bác sĩ Sản khoa (Mẫu)',
            doctorPhone: '',
            hospitalName: 'Phòng khám Sản phụ khoa (Mẫu)',
            emergencyContactPhone: '115',
            interests: ['Dinh dưỡng', 'Vận động', 'Chuẩn bị sinh'],
            notificationsEnabled: true,
          },
          appointments: [
            {
              id: 'demo-ap-1',
              dateISO: getOffsetDateISO(1),
              timeStr: '09:00',
              title: 'Khám thai định kỳ tuần 29',
              place: 'Phòng khám Sản phụ khoa (Mẫu)',
              note: 'Mang theo sổ khám thai và các câu hỏi cho bác sĩ.',
              checklistDone: ['Mang sổ khám thai & kết quả siêu âm cũ'],
            },
          ],
          checkupResults: [
            {
              id: 'demo-cr-28',
              dateISO: getOffsetDateISO(-3),
              gaWeeks: 28,
              gaDays: 0,
              place: 'Phòng khám Sản phụ khoa (Mẫu)',
              momWeightKg: 58.2,
              bpSystolic: 115,
              bpDiastolic: 72,
              bpdMm: 71,
              hcMm: 262,
              acMm: 240,
              flMm: 53,
              efwGrams: 1180,
              fetalHeartRate: 146,
              afiCm: 13.5,
              doctorAdvice: 'Thai nhi phát triển phù hợp tuổi thai. Duy trì đếm thai máy mỗi ngày.',
              source: 'manual',
              confirmedByMom: true,
            },
            {
              id: 'demo-cr-24',
              dateISO: getOffsetDateISO(-31),
              gaWeeks: 24,
              gaDays: 0,
              place: 'Phòng khám Sản phụ khoa (Mẫu)',
              momWeightKg: 56.4,
              bpSystolic: 112,
              bpDiastolic: 70,
              bpdMm: 60,
              hcMm: 221,
              acMm: 196,
              flMm: 43,
              efwGrams: 640,
              fetalHeartRate: 148,
              afiCm: 13.0,
              doctorAdvice: 'Kết quả xét nghiệm đường huyết ổn định.',
              source: 'manual',
              confirmedByMom: true,
            },
            {
              id: 'demo-cr-20',
              dateISO: getOffsetDateISO(-59),
              gaWeeks: 20,
              gaDays: 0,
              place: 'Phòng khám Sản phụ khoa (Mẫu)',
              momWeightKg: 54.2,
              bpSystolic: 110,
              bpDiastolic: 68,
              bpdMm: 47,
              hcMm: 175,
              acMm: 152,
              flMm: 33,
              efwGrams: 320,
              fetalHeartRate: 150,
              afiCm: 12.5,
              doctorAdvice: 'Siêu âm hình thái học các cấu trúc hiện tại chưa ghi nhận bất thường.',
              source: 'manual',
              confirmedByMom: true,
            },
          ],
          kickSessions: [
            {
              id: 'demo-ks-1',
              dateISO: getOffsetDateISO(-1),
              startTime: '20:15',
              durationMinutes: 25,
              kickCount: 10,
              note: 'Đếm buổi tối sau ăn.',
            },
          ],
          journalEntries: [
            {
              id: 'demo-je-1',
              dateISO: getOffsetDateISO(-2),
              weekNumber: 28,
              mood: '😊',
              title: 'Kỷ niệm tuần 28 cùng con yêu',
              content: 'Hôm nay cảm nhận rõ những cú trườn nhẹ của con sau bữa tối.',
            },
          ],
          symptomLogs: [
            {
              id: 'demo-sl-1',
              dateISO: getOffsetDateISO(-1),
              weekNumber: 28,
              symptomName: 'Đau mỏi thắt lưng',
              severity: 'Nhẹ',
              note: 'Đỡ hơn sau khi nghỉ ngơi.',
            },
          ],
          vitamins: [
            {
              id: 'demo-v-1',
              name: 'Vi chất theo đơn bác sĩ (Mẫu)',
              dosageNote: '1 viên sau bữa sáng',
              timeStr: '08:30',
              takenDates: [],
            },
          ],
          doctorQuestions: [
            {
              id: 'demo-dq-1',
              question: 'Em thỉnh thoảng bị mỏi bắp chân ban đêm, cần lưu ý gì thêm không bác sĩ?',
              answered: false,
            },
          ],
          waterCupsToday: { dateISO: getTodayISO(), cups: 4 },
        });
      },

      exportFullDataJSON: () => {
        const s = getState();
        const payload = {
          schemaVersion: CURRENT_SCHEMA_VERSION,
          exportedAt: new Date().toISOString(),
          app: 'MD Care — Trợ lý thai kỳ',
          consent: s.consent,
          profile: s.profile,
          kickSessions: s.kickSessions,
          contractions: s.contractions,
          journalEntries: s.journalEntries,
          symptomLogs: s.symptomLogs,
          appointments: s.appointments,
          checkupResults: s.checkupResults,
          skippedMilestoneIds: s.skippedMilestoneIds,
          homeBpLogs: s.homeBpLogs,
          toolHistory: s.toolHistory,
          vitamins: s.vitamins,
          doctorQuestions: s.doctorQuestions,
          favoriteBabyNames: s.favoriteBabyNames,
          checkedBagItemIds: s.checkedBagItemIds,
          completedCourseIds: s.completedCourseIds,
          waterCupsToday: s.waterCupsToday,
        };
        return JSON.stringify(payload, null, 2);
      },

      importFullData: (jsonStr) => {
        try {
          const parsed = JSON.parse(jsonStr);
          if (!parsed || typeof parsed !== 'object') {
            return { ok: false, error: 'Tệp không đúng định dạng JSON hợp lệ.' };
          }
          if (
            typeof parsed.schemaVersion !== 'number' ||
            parsed.schemaVersion > CURRENT_SCHEMA_VERSION
          ) {
            return {
              ok: false,
              error:
                'Tệp sao lưu thiếu thông tin phiên bản (schemaVersion) hoặc thuộc phiên bản mới hơn.',
            };
          }
          if (!parsed.profile || typeof parsed.profile !== 'object') {
            return { ok: false, error: 'Tệp sao lưu không chứa hồ sơ thai kỳ hợp lệ.' };
          }

          set({
            hasCompletedOnboarding: true,
            isDemoMode: false,
            consent: parsed.consent
              ? { ...EMPTY_CONSENT, ...parsed.consent }
              : {
                  ...EMPTY_CONSENT,
                  healthData: true,
                  acceptedAt: new Date().toISOString(),
                },
            profile: { ...EMPTY_PROFILE, ...parsed.profile },
            kickSessions: Array.isArray(parsed.kickSessions) ? parsed.kickSessions : [],
            contractions: Array.isArray(parsed.contractions) ? parsed.contractions : [],
            journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
            symptomLogs: Array.isArray(parsed.symptomLogs) ? parsed.symptomLogs : [],
            appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
            checkupResults: Array.isArray(parsed.checkupResults) ? parsed.checkupResults : [],
            skippedMilestoneIds: Array.isArray(parsed.skippedMilestoneIds)
              ? parsed.skippedMilestoneIds
              : [],
            homeBpLogs: Array.isArray(parsed.homeBpLogs) ? parsed.homeBpLogs : [],
            toolHistory: Array.isArray(parsed.toolHistory) ? parsed.toolHistory : [],
            vitamins: Array.isArray(parsed.vitamins) ? parsed.vitamins : [],
            doctorQuestions: Array.isArray(parsed.doctorQuestions) ? parsed.doctorQuestions : [],
            favoriteBabyNames: Array.isArray(parsed.favoriteBabyNames)
              ? parsed.favoriteBabyNames
              : [],
            checkedBagItemIds: Array.isArray(parsed.checkedBagItemIds)
              ? parsed.checkedBagItemIds
              : [],
            completedCourseIds: Array.isArray(parsed.completedCourseIds)
              ? parsed.completedCourseIds
              : [],
            waterCupsToday:
              parsed.waterCupsToday && typeof parsed.waterCupsToday === 'object'
                ? parsed.waterCupsToday
                : { dateISO: getTodayISO(), cups: 0 },
          });
          return { ok: true };
        } catch {
          return {
            ok: false,
            error: 'Không thể đọc tệp JSON. Mẹ hãy kiểm tra lại tệp sao lưu nhé.',
          };
        }
      },

      resetAllData: async () => {
        audioEngine.stop();
        set({
          hasCompletedOnboarding: false,
          isDemoMode: false,
          activeTab: 'home',
          isFullScreenDetailOpen: false,
          isSosOpen: false,
          isPdfExportOpen: false,
          checkupSubView: 'overview',
          selectedCheckupId: null,
          activeSubModal: null,
          consent: EMPTY_CONSENT,
          profile: EMPTY_PROFILE,
          kickSessions: [],
          contractions: [],
          journalEntries: [],
          symptomLogs: [],
          appointments: [],
          checkupResults: [],
          skippedMilestoneIds: [],
          homeBpLogs: [],
          toolHistory: [],
          vitamins: [],
          doctorQuestions: [],
          favoriteBabyNames: [],
          checkedBagItemIds: [],
          completedCourseIds: [],
          waterCupsToday: { dateISO: getTodayISO(), cups: 0 },
          activeAudio: null,
          selectedArticleId: null,
          savedArticleIds: [],
          savedCommunityPostIds: [],
          followedAuthorHandles: ['thanhtruc.97'],
          articleComments: INITIAL_ARTICLE_COMMENTS,
          communityPosts: INITIAL_COMMUNITY_POSTS,
        });
        await usePregnancyStore.persist.clearStorage();
      },

      openArticlePage: (articleId, fromTab) =>
        set((state) => ({
          selectedArticleId: articleId,
          articleReturnTab: fromTab || state.activeTab,
          isFullScreenDetailOpen: true,
        })),

      closeArticlePage: () =>
        set((state) => ({
          selectedArticleId: null,
          isFullScreenDetailOpen: false,
          activeTab: state.articleReturnTab || state.activeTab,
        })),

      toggleSaveArticle: (articleId) =>
        set((state) => {
          const exists = state.savedArticleIds.includes(articleId);
          return {
            savedArticleIds: exists
              ? state.savedArticleIds.filter((id) => id !== articleId)
              : [articleId, ...state.savedArticleIds],
          };
        }),

      setReaderFontSize: (size) => set({ readerFontSize: size }),

      setReaderTheme: (theme) => set({ readerTheme: theme }),

      addArticleComment: (articleId, content, isAnonymous) =>
        set((state) => {
          const trimmed = content.trim();
          if (!trimmed) return state;
          const existing = state.articleComments[articleId] || [];
          const momDisplayName = isAnonymous
            ? 'Mẹ bầu ẩn danh'
            : state.profile.momName
            ? `Mẹ ${state.profile.momName}`
            : 'Mẹ bầu MD Care';
          const newComment: ArticleComment = {
            id: `ac-${Date.now()}`,
            articleId,
            authorName: momDisplayName,
            isAnonymous,
            createdAtLabel: 'Vừa xong',
            content: trimmed,
            likesCount: 0,
            likedByMe: false,
          };
          return {
            articleComments: {
              ...state.articleComments,
              [articleId]: [newComment, ...existing],
            },
          };
        }),

      toggleLikeArticleComment: (articleId, commentId) =>
        set((state) => {
          const list = state.articleComments[articleId] || [];
          return {
            articleComments: {
              ...state.articleComments,
              [articleId]: list.map((c) => {
                if (c.id !== commentId) return c;
                const nextLiked = !c.likedByMe;
                return {
                  ...c,
                  likedByMe: nextLiked,
                  likesCount: Math.max(0, c.likesCount + (nextLiked ? 1 : -1)),
                };
              }),
            },
          };
        }),

      addCommunityPost: (payload) =>
        set((state) => {
          const trimmed = payload.content.trim();
          if (!trimmed && !payload.imageDataUrl) return state;
          const momDisplayName = payload.isAnonymous
            ? 'Mẹ bầu ẩn danh'
            : state.profile.momName
            ? `Mẹ ${state.profile.momName}`
            : 'Mẹ bầu MD Care';
          const handleSlug = payload.isAnonymous
            ? 'mebau.andanh'
            : state.profile.momName
            ? state.profile.momName
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]/g, '') || 'mebau.antam'
            : 'mebau.antam';
          const newPost: CommunityPost = {
            id: `cp-${Date.now()}`,
            authorName: momDisplayName,
            authorHandle: handleSlug,
            isAnonymous: payload.isAnonymous,
            isMine: true,
            createdAtLabel: 'Vừa xong',
            category: payload.category || 'Dinh dưỡng',
            content: trimmed,
            imageDataUrl: payload.imageDataUrl,
            imageCaption: payload.imageCaption,
            reactions: {
              like: 0,
              love: 0,
              care: 0,
              wow: 0,
              sad: 0,
            },
            userReaction: null,
            comments: [],
            repostCount: 0,
            repostedByMe: false,
            shareCount: 0,
            saveCount: 0,
          };
          return {
            communityPosts: [newPost, ...state.communityPosts],
          };
        }),

      reactToCommunityPost: (postId, reaction) =>
        set((state) => ({
          communityPosts: state.communityPosts.map((post) => {
            if (post.id !== postId) return post;
            const prevReaction = post.userReaction;
            const nextReactions = { ...post.reactions };

            if (prevReaction) {
              nextReactions[prevReaction] = Math.max(
                0,
                (nextReactions[prevReaction] || 0) - 1
              );
            }

            if (prevReaction === reaction) {
              return {
                ...post,
                reactions: nextReactions,
                userReaction: null,
              };
            }

            nextReactions[reaction] = (nextReactions[reaction] || 0) + 1;
            return {
              ...post,
              reactions: nextReactions,
              userReaction: reaction,
            };
          }),
        })),

      toggleRepostCommunityPost: (postId) =>
        set((state) => ({
          communityPosts: state.communityPosts.map((post) => {
            if (post.id !== postId) return post;
            const nextReposted = !post.repostedByMe;
            return {
              ...post,
              repostedByMe: nextReposted,
              repostCount: Math.max(
                0,
                (post.repostCount || 0) + (nextReposted ? 1 : -1)
              ),
            };
          }),
        })),

      toggleFollowAuthor: (authorHandle) =>
        set((state) => {
          const exists = state.followedAuthorHandles.includes(authorHandle);
          return {
            followedAuthorHandles: exists
              ? state.followedAuthorHandles.filter((h) => h !== authorHandle)
              : [...state.followedAuthorHandles, authorHandle],
          };
        }),

      addCommunityComment: (postId, content, isAnonymous) =>
        set((state) => {
          const trimmed = content.trim();
          if (!trimmed) return state;
          const momDisplayName = isAnonymous
            ? 'Mẹ bầu ẩn danh'
            : state.profile.momName
            ? `Mẹ ${state.profile.momName}`
            : 'Mẹ bầu MD Care';
          const handleSlug = isAnonymous
            ? 'mebau.andanh'
            : state.profile.momName
            ? state.profile.momName
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]/g, '') || 'mebau.antam'
            : 'mebau.antam';
          return {
            communityPosts: state.communityPosts.map((post) => {
              if (post.id !== postId) return post;
              return {
                ...post,
                comments: [
                  ...post.comments,
                  {
                    id: `cc-${Date.now()}`,
                    authorName: momDisplayName,
                    authorHandle: handleSlug,
                    isAnonymous,
                    isMine: true,
                    createdAtLabel: 'Vừa xong',
                    content: trimmed,
                    likesCount: 0,
                    likedByMe: false,
                  },
                ],
              };
            }),
          };
        }),

      toggleLikeCommunityComment: (postId, commentId) =>
        set((state) => ({
          communityPosts: state.communityPosts.map((post) => {
            if (post.id !== postId) return post;
            return {
              ...post,
              comments: post.comments.map((c) => {
                if (c.id !== commentId) return c;
                const nextLiked = !c.likedByMe;
                return {
                  ...c,
                  likedByMe: nextLiked,
                  likesCount: Math.max(0, c.likesCount + (nextLiked ? 1 : -1)),
                };
              }),
            };
          }),
        })),

      shareCommunityPost: (postId) =>
        set((state) => ({
          communityPosts: state.communityPosts.map((post) =>
            post.id === postId
              ? { ...post, shareCount: post.shareCount + 1 }
              : post
          ),
        })),

      toggleSaveCommunityPost: (postId) =>
        set((state) => {
          const alreadySaved = state.savedCommunityPostIds.includes(postId);
          const nextSavedIds = alreadySaved
            ? state.savedCommunityPostIds.filter((id) => id !== postId)
            : [postId, ...state.savedCommunityPostIds];
          return {
            savedCommunityPostIds: nextSavedIds,
            communityPosts: state.communityPosts.map((post) =>
              post.id === postId
                ? {
                    ...post,
                    saveCount: Math.max(
                      0,
                      post.saveCount + (alreadySaved ? -1 : 1)
                    ),
                  }
                : post
            ),
          };
        }),
    }),
    {
      name: 'an-tam-pregnancy-db-v1',
      version: CURRENT_SCHEMA_VERSION,
      storage: createJSONStorage(() => indexedDBStorage),
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState as Record<string, unknown>) || {};
        if (version < 2) {
          const oldVisits = Array.isArray(state.checkupVisits) ? state.checkupVisits : [];
          const migratedAppointments: Appointment[] = [];
          const migratedResults: CheckupResult[] = [];

          for (const v of oldVisits as Record<string, unknown>[]) {
            if (v && v.isUpcoming) {
              migratedAppointments.push({
                id: String(v.id || `ap-${Date.now()}`),
                dateISO: String(v.dateISO || getTodayISO()),
                timeStr: String(v.timeSlot || '09:00'),
                title: String(v.title || 'Khám thai định kỳ'),
                place: String(v.hospitalOrDoctor || ''),
                note: String(v.doctorAdvice || ''),
                checklistDone: Array.isArray(v.checklistDone)
                  ? (v.checklistDone as string[])
                  : [],
              });
            } else if (v) {
              const bpStr = typeof v.bloodPressure === 'string' ? v.bloodPressure : '';
              const bpParts = bpStr.split('/').map((n) => Number(n.trim()));
              migratedResults.push({
                id: String(v.id || `cr-${Date.now()}`),
                dateISO: String(v.dateISO || getTodayISO()),
                gaWeeks: Number(v.weekNumber || 20),
                gaDays: 0,
                place: String(v.hospitalOrDoctor || ''),
                momWeightKg: typeof v.momWeightKg === 'number' ? v.momWeightKg : undefined,
                bpSystolic: !isNaN(bpParts[0]) && bpParts[0] > 0 ? bpParts[0] : undefined,
                bpDiastolic: !isNaN(bpParts[1]) && bpParts[1] > 0 ? bpParts[1] : undefined,
                bpdMm: typeof v.bpdMm === 'number' ? v.bpdMm : undefined,
                flMm: typeof v.flMm === 'number' ? v.flMm : undefined,
                efwGrams: typeof v.efwGrams === 'number' ? v.efwGrams : undefined,
                afiCm: typeof v.afiCm === 'number' ? v.afiCm : undefined,
                doctorAdvice: String(v.doctorAdvice || ''),
                source: 'manual',
                confirmedByMom: true,
              });
            }
          }

          return {
            ...state,
            appointments: migratedAppointments,
            checkupResults: migratedResults,
            consent: state.consent || EMPTY_CONSENT,
            skippedMilestoneIds: state.skippedMilestoneIds || [],
            homeBpLogs: state.homeBpLogs || [],
          };
        }
        return state;
      },
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        isDemoMode: state.isDemoMode,
        darkMode: state.darkMode,
        consent: state.consent,
        waterCupsToday: state.waterCupsToday,
        profile: state.profile,
        kickSessions: state.kickSessions,
        contractions: state.contractions,
        journalEntries: state.journalEntries,
        symptomLogs: state.symptomLogs,
        appointments: state.appointments,
        checkupResults: state.checkupResults,
        skippedMilestoneIds: state.skippedMilestoneIds,
        homeBpLogs: state.homeBpLogs,
        toolHistory: state.toolHistory,
        completedCourseIds: state.completedCourseIds,
        checkedBagItemIds: state.checkedBagItemIds,
        favoriteBabyNames: state.favoriteBabyNames,
        vitamins: state.vitamins,
        doctorQuestions: state.doctorQuestions,
        savedArticleIds: state.savedArticleIds,
        savedCommunityPostIds: state.savedCommunityPostIds,
        followedAuthorHandles: state.followedAuthorHandles,
        readerFontSize: state.readerFontSize,
        readerTheme: state.readerTheme,
        articleComments: state.articleComments,
        communityPosts: state.communityPosts,
      }),
    }
  )
);
