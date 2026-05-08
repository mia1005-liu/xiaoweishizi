import { create } from 'zustand';
import { DifficultyLevel } from './assessment-data';

export type AppView = 'home' | 'name-input' | 'assessment' | 'result';

interface AssessmentState {
  // 视图状态
  currentView: AppView;
  setView: (view: AppView) => void;

  // 用户信息
  childName: string;
  setChildName: (name: string) => void;

  // 测评状态
  currentIndex: number;
  results: Record<string, boolean>; // char -> known (true/false)
  currentLevel: DifficultyLevel;
  consecutiveWrong: number;
  isFinished: boolean;
  earlyExit: boolean;

  // 鼓励文案
  encouragement: string;
  setEncouragement: (text: string) => void;

  // 动作
  startAssessment: () => void;
  answerQuestion: (char: string, known: boolean) => void;
  skipQuestion: (char: string) => void;
  finishAssessment: () => void;
  resetAssessment: () => void;
  goHome: () => void;
}

export const useAssessmentStore = create<AssessmentState>((set, get) => ({
  // 初始状态
  currentView: 'home',
  childName: '',
  currentIndex: 0,
  results: {},
  currentLevel: 'L1',
  consecutiveWrong: 0,
  isFinished: false,
  earlyExit: false,
  encouragement: '',

  setView: (view) => set({ currentView: view }),
  setChildName: (name) => set({ childName: name }),
  setEncouragement: (text) => set({ encouragement: text }),

  startAssessment: () => {
    set({
      currentView: 'assessment',
      currentIndex: 0,
      results: {},
      currentLevel: 'L1',
      consecutiveWrong: 0,
      isFinished: false,
      earlyExit: false,
      encouragement: '',
    });
  },

  answerQuestion: (char, known) => {
    const state = get();
    const newResults = { ...state.results, [char]: known };

    if (!known) {
      const newConsecutiveWrong = state.consecutiveWrong + 1;

      // 连续答错5题，提前结束
      if (newConsecutiveWrong >= 5) {
        set({
          results: newResults,
          consecutiveWrong: newConsecutiveWrong,
          isFinished: true,
          earlyExit: true,
          currentView: 'result',
          encouragement: '测评结束啦！来看看结果吧~',
        });
        return;
      }

      set({
        results: newResults,
        consecutiveWrong: newConsecutiveWrong,
      });
    } else {
      set({
        results: newResults,
        consecutiveWrong: 0,
      });
    }

    // 移到下一题
    setTimeout(() => {
      set({ currentIndex: state.currentIndex + 1 });
    }, 300);
  },

  skipQuestion: (char) => {
    const state = get();
    const newResults = { ...state.results, [char]: false };
    const newConsecutiveWrong = state.consecutiveWrong + 1;

    if (newConsecutiveWrong >= 5) {
      set({
        results: newResults,
        consecutiveWrong: newConsecutiveWrong,
        isFinished: true,
        earlyExit: true,
        currentView: 'result',
        encouragement: '测评结束啦！来看看结果吧~',
        currentIndex: state.currentIndex + 1,
      });
      return;
    }

    set({
      results: newResults,
      consecutiveWrong: newConsecutiveWrong,
      currentIndex: state.currentIndex + 1,
    });
  },

  finishAssessment: () => {
    set({
      isFinished: true,
      currentView: 'result',
      encouragement: '太棒了！全部完成了！来看看结果吧~',
    });
  },

  resetAssessment: () => {
    set({
      currentView: 'home',
      currentIndex: 0,
      results: {},
      currentLevel: 'L1',
      consecutiveWrong: 0,
      isFinished: false,
      earlyExit: false,
      encouragement: '',
    });
  },

  goHome: () => {
    set({
      currentView: 'home',
      currentIndex: 0,
      results: {},
      currentLevel: 'L1',
      consecutiveWrong: 0,
      isFinished: false,
      earlyExit: false,
      encouragement: '',
    });
  },
}));
