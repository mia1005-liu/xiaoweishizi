import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { COLLECTIONS } from './learn-data';

export type AppView = 'home' | 'collection' | 'learn' | 'review' | 'knownStats' | 'todayLearned';

// 复习条目
export interface ReviewEntry {
  charId: string;
  collectionId: string;
  startDate: string; // YYYY-MM-DD
  completedStages: boolean[]; // 6个阶段: [当日, 次日, 第3天, 第7天, 第15天, 第30天]
}

// 每日学习记录
export interface DailyRecord {
  known: string[];   // 当日认识的字 charId 列表
  unknown: string[]; // 当日不认识的字 charId 列表
}

// 间隔复习天数偏移
export const REVIEW_OFFSETS = [0, 1, 3, 7, 15, 30];
export const REVIEW_LABELS = ['当日', '次日', '第3天', '第7天', '第15天', '第30天'];

interface LearnState {
  // 视图状态
  currentView: AppView;
  setView: (view: AppView) => void;

  // 当前合集
  currentCollectionId: string | null;
  setCurrentCollectionId: (id: string) => void;

  // 当前学习的字卡索引
  currentCharIndex: number;
  setCurrentCharIndex: (index: number) => void;

  // 过滤后的字卡索引列表（用于过滤视图中的导航）
  filteredCharIndices: number[];
  setFilteredCharIndices: (indices: number[]) => void;

  // 字卡状态：charId -> 'known' | 'unknown' | null
  charStates: Record<string, 'known' | 'unknown' | null>;
  setCharState: (charId: string, state: 'known' | 'unknown') => void;

  // 不认识弹窗
  showUnknownModal: boolean;
  setShowUnknownModal: (show: boolean) => void;

  // 复习系统
  reviewEntries: Record<string, ReviewEntry>;
  openReview: () => void;
  completeReviewStage: (charId: string) => void;

  // 每日学习历史
  dailyHistory: Record<string, DailyRecord>;

  // Actions
  openCollection: (collectionId: string) => void;
  openLearn: (charIndex: number) => void;
  goBack: () => void;
  goHome: () => void;
  markKnown: () => void;
  markUnknown: () => void;
  resetAll: () => void;
  getKnownCountForCollection: (collectionId: string) => number;
  openKnownStats: () => void;
  openTodayLearned: () => void;
}

// Helper to find a collection
function findCollection(id: string) {
  return COLLECTIONS.find((c) => c.id === id);
}

// 根据 charId 找到字卡数据
export function findCharById(charId: string) {
  for (const collection of COLLECTIONS) {
    const char = collection.characters.find(c => c.id === charId);
    if (char) return { char, collection };
  }
  return null;
}

// 获取本地日期字符串 YYYY-MM-DD
export function getLocalDateStr(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 计算复习日期列表
export function getReviewDates(startDate: string): string[] {
  const start = new Date(startDate + 'T00:00:00');
  return REVIEW_OFFSETS.map((offset) => {
    const date = new Date(start);
    date.setDate(date.getDate() + offset);
    return getLocalDateStr(date);
  });
}

// ==========================================
// 派生计算函数（供组件用 useMemo 调用）
// ==========================================

/** 从 charStates 计算总识字量（按实际汉字去重，不同合集相同字只计一次） */
export function computeTotalKnown(charStates: Record<string, 'known' | 'unknown' | null>): number {
  const uniqueChars = new Set<string>();
  for (const [charId, state] of Object.entries(charStates)) {
    if (state !== 'known') continue;
    for (const collection of COLLECTIONS) {
      const char = collection.characters.find(c => c.id === charId);
      if (char) {
        uniqueChars.add(char.char);
        break;
      }
    }
  }
  return uniqueChars.size;
}

/** 从 dailyHistory 计算今日学习总量 */
export function computeTodayLearnedCount(dailyHistory: Record<string, DailyRecord>): number {
  const todayStr = getLocalDateStr();
  const record = dailyHistory[todayStr];
  if (!record) return 0;
  return record.known.length + record.unknown.length;
}

/** 从 dailyHistory 计算累计学习总量 */
export function computeTotalLearned(dailyHistory: Record<string, DailyRecord>): number {
  let total = 0;
  Object.values(dailyHistory).forEach(record => {
    total += record.known.length + record.unknown.length;
  });
  return total;
}

// 识字量等级标准
export interface LiteracyLevel {
  level: number;
  label: string;
  age: string;
  minChars: number;
  maxChars: number;
  description: string;
  icon: string;
  color: string;
}

export const LITERACY_LEVELS: LiteracyLevel[] = [
  { level: 1, label: '启蒙', age: '2-3岁', minChars: 0, maxChars: 100, description: '认识少量常见汉字', icon: '🌱', color: '#A3E635' },
  { level: 2, label: '入门', age: '3-4岁', minChars: 100, maxChars: 300, description: '能认读简单词语', icon: '🌿', color: '#4ADE80' },
  { level: 3, label: '基础', age: '4-5岁', minChars: 300, maxChars: 500, description: '能阅读简单绘本', icon: '🌳', color: '#22C55E' },
  { level: 4, label: '幼小衔接', age: '5-6岁', minChars: 500, maxChars: 800, description: '具备小学入学基础', icon: '🏫', color: '#16A34A' },
  { level: 5, label: '一年级', age: '6-7岁', minChars: 800, maxChars: 1300, description: '达到一年级识字要求', icon: '📖', color: '#15803D' },
  { level: 6, label: '二年级', age: '7-8岁', minChars: 1300, maxChars: 1600, description: '达到二年级识字要求', icon: '📚', color: '#166534' },
  { level: 7, label: '中年级', age: '8-10岁', minChars: 1600, maxChars: 2500, description: '具备独立阅读能力', icon: '🎓', color: '#14532D' },
  { level: 8, label: '高年级', age: '10-12岁', minChars: 2500, maxChars: 3500, description: '广泛阅读各类书籍', icon: '🏆', color: '#052e16' },
];

// 根据识字量获取当前等级
export function getLiteracyLevel(knownCount: number): LiteracyLevel {
  for (let i = LITERACY_LEVELS.length - 1; i >= 0; i--) {
    if (knownCount >= LITERACY_LEVELS[i].minChars) {
      return LITERACY_LEVELS[i];
    }
  }
  return LITERACY_LEVELS[0];
}

// 同龄超越百分比估算（简化模型）
export function getPeerPercentile(knownCount: number, age: string): number {
  const ageRanges: Record<string, { median: number; sd: number }> = {
    '2-3岁': { median: 50, sd: 40 },
    '3-4岁': { median: 200, sd: 80 },
    '4-5岁': { median: 400, sd: 100 },
    '5-6岁': { median: 650, sd: 120 },
    '6-7岁': { median: 1050, sd: 150 },
    '7-8岁': { median: 1450, sd: 150 },
    '8-10岁': { median: 2000, sd: 200 },
    '10-12岁': { median: 3000, sd: 300 },
  };

  const data = ageRanges[age] || ageRanges['5-6岁'];
  const z = (knownCount - data.median) / data.sd;
  const percentile = Math.round(normalCDF(z) * 100);
  return Math.max(1, Math.min(99, percentile));
}

function normalCDF(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

export const useLearnStore = create<LearnState>()(
  persist(
    (set, get) => ({
      currentView: 'home',
      currentCollectionId: null,
      currentCharIndex: 0,
      charStates: {},
      showUnknownModal: false,
      reviewEntries: {},
      dailyHistory: {},
      filteredCharIndices: [],

      setView: (view) => set({ currentView: view }),
      setCurrentCollectionId: (id) => set({ currentCollectionId: id }),
      setCurrentCharIndex: (index) => set({ currentCharIndex: index }),
      setCharState: (charId, state) =>
        set((s) => ({
          charStates: { ...s.charStates, [charId]: state },
        })),
      setShowUnknownModal: (show) => set({ showUnknownModal: show }),
      setFilteredCharIndices: (indices) => set({ filteredCharIndices: indices }),

      openCollection: (collectionId) => {
        set({
          currentView: 'collection',
          currentCollectionId: collectionId,
        });
      },

      openLearn: (charIndex) => {
        set({
          currentView: 'learn',
          currentCharIndex: charIndex,
        });
      },

      openReview: () => {
        set({ currentView: 'review' });
      },

      openKnownStats: () => {
        set({ currentView: 'knownStats' });
      },

      openTodayLearned: () => {
        set({ currentView: 'todayLearned' });
      },

      goBack: () => {
        const { currentView } = get();
        if (currentView === 'learn') {
          set({ currentView: 'collection', showUnknownModal: false });
        } else if (currentView === 'collection') {
          set({ currentView: 'home' });
        } else if (currentView === 'review' || currentView === 'knownStats' || currentView === 'todayLearned') {
          set({ currentView: 'home' });
        }
      },

      goHome: () => {
        set({
          currentView: 'home',
          currentCollectionId: null,
          currentCharIndex: 0,
          showUnknownModal: false,
        });
      },

      resetAll: () => {
        set({
          charStates: {},
          reviewEntries: {},
          dailyHistory: {},
          currentView: 'home',
          currentCollectionId: null,
          currentCharIndex: 0,
          showUnknownModal: false,
        });
      },

      markKnown: () => {
        const { currentCollectionId, currentCharIndex, charStates, filteredCharIndices } = get();
        if (!currentCollectionId) return;

        const collection = findCollection(currentCollectionId);
        if (!collection || currentCharIndex >= collection.characters.length) return;

        const charItem = collection.characters[currentCharIndex];

        // 更新字卡状态（跨合集同步）
        const syncStates: Record<string, 'known'> = { [charItem.id]: 'known' };
        const currentChar = charItem.char;
        for (const col of COLLECTIONS) {
          for (const c of col.characters) {
            if (c.char === currentChar && c.id !== charItem.id) {
              syncStates[c.id] = 'known';
            }
          }
        }
        set((s) => ({
          charStates: { ...s.charStates, ...syncStates },
        }));

        // 记录到每日历史（仅首次标记时）
        const todayStr = getLocalDateStr();
        const isNewKnown = charStates[charItem.id] !== 'known';
        if (isNewKnown) {
          set((s) => {
            const todayRecord = s.dailyHistory[todayStr] || { known: [], unknown: [] };
            if (todayRecord.known.includes(charItem.id)) return {};
            return {
              dailyHistory: {
                ...s.dailyHistory,
                [todayStr]: {
                  ...todayRecord,
                  known: [...todayRecord.known, charItem.id],
                },
              },
            };
          });
        }

        // 按过滤列表或完整列表导航到下一个
        const hasFilter = filteredCharIndices.length > 0;
        const navList = hasFilter ? filteredCharIndices : collection.characters.map((_, i) => i);
        const navPos = navList.indexOf(currentCharIndex);
        const nextNavIndex = navPos + 1;
        if (nextNavIndex < navList.length) {
          set({ currentCharIndex: navList[nextNavIndex], showUnknownModal: false });
        } else {
          set({ showUnknownModal: false });
        }
      },

      markUnknown: () => {
        const { currentCollectionId, currentCharIndex, charStates, reviewEntries } = get();
        if (!currentCollectionId) return;

        const collection = findCollection(currentCollectionId);
        if (!collection || currentCharIndex >= collection.characters.length) return;

        const charItem = collection.characters[currentCharIndex];
        const todayStr = getLocalDateStr();

        // 更新字卡状态（跨合集同步）
        const syncStates: Record<string, 'unknown'> = { [charItem.id]: 'unknown' };
        const currentChar = charItem.char;
        for (const col of COLLECTIONS) {
          for (const c of col.characters) {
            if (c.char === currentChar && c.id !== charItem.id) {
              syncStates[c.id] = 'unknown';
            }
          }
        }
        set((s) => ({
          charStates: { ...s.charStates, ...syncStates },
          showUnknownModal: true,
        }));

        // 记录到每日历史（仅首次标记时）
        const isNewUnknown = charStates[charItem.id] !== 'unknown';
        if (isNewUnknown) {
          set((s) => {
            const todayRecord = s.dailyHistory[todayStr] || { known: [], unknown: [] };
            if (todayRecord.unknown.includes(charItem.id)) return {};
            return {
              dailyHistory: {
                ...s.dailyHistory,
                [todayStr]: {
                  ...todayRecord,
                  unknown: [...todayRecord.unknown, charItem.id],
                },
              },
            };
          });
        }

        // 如果没有复习条目，创建一个
        if (!reviewEntries[charItem.id]) {
          set((s) => ({
            reviewEntries: {
              ...s.reviewEntries,
              [charItem.id]: {
                charId: charItem.id,
                collectionId: currentCollectionId,
                startDate: todayStr,
                completedStages: [false, false, false, false, false, false],
              },
            },
          }));
        }
      },

      completeReviewStage: (charId: string) => {
        const entry = get().reviewEntries[charId];
        if (!entry) return;

        const todayStr = getLocalDateStr();
        const reviewDates = getReviewDates(entry.startDate);

        const updatedStages = [...entry.completedStages];
        for (let i = 0; i < reviewDates.length; i++) {
          if (reviewDates[i] <= todayStr && !updatedStages[i]) {
            updatedStages[i] = true;
            break;
          }
        }

        const allDone = updatedStages.every(Boolean);

        set((s) => ({
          reviewEntries: {
            ...s.reviewEntries,
            [charId]: {
              ...entry,
              completedStages: updatedStages,
            },
          },
          // 全部6阶段完成后标记为已认识
          ...(allDone
            ? {
                charStates: {
                  ...s.charStates,
                  [charId]: 'known',
                },
              }
            : {}),
        }));
      },

      getKnownCountForCollection: (collectionId) => {
        const collection = findCollection(collectionId);
        if (!collection) return 0;

        const { charStates } = get();
        return collection.characters.filter((c) => charStates[c.id] === 'known').length;
      },
    }),
    {
      name: 'learn-store',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') return localStorage;
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      // 只持久化核心数据
      partialize: (state) => ({
        charStates: state.charStates,
        reviewEntries: state.reviewEntries,
        dailyHistory: state.dailyHistory,
      }),
    }
  )
);
