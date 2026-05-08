'use client';

import { useLearnStore, getLocalDateStr, getReviewDates, REVIEW_LABELS, LITERACY_LEVELS, getLiteracyLevel, getPeerPercentile, findCharById, computeTotalKnown, computeTodayLearnedCount, computeTotalLearned } from '@/lib/learn-store';
import type { ReviewEntry } from '@/lib/learn-store';
import { COLLECTIONS, getCharSubLevel } from '@/lib/learn-data';
import type { SubLevel } from '@/lib/learn-data';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, BookOpen, Star, ChevronRight, ChevronLeft, ChevronDown,
  GraduationCap, RefreshCw, Volume2, CalendarDays,
  Check, X, Eye, EyeOff, Clock, Trophy, BarChart3,
  Users, TrendingUp, Zap, BookCheck, Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

// 主题色
const THEME = '#21C978';
const THEME_LIGHT = '#E8FAF0';
const THEME_MID = '#A7F3D0';

export default function LearnPage() {
  const { currentView } = useLearnStore();

  return (
    <div className="min-h-screen relative" style={{ background: 'linear-gradient(180deg, rgba(33,201,120,0.35) 0%, #E7F6F1 100%) 0 0 / 100% 10vh no-repeat, #E7F6F1' }}>
      <div className="mx-auto max-w-3xl min-h-screen relative">
        <AnimatePresence mode="wait">
          {currentView === 'home' && <HomePage key="home" />}
          {currentView === 'collection' && <CollectionPage key="collection" />}
          {currentView === 'learn' && <LearnPageView key="learn" />}
          {currentView === 'review' && <ReviewPage key="review" />}
          {currentView === 'knownStats' && <KnownStatsPage key="knownStats" />}
          {currentView === 'todayLearned' && <TodayLearnedPage key="todayLearned" />}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ==========================================
// 田字格 SVG 组件（大字详情页用）
// ==========================================
function TianzigeGrid({ size = 200 }: { size?: number }) {
  const s = size;

  return (
    <div className="relative" style={{ width: s, height: s }}>
      <svg
        width={s}
        height={s}
        viewBox={`0 0 ${s} ${s}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0"
      >
        {/* 白色背景 */}
        <rect x="0" y="0" width={s} height={s} rx="12" fill="white" />
        {/* 外框 - 主题色实线 */}
        <rect
          x="1.5" y="1.5"
          width={s - 3} height={s - 3}
          rx="12"
          stroke={THEME}
          strokeWidth="2.5"
          fill="none"
        />
        {/* 水平虚线 */}
        <line
          x1="12" y1={s / 2} x2={s - 12} y2={s / 2}
          stroke={THEME}
          strokeWidth="1"
          strokeDasharray="8 5"
          opacity="0.3"
        />
        {/* 垂直虚线 */}
        <line
          x1={s / 2} y1="12" x2={s / 2} y2={s - 12}
          stroke={THEME}
          strokeWidth="1"
          strokeDasharray="8 5"
          opacity="0.3"
        />
        {/* 对角虚线 */}
        <line
          x1="12" y1="12" x2={s - 12} y2={s - 12}
          stroke={THEME}
          strokeWidth="0.8"
          strokeDasharray="6 6"
          opacity="0.2"
        />
        <line
          x1={s - 12} y1="12" x2="12" y2={s - 12}
          stroke={THEME}
          strokeWidth="0.8"
          strokeDasharray="6 6"
          opacity="0.2"
        />
      </svg>
    </div>
  );
}

// ==========================================
// 四线三格拼音组件（标准四线谱）
// ==========================================
function PinyinStaff({ pinyin, width = 200 }: { pinyin: string; width?: number }) {
  return (
    <div className="flex items-center justify-center" style={{ width, minHeight: 36 }}>
      <span
        className="text-[26px] sm:text-[32px] text-gray-600 tracking-wider"
        style={{ fontFamily: '"Noto Sans SC", system-ui, sans-serif', fontWeight: 400 }}
      >
        {pinyin}
      </span>
    </div>
  );
}

// ==========================================
// 字卡田字格（卡片自身即田字格，响应式撑满）
// ==========================================
function CardTianzige({ children, status }: {
  children: React.ReactNode;
  status?: 'known' | 'unknown' | null;
}) {
  // 状态颜色
  const ringColor = status === 'known' ? '#22C55E' : status === 'unknown' ? '#EF4444' : '#D1D5DB';
  const bgColor = status === 'known' ? '#F0FDF4' : status === 'unknown' ? '#FEF2F2' : '#FAFAFA';
  // 灰色状态下虚线更明显
  const dashOpacity = !status ? 0.55 : status === 'known' ? 0.4 : 0.4;
  const crossOpacity = !status ? 0.35 : status === 'known' ? 0.25 : 0.25;
  // viewBox 固定 100x100，SVG 自动撑满
  const vb = 100;
  const pad = 4;

  return (
    <div className="relative w-full" style={{ aspectRatio: '1 / 1' }}>
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${vb} ${vb}`}
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0"
      >
        {/* 背景 */}
        <rect x="0" y="0" width={vb} height={vb} rx="8" fill={bgColor} />
        {/* 外框 */}
        <rect
          x="1" y="1"
          width={vb - 2} height={vb - 2}
          rx="8"
          stroke={ringColor}
          strokeWidth="1.5"
          fill="none"
        />
        {/* 水平中心虚线 */}
        <line
          x1={pad} y1={vb / 2} x2={vb - pad} y2={vb / 2}
          stroke={ringColor}
          strokeWidth="0.8"
          strokeDasharray="4 3"
          opacity={dashOpacity}
        />
        {/* 垂直中心虚线 */}
        <line
          x1={vb / 2} y1={pad} x2={vb / 2} y2={vb - pad}
          stroke={ringColor}
          strokeWidth="0.8"
          strokeDasharray="4 3"
          opacity={dashOpacity}
        />
        {/* 左上到右下对角虚线 */}
        <line
          x1={pad} y1={pad} x2={vb - pad} y2={vb - pad}
          stroke={ringColor}
          strokeWidth="0.5"
          strokeDasharray="3 3"
          opacity={crossOpacity}
        />
        {/* 右上到左下对角虚线 */}
        <line
          x1={vb - pad} y1={pad} x2={pad} y2={vb - pad}
          stroke={ringColor}
          strokeWidth="0.5"
          strokeDasharray="3 3"
          opacity={crossOpacity}
        />
      </svg>
      {/* 内容居中 */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
      {/* 状态标识 - 右上角 */}
      <div className="absolute -top-1 -right-1 z-10">
        {status === 'known' && (
          <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
            <Check className="w-2.5 h-2.5 text-white" />
          </div>
        )}
        {status === 'unknown' && (
          <div className="w-4 h-4 rounded-full bg-red-400 flex items-center justify-center">
            <X className="w-2.5 h-2.5 text-white" />
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 高亮关键字组件
// ==========================================
function HighlightKeyword({ text, keyword }: { text: string; keyword: string }) {
  if (!text.includes(keyword)) {
    return <>{text}</>;
  }
  const parts = text.split(keyword);
  return (
    <>
      {parts[0]}
      <span
        className="font-bold underline decoration-2 underline-offset-2"
        style={{ color: THEME, textDecorationColor: THEME_MID }}
      >
        {keyword}
      </span>
      {parts.slice(1).join(keyword)}
    </>
  );
}

// 首页
function HomePage() {
  const { charStates, dailyHistory, reviewEntries, openCollection, openReview, openKnownStats, openTodayLearned, resetAll } = useLearnStore();
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [childAge, setChildAge] = useState(() => {
    if (typeof window === 'undefined') return '4-5岁';
    return localStorage.getItem('childAge') || '4-5岁';
  });

  const ageOptions = ['2-3岁', '3-4岁', '4-5岁', '5-6岁', '6-7岁', '7-8岁', '8-10岁'];

  // 从 charStates 动态计算总识字量（不依赖手动同步）
  const totalKnown = useMemo(() => computeTotalKnown(charStates), [charStates]);

  // 从 dailyHistory 动态计算今日学习量（不依赖手动同步）
  const todayLearnedCount = useMemo(() => computeTodayLearnedCount(dailyHistory), [dailyHistory]);

  // 计算今日待复习字数
  const todayReviewCharCount = useMemo(() => {
    const todayStr = getLocalDateStr();
    return Object.values(reviewEntries).filter(entry => {
      const dates = getReviewDates(entry.startDate);
      const stageIndex = dates.indexOf(todayStr);
      return stageIndex !== -1 && !entry.completedStages[stageIndex];
    }).length;
  }, [reviewEntries]);

  // 计算总待复习字数
  const totalReviewPending = useMemo(() => {
    return Object.values(reviewEntries).filter(entry => !entry.completedStages.every(Boolean)).length;
  }, [reviewEntries]);

  const statsCards = [
    {
      label: '已识字量',
      value: totalKnown,
      unit: '字',
      icon: <BookOpen className="w-6 h-6" />,
      gradient: 'linear-gradient(135deg, #21C978, #34D399)',
      solidShadow: '0 6px 0px #16A34A',
      onClick: openKnownStats,
    },
    {
      label: '今日已学',
      value: todayLearnedCount,
      unit: '字',
      icon: <Check className="w-6 h-6" />,
      gradient: 'linear-gradient(135deg, #F59E0B, #FBBF24)',
      solidShadow: '0 6px 0px #D97706',
      onClick: openTodayLearned,
    },
    {
      label: '待复习',
      value: totalReviewPending,
      unit: '字',
      icon: <RefreshCw className="w-6 h-6" />,
      gradient: 'linear-gradient(135deg, #3B82F6, #60A5FA)',
      solidShadow: '0 6px 0px #2563EB',
      onClick: openReview,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen px-4 sm:px-6 py-6 pb-8 relative"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <img src="/logo2.png" alt="识字乐园" className="h-11 object-contain" />
        <button
          onClick={() => setShowSettingsDialog(true)}
          className="w-10 h-10 rounded-xl bg-white/70 border border-gray-200/60 flex items-center justify-center hover:bg-gray-100 transition-colors"
        >
          <Settings className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8">
        {statsCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.1 }}
          >
            <Card className="border-none overflow-hidden cursor-pointer transition-all duration-300 p-0 py-0 gap-0" style={{ boxShadow: stat.solidShadow }}>
              <div className="p-4" onClick={stat.onClick} style={{ background: stat.gradient }}>
                <div className="mb-2 text-white/80">
                  {stat.icon}
                </div>
                <div className="flex items-end gap-0.5">
                  <span className="text-[37px] sm:text-[46px] font-black text-white">
                    {stat.value}
                  </span>
                  <span className="text-[19px] font-medium text-white/70 mb-1">{stat.unit}</span>
                </div>
                <p className="text-[16px] font-bold text-white mt-1">{stat.label}</p>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* 今日待复习 Banner */}
      {todayReviewCharCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-6"
        >
          <Card
            className="border-none overflow-hidden cursor-pointer transition-shadow p-0 py-0 gap-0"
            onClick={openReview}
          >
            <div
              className="p-4 flex items-center gap-3"
              style={{ background: 'white' }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#FEF9C3' }}>
                <CalendarDays className="w-5 h-5 text-amber-500" />
              </div>
              <div className="flex-1">
                <p className="text-[17px] font-bold text-gray-900">今日待复习</p>
                <p className="text-[14px] text-gray-500">{todayReviewCharCount} 个字需要复习</p>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </Card>
        </motion.div>
      )}

      {/* Section Title */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[22px] font-bold text-gray-900">📚 识字合集</h2>
        <span className="text-[16px] text-gray-400">共 {COLLECTIONS.length} 个合集</span>
      </div>

      {/* Collection Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {COLLECTIONS.map((collection, i) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            index={i}
            onClick={() => openCollection(collection.id)}
          />
        ))}
      </div>

      {/* Settings Dialog */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-[360px] sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center text-[20px]">⚙️ 设置</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[16px]">👶</span>
                <span className="text-[15px] font-bold text-gray-800">宝贝年龄</span>
                <span className="text-[13px] text-gray-400 ml-1">用于同龄识字量对比</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ageOptions.map(age => (
                  <button
                    key={age}
                    onClick={() => { setChildAge(age); localStorage.setItem('childAge', age); }}
                    className={`px-3 py-1.5 rounded-lg text-[14px] font-medium transition-all ${childAge === age ? 'text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    style={childAge === age ? { backgroundColor: THEME } : undefined}
                  >
                    {age}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl px-3 py-1.5 border border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-gray-500">当前识字量</span>
                <span className="text-[14px] font-bold" style={{ color: THEME }}>{totalKnown} 字</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-gray-500">学习天数</span>
                <span className="text-[14px] font-bold text-gray-700">{Object.keys(dailyHistory).length} 天</span>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            <button
              onClick={() => { setShowSettingsDialog(false); setShowResetConfirm(true); }}
              className="w-full p-3 rounded-xl text-left hover:bg-gray-50 transition-colors flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
                <X className="w-4 h-4 text-red-500" />
              </div>
              <div className="flex-1">
                <p className="text-[15px] font-medium text-gray-800">清空学习数据</p>
                <p className="text-[12px] text-gray-400">保留年龄设置，清除识字进度和复习计划</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </button>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowSettingsDialog(false)} className="w-full h-11 rounded-xl text-[16px] text-white border-none font-bold" style={{ backgroundColor: THEME, boxShadow: '0px 4px 0px #16A34A' }}>
              完成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Confirm Dialog */}
      <Dialog open={showResetConfirm} onOpenChange={setShowResetConfirm}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-[360px] sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center text-[20px]">⚠️ 确认清空</DialogTitle>
            <DialogDescription className="text-center text-[16px]">
              确定要清空所有学习数据吗？此操作不可撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button onClick={() => { resetAll(); setShowResetConfirm(false); }} className="w-full h-12 rounded-xl text-white text-[20px] font-bold border-none" style={{ backgroundColor: '#EF4444', boxShadow: '4px 4px 0px #DC2626' }}>
              确认清空
            </Button>
            <Button onClick={() => setShowResetConfirm(false)} variant="ghost" className="w-full h-10 rounded-xl text-[16px] text-gray-500 hover:text-gray-700">
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

// ==========================================
// 合集卡片
// ==========================================
function CollectionCard({ collection, index, onClick }: {
  collection: typeof COLLECTIONS[0];
  index: number;
  onClick: () => void;
}) {
  const { charStates } = useLearnStore();
  const knownCount = collection.characters.filter(c => charStates[c.id] === 'known').length;
  const progress = collection.totalCount > 0 ? Math.round((knownCount / collection.totalCount) * 100) : 0;

  const stars = Array.from({ length: 5 }, (_, i) => (
    <Star
      key={i}
      className={`w-3.5 h-3.5 ${i < collection.difficulty ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`}
    />
  ));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.08 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card
        className="border-none cursor-pointer overflow-hidden transition-shadow p-0 py-0 gap-0"
        onClick={onClick}
      >
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between mb-3">
            <span className="text-3xl">{collection.icon}</span>
            <Badge
              className="text-[12px] px-2 py-0.5 border-none font-medium"
              style={{ backgroundColor: `${collection.color}15`, color: collection.color }}
            >
              {collection.level}
            </Badge>
          </div>
          <h3 className="text-[19px] sm:text-[20px] font-bold text-gray-900 mb-1">
            {collection.name}
          </h3>
          <p className="text-[16px] text-gray-500 mb-3">
            共 {collection.totalCount} 字
          </p>
          <div className="flex items-center gap-0.5 mb-3">
            {stars}
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-400">已学 {knownCount} 字</span>
              <span className="text-[14px] font-medium" style={{ color: collection.color }}>
                {progress}%
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: collection.color }}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
              />
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

// ==========================================
// 合集详情页 - 5×5 字卡网格（田字格版）
// ==========================================
function CollectionPage() {
  const { currentCollectionId, goBack, openLearn, charStates } = useLearnStore();
  const [filter, setFilter] = useState<'all' | 'known' | 'unknown'>('all');
  const [expandedLevel, setExpandedLevel] = useState<number | undefined>(undefined);

  const collection = COLLECTIONS.find(c => c.id === currentCollectionId);
  const characters = collection?.characters ?? [];

  const knownCount = characters.filter(c => charStates[c.id] === 'known').length;

  const filteredChars = (() => {
    if (filter === 'known') return characters.filter(c => charStates[c.id] === 'known');
    if (filter === 'unknown') return characters.filter(c => charStates[c.id] !== 'known');
    return characters;
  })();

  if (!collection) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen px-4 sm:px-6 py-4 pb-8"
    >
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-xl bg-white flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-[24px] font-bold text-gray-900">{collection.icon} {collection.name}</h1>
          <p className="text-[16px] text-gray-500">{collection.totalCount} 字 · {collection.level} · 已学 {knownCount} 字</p>
        </div>
      </div>

      {/* 学习进度 - 绿色渐变卡片 */}
      <div
        className="mb-4 rounded-2xl overflow-hidden p-4"
        style={{ background: 'linear-gradient(90deg, #21C978, #34D399)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[19px] font-medium text-white/80">学习进度</span>
          <span className="text-[19px] font-bold text-white">
            {knownCount}/{collection.totalCount}
          </span>
        </div>
        <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-white/80 transition-all duration-700"
            style={{ width: `${(knownCount / collection.totalCount) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 sm:overflow-visible">
        {([
          { key: 'all' as const, label: '全部', count: characters.length, icon: <BookOpen className="w-3.5 h-3.5" /> },
          { key: 'known' as const, label: '已认识', count: knownCount, icon: <Eye className="w-3.5 h-3.5" /> },
          { key: 'unknown' as const, label: '未认识', count: characters.length - knownCount, icon: <EyeOff className="w-3.5 h-3.5" /> },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
              filter === tab.key
                ? 'bg-white text-gray-900'
                : 'text-gray-400 hover:text-gray-600 hover:bg-white/50'
            }`}
          >
            {tab.icon}
            {tab.label}
            <span className={`px-1.5 py-0.5 rounded-md text-[14px] ${
              filter === tab.key ? 'bg-gray-100 text-gray-700' : 'bg-gray-50 text-gray-400'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 字卡网格 - 支持子级分组（手风琴）或平铺 */}
      {collection.subLevels && collection.subLevels.length > 0 ? (
        <div className="space-y-2">
          {collection.subLevels.map((sl) => {
            const levelChars = filteredChars.filter(c => {
              const sub = getCharSubLevel(c.id, collection.subLevels);
              return sub?.levelNum === sl.levelNum;
            });
            const levelKnown = levelChars.filter(c => charStates[c.id] === 'known').length;
            const isOpen = expandedLevel === sl.levelNum;

            if (levelChars.length === 0) return null;

            return (
              <Card key={sl.levelNum} className="p-2 border-none rounded-2xl overflow-hidden">
                {/* 手风琴标题 */}
                <button
                  onClick={() => setExpandedLevel(isOpen ? undefined : sl.levelNum)}
                  className="w-full flex items-center justify-between px-4 py-2 hover:bg-gray-50/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white" style={{ background: THEME }}>
                      {sl.levelNum}
                    </span>
                    <span className="text-[17px] font-semibold text-gray-800">{sl.name}</span>
                    <span className="text-[15px] text-gray-400">{levelChars.length} 字</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {levelKnown > 0 && (
                      <span className="text-[15px] font-medium" style={{ color: THEME }}>已学 {levelKnown}</span>
                    )}
                    <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {/* 手风琴内容 */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3 sm:px-4 pb-2.5 sm:pb-3">
                        {/* 子级进度条 */}
                        <div className="h-1 bg-gray-100 rounded-full overflow-hidden mb-2.5">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${(levelKnown / levelChars.length) * 100}%`,
                              background: THEME,
                            }}
                          />
                        </div>
                        <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5">
                          {levelChars.map((charItem, i) => {
                            const state = charStates[charItem.id];
                            const realIndex = characters.findIndex(c => c.id === charItem.id);
                            return (
                              <motion.div
                                key={charItem.id}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: Math.min(i * 0.015, 0.2) }}
                                whileTap={{ scale: 0.95 }}
                                whileHover={{ scale: 1.05 }}
                                onClick={() => {
                                  const filteredIndices = levelChars.map(c => characters.findIndex(ch => ch.id === c.id));
                                  useLearnStore.getState().setFilteredCharIndices(filteredIndices);
                                  openLearn(filteredIndices[i]);
                                }}
                                className="cursor-pointer"
                              >
                                <CardTianzige status={state}>
                                  <span
                                    className="text-[10vw] sm:text-[7vw] leading-none text-gray-800 font-medium select-none"
                                    style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}
                                  >
                                    {charItem.char}
                                  </span>
                                </CardTianzige>
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}

          {filteredChars.length === 0 && (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🎉</p>
              <p className="text-[19px] text-gray-400">
                {filter === 'known' ? '还没有认识任何字哦' : '已经全部认识了！'}
              </p>
            </div>
          )}
        </div>
      ) : (
      <Card className="border-none rounded-2xl overflow-hidden p-0 py-0 gap-0">
        <div className="p-3 sm:p-4">
          <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5">
            {filteredChars.map((charItem, i) => {
              const state = charStates[charItem.id];
              const realIndex = characters.findIndex(c => c.id === charItem.id);

              return (
                <motion.div
                  key={charItem.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3) }}
                  whileTap={{ scale: 0.95 }}
                  whileHover={{ scale: 1.05 }}
                  onClick={() => {
                    const filteredIndices = filteredChars.map(c => characters.findIndex(ch => ch.id === c.id));
                    useLearnStore.getState().setFilteredCharIndices(filteredIndices);
                    openLearn(filteredIndices[i]);
                  }}
                  className="cursor-pointer"
                >
                  {/* 田字格卡片撑满 */}
                  <CardTianzige status={state}>
                    <span
                      className="text-[10vw] sm:text-[7vw] leading-none text-gray-800 font-medium select-none"
                      style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}
                    >
                      {charItem.char}
                    </span>
                  </CardTianzige>
                </motion.div>
              );
            })}
          </div>
        </div>
      </Card>
      )}

      {!collection.subLevels && filteredChars.length === 0 && (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">🎉</p>
          <p className="text-[19px] text-gray-400">
            {filter === 'known' ? '还没有认识任何字哦' : '已经全部认识了！'}
          </p>
        </div>
      )}
    </motion.div>
  );
}

// ==========================================
// 认字学习页 - 大字田字格
// ==========================================
function LearnPageView() {
  const {
    currentCollectionId,
    currentCharIndex,
    goBack,
    charStates,
    markKnown,
    markUnknown,
    showUnknownModal,
    setShowUnknownModal,
  } = useLearnStore();

  const [animDirection, setAnimDirection] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [modalSpeaking, setModalSpeaking] = useState(false);

  const collection = COLLECTIONS.find(c => c.id === currentCollectionId);
  const characters = collection?.characters ?? [];
  const currentIndex = Math.min(currentCharIndex, characters.length - 1);
  const charItem = characters[currentIndex] ?? null;
  const state = charItem ? charStates[charItem.id] : undefined;
  const progress = characters.length > 0 ? Math.round(((currentIndex + 1) / characters.length) * 100) : 0;

  // Filtered navigation (item #4 + #13)
  const filteredCharIndices = useLearnStore(s => s.filteredCharIndices);
  const hasFilter = filteredCharIndices.length > 0;
  const navList = hasFilter ? filteredCharIndices : characters.map((_, i) => i);
  const navPos = navList.indexOf(currentIndex);
  const hasPrev = navPos > 0;
  const hasNext = navPos < navList.length - 1;
  const goPrev = () => { if (hasPrev) { setAnimDirection(-1); useLearnStore.getState().setCurrentCharIndex(navList[navPos - 1]); } };
  const goNext = () => { if (hasNext) { setAnimDirection(1); useLearnStore.getState().setCurrentCharIndex(navList[navPos + 1]); } };

  const handleKnown = useCallback(() => {
    setAnimDirection(1);
    markKnown();
  }, [markKnown]);

  const handleUnknown = useCallback(() => {
    markUnknown();
  }, [markUnknown]);

  const handleSpeak = useCallback(() => {
    if (!charItem) return;
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        setIsSpeaking(true);
        const utterance = new SpeechSynthesisUtterance(charItem.char);
        utterance.lang = 'zh-CN';
        utterance.rate = 0.8;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      }
    } catch (_e) {
      setIsSpeaking(false);
    }
  }, [charItem]);

  // Auto-play when unknown modal opens (item #10)
  useEffect(() => {
    if (showUnknownModal && charItem) {
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(charItem.char);
          utterance.lang = 'zh-CN';
          utterance.rate = 0.8;
          utterance.onstart = () => setModalSpeaking(true);
          utterance.onend = () => setModalSpeaking(false);
          utterance.onerror = () => setModalSpeaking(false);
          window.speechSynthesis.speak(utterance);
        }
      } catch (_e) {
        // Speech synthesis may not be available on all devices (e.g. iOS)
      }
    }
  }, [showUnknownModal, charItem]);

  const handleCloseModal = useCallback(() => {
    setShowUnknownModal(false);
    setAnimDirection(1);
    // Navigate within filtered list (item #4)
    const nextNavIndex = navPos + 1;
    if (nextNavIndex < navList.length) {
      useLearnStore.getState().setCurrentCharIndex(navList[nextNavIndex]);
    }
  }, [setShowUnknownModal, navPos, navList]);

  const isLast = !hasNext;

  if (!collection || !charItem) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen px-4 sm:px-6 py-4 pb-8 flex flex-col"
    >
      {/* Top Bar */}
      <div className="flex items-center gap-3 mb-3">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-xl bg-white flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <p className="text-[19px] font-medium text-gray-700">{collection.name}</p>
          <p className="text-[16px] text-gray-400">第 {currentIndex + 1} / {characters.length} 字</p>
        </div>
        {state === 'known' && (
          <Badge className="border-none text-sm" style={{ backgroundColor: THEME_LIGHT, color: THEME }}>✅ 已认识</Badge>
        )}
        {state === 'unknown' && (
          <Badge className="bg-red-50 text-red-500 border-red-200 text-sm">❌ 不认识</Badge>
        )}
      </div>

      {/* Progress - 绿色渐变 + 笑脸 */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">{progress >= 80 ? '😄' : progress >= 50 ? '😊' : '🙂'}</span>
          <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #21C978, #34D399)' }}
            />
          </div>
          <span className="text-[16px] text-gray-400 font-medium">{progress}%</span>
        </div>
      </div>

      {/* Character Card with 田字格 */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="relative w-full max-w-md">
          {/* Mobile: arrows overlaid on card, higher z-index */}
          {hasPrev && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={goPrev}
              className="sm:hidden absolute left-1 top-1/2 -translate-y-1/2 z-20 w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center"
            >
              <ChevronLeft className="w-7 h-7 text-gray-700" strokeWidth={2.5} />
            </motion.button>
          )}
          {hasNext && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={goNext}
              className="sm:hidden absolute right-1 top-1/2 -translate-y-1/2 z-20 w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center"
            >
              <ChevronRight className="w-7 h-7 text-gray-700" strokeWidth={2.5} />
            </motion.button>
          )}
          {/* Desktop: arrows at card sides */}
          {hasPrev && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={goPrev}
              className="hidden sm:flex absolute -left-20 top-1/2 -translate-y-1/2 z-10 w-14 h-14 rounded-full bg-white border border-gray-200 items-center justify-center"
            >
              <ChevronLeft className="w-7 h-7 text-gray-700" strokeWidth={2.5} />
            </motion.button>
          )}
          {hasNext && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={goNext}
              className="hidden sm:flex absolute -right-20 top-1/2 -translate-y-1/2 z-10 w-14 h-14 rounded-full bg-white border border-gray-200 items-center justify-center"
            >
              <ChevronRight className="w-7 h-7 text-gray-700" strokeWidth={2.5} />
            </motion.button>
          )}

          <AnimatePresence mode="wait" custom={animDirection}>
            <motion.div
              key={charItem.id}
              custom={animDirection}
              initial={{ opacity: 0, x: animDirection * 80 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -animDirection * 80 }}
              transition={{ duration: 0.3 }}
              className="w-full"
            >
              <Card
                className="border-none rounded-3xl overflow-hidden p-0 py-0 gap-0"
                style={{ boxShadow: '0 8px 30px rgba(33, 201, 120, 0.18)' }}
              >
                <div className="p-6 sm:p-8 flex flex-col items-center">
                  {/* 田字格 + 大字 */}
                  <div className="relative mb-4 sm:mb-6">
                    <TianzigeGrid size={200} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        className="text-[170px] leading-none text-gray-800 select-none"
                        style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}
                      >
                        {charItem.char}
                      </span>
                    </div>
                  </div>

                  {/* 四线三格拼音 + 小喇叭 */}
                  <div className="flex flex-col items-center gap-2 mb-4 sm:mb-6">
                    <PinyinStaff pinyin={charItem.pinyin} width={180} />
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={handleSpeak}
                      className="w-12 h-12 rounded-full flex items-center justify-center transition-all"
                      style={{
                        background: 'linear-gradient(135deg, #F97316, #FB923C)',
                      }}
                    >
                      <Volume2 className={`w-6 h-6 text-white ${isSpeaking ? 'animate-pulse' : ''}`} />
                    </motion.button>
                  </div>

                  {/* 组词 + 造句 */}
                  <div className="w-full space-y-3">
                    <div className="bg-gray-50 rounded-xl p-3 sm:p-4 border border-gray-100">
                      <p className="text-[16px] text-gray-400 mb-1">📌 组词</p>
                      <p className="text-[27px] sm:text-[30px] font-bold text-black">
                        {charItem.words.join('　')}
                      </p>
                    </div>

                    {/* 造句 - 样式与组词一致，高亮目标汉字 (item #8) */}
                    <div className="bg-gray-50 rounded-xl p-3 sm:p-4 border border-gray-100">
                      <p className="text-[16px] text-gray-400 mb-1">💬 造句</p>
                      <p className="text-[27px] sm:text-[30px] font-bold text-black">
                        <HighlightKeyword text={charItem.sentence} keyword={charItem.char} />
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 sm:gap-4 mt-4 mb-4 sm:mb-6">
        <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
          <Button
            onClick={handleUnknown}
            className="w-full h-14 sm:h-16 rounded-2xl text-white text-[22px] sm:text-[22px] font-bold border-none transition-all"
            style={{
              backgroundColor: '#F97316',
              boxShadow: '0 4px 0px #EA580C',
            }}
          >
            <span className="text-[28px] sm:text-[28px] mr-2">😣</span>
            不认识
          </Button>
        </motion.div>

        <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
          <Button
            onClick={handleKnown}
            className="w-full h-14 sm:h-16 rounded-2xl text-white text-[22px] sm:text-[22px] font-bold border-none transition-all"
            style={{
              backgroundColor: THEME,
              boxShadow: `0 4px 0px #16A34A`,
            }}
          >
            <span className="text-[28px] sm:text-[28px] mr-2">😊</span>
            认识
          </Button>
        </motion.div>
      </div>

      {isLast && (
        <div className="text-center mb-4">
          <p className="text-[16px] text-gray-400">🎉 已经是最后一个字了！</p>
        </div>
      )}

      {/* 不认识弹窗 */}
      <Dialog open={showUnknownModal} onOpenChange={setShowUnknownModal}>
        <DialogContent className="w-[calc(100%-2.5rem)] max-w-[360px] sm:max-w-sm rounded-2xl p-5 gap-4">
          <DialogHeader className="items-center pb-0">
            <DialogTitle className="text-center text-[20px] text-gray-800">
              <span className="text-2xl mr-1">🌈</span>
              没关系，我们再来一次！
            </DialogTitle>
            <DialogDescription className="text-center text-[14px] text-gray-400 mt-1">
              跟着读几遍，就能记住啦
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            {/* 田字格 + 大字 */}
            <div className="flex flex-col items-center">
              <div className="relative mb-2">
                <TianzigeGrid size={140} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    className="text-[100px] leading-none text-gray-800 select-none"
                    style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}
                  >
                    {charItem.char}
                  </span>
                </div>
              </div>
              {/* Pinyin with voice button (item #10) */}
              <div className="flex items-center gap-2">
                <span className="text-[24px] font-medium text-gray-600 tracking-wider">
                  {charItem.pinyin}
                </span>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    if (!charItem) return;
                    try {
                      if (typeof window !== 'undefined' && window.speechSynthesis) {
                        setModalSpeaking(true);
                        const utterance = new SpeechSynthesisUtterance(charItem.char);
                        utterance.lang = 'zh-CN';
                        utterance.rate = 0.8;
                        utterance.onend = () => setModalSpeaking(false);
                        utterance.onerror = () => setModalSpeaking(false);
                        window.speechSynthesis.speak(utterance);
                      }
                    } catch (_e) {
                      setModalSpeaking(false);
                    }
                  }}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, #F97316, #FB923C)',
                  }}
                >
                  <Volume2 className={`w-4 h-4 text-white ${modalSpeaking ? 'animate-pulse' : ''}`} />
                </motion.button>
              </div>
            </div>

            {/* 组词 (item #11) */}
            <div className="bg-gray-50 rounded-xl p-3 sm:p-4 border border-gray-100">
              <p className="text-[13px] text-gray-400 mb-0.5">📌 组词</p>
              <p className="text-[20px] font-bold text-gray-800">{(charItem.words || []).join('　')}</p>
            </div>

            {/* 造句 (item #11) */}
            <div className="bg-gray-50 rounded-xl p-3 sm:p-4 border border-gray-100">
              <p className="text-[13px] text-gray-400 mb-0.5">💬 造句</p>
              <p className="text-[17px] text-gray-700 font-bold">
                <HighlightKeyword text={charItem.sentence || ''} keyword={charItem.char} />
              </p>
            </div>
          </div>

          {/* Item #9: Removed 返回列表 button, simplified DialogFooter */}
          <DialogFooter className="pt-0">
            <Button
              onClick={handleCloseModal}
              className="w-full h-14 sm:h-16 rounded-2xl text-white text-[20px] font-bold border-none"
              style={{ backgroundColor: THEME, boxShadow: '0 4px 0px #16A34A' }}
            >
              <span className="text-[24px] sm:text-[24px] mr-1.5">😊</span>
              记住了，下一个
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

// ==========================================
// 待复习页面 - 日历 + 字卡列表 + 复习详情
// ==========================================
function ReviewPage() {
  const { goBack, reviewEntries, completeReviewStage } = useLearnStore();
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateStr());
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const todayStr = getLocalDateStr();

  // 每日复习数量统计
  const reviewCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(reviewEntries).forEach(entry => {
      if (entry.completedStages.every(Boolean)) return;
      const dates = getReviewDates(entry.startDate);
      dates.forEach((date, i) => {
        if (!entry.completedStages[i]) {
          counts[date] = (counts[date] || 0) + 1;
        }
      });
    });
    return counts;
  }, [reviewEntries]);

  // 选中日期的待复习字
  const selectedChars = useMemo(() => {
    return Object.values(reviewEntries)
      .filter(entry => {
        if (entry.completedStages.every(Boolean)) return false;
        const dates = getReviewDates(entry.startDate);
        const stageIndex = dates.indexOf(selectedDate);
        return stageIndex !== -1 && !entry.completedStages[stageIndex];
      })
      .map(entry => {
        const collection = COLLECTIONS.find(c => c.id === entry.collectionId);
        const char = collection?.characters.find(c => c.id === entry.charId);
        if (!collection || !char) return null;
        return { entry, collection, char };
      })
      .filter(Boolean) as { entry: ReviewEntry; collection: typeof COLLECTIONS[0]; char: typeof COLLECTIONS[0]['characters'][0] }[];
  }, [reviewEntries, selectedDate]);

  // 日历数据
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const cells: { day: number; dateStr: string; count: number }[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = getLocalDateStr(new Date(year, month, d));
    cells.push({ day: d, dateStr, count: reviewCountsByDate[dateStr] || 0 });
  }

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  // 选中的字卡数据
  const selectedCharData = selectedCharId
    ? selectedChars.find(c => c.char.id === selectedCharId)
    : null;

  // 复习完成
  const handleReviewComplete = useCallback(() => {
    if (!selectedCharId) return;
    completeReviewStage(selectedCharId);
    setSelectedCharId(null);
  }, [selectedCharId, completeReviewStage]);

  // 朗读
  const handleSpeak = useCallback((char: string) => {
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        setIsSpeaking(true);
        const utterance = new SpeechSynthesisUtterance(char);
        utterance.lang = 'zh-CN';
        utterance.rate = 0.8;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      }
    } catch (_e) {
      setIsSpeaking(false);
    }
  }, []);

  // 总待复习数
  const totalPending = Object.values(reviewEntries).filter(e => !e.completedStages.every(Boolean)).length;

  // 已完成阶段数
  const completedStages = selectedCharData
    ? selectedCharData.entry.completedStages.filter(Boolean).length
    : 0;

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  // 格式化选中日期显示
  const selectedDateParts = selectedDate.split('-');
  const selectedDateDisplay = `${parseInt(selectedDateParts[1])}月${parseInt(selectedDateParts[2])}日`;

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen px-4 sm:px-6 py-4 pb-8"
    >
      {/* Top Bar */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-xl bg-white flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-[24px] font-bold text-gray-900">📅 间隔复习</h1>
          <p className="text-[16px] text-gray-500">{totalPending} 字待复习</p>
        </div>
      </div>

      {/* 复习规则说明 */}
      <div className="mb-4 rounded-2xl p-3 bg-amber-50 border border-amber-100">
        <div className="flex items-center gap-2 mb-1.5">
          <Clock className="w-4 h-4 text-amber-500" />
          <span className="text-[14px] font-medium text-amber-700">复习规律</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {REVIEW_LABELS.map((label, i) => (
            <span key={i} className="text-[12px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-600">
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* 日历 */}
      <Card className="border-none rounded-2xl overflow-hidden mb-4 p-0 py-0 gap-0">
        <div className="p-4">
          {/* 月份导航 */}
          <div className="flex items-center justify-between mb-4">
            <button onClick={prevMonth} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <span className="text-[18px] font-bold text-gray-900">{year}年{month + 1}月</span>
            <button onClick={nextMonth} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors">
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          {/* 星期头 */}
          <div className="grid grid-cols-7 mb-2">
            {weekDays.map(day => (
              <div key={day} className="text-center text-[13px] font-medium text-gray-400 py-1">
                {day}
              </div>
            ))}
          </div>

          {/* 日期格子 */}
          <div className="grid grid-cols-7 gap-y-1">
            {/* 空白占位 */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-10" />
            ))}
            {/* 日期 */}
            {cells.map(cell => {
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;
              const isPast = cell.dateStr < todayStr;
              const hasReview = cell.count > 0;

              return (
                <button
                  key={cell.dateStr}
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`
                    h-10 w-full rounded-lg flex flex-col items-center justify-center text-[14px] relative transition-all
                    ${isSelected
                      ? 'text-white font-bold'
                      : isToday
                        ? 'font-bold text-amber-600'
                        : isPast
                          ? 'text-gray-300'
                          : 'text-gray-700 hover:bg-gray-50'
                    }
                  `}
                  style={isSelected ? { backgroundColor: THEME } : isToday ? { backgroundColor: '#FEF3C7' } : undefined}
                >
                  <span>{cell.day}</span>
                  {hasReview && !isSelected && (
                    <div className="absolute bottom-0.5 flex gap-0.5">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: isPast ? '#D1D5DB' : '#EF4444' }} />
                    </div>
                  )}
                  {hasReview && isSelected && (
                    <div className="absolute bottom-0.5 flex gap-0.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* 选中日期的复习字列表 */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[18px] font-bold text-gray-900">
          {selectedDateDisplay}
          {selectedDate === todayStr && <span className="text-[14px] font-normal text-gray-400 ml-1">· 今天</span>}
        </h2>
        <span className="text-[14px] text-gray-400">
          {selectedChars.length} 字待复习
        </span>
      </div>

      {selectedChars.length > 0 ? (
        <Card className="border-none rounded-2xl overflow-hidden p-0 py-0 gap-0">
          <div className="p-3 sm:p-4">
            <div className="grid grid-cols-5 gap-3">
              {selectedChars.map((item, i) => (
                <motion.div
                  key={item.char.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedCharId(item.char.id)}
                  className="cursor-pointer"
                >
                  <div className="flex flex-col items-center gap-1">
                    <CardTianzige status="unknown">
                      <span
                        className="text-[14vw] sm:text-[8vw] leading-none text-gray-800 font-medium select-none"
                        style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}
                      >
                        {item.char.char}
                      </span>
                    </CardTianzige>
                    <span className="text-[12px] text-gray-400">{item.char.pinyin}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </Card>
      ) : (
        <Card className="border-none rounded-2xl p-0 py-0 gap-0">
          <div className="p-8 text-center">
            {selectedDate === todayStr ? (
              <>
                <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-2" />
                <p className="text-[17px] text-gray-400">今天没有需要复习的字 🎉</p>
              </>
            ) : (
              <>
                <CalendarDays className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-[17px] text-gray-400">该日没有待复习的字</p>
              </>
            )}
          </div>
        </Card>
      )}

      {/* 复习详情弹窗 */}
      <Dialog open={!!selectedCharId} onOpenChange={(open) => !open && setSelectedCharId(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          {selectedCharData && (
            <>
              <DialogHeader>
                <DialogTitle className="text-center text-[22px]">
                  <span className="text-2xl mr-2">📝</span>
                  复习
                </DialogTitle>
                <DialogDescription className="text-center text-[16px]">
                  完成本次复习，进入下一阶段
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {/* 复习进度 */}
                <div className="flex items-center gap-2 px-1">
                  {REVIEW_LABELS.map((label, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold"
                        style={{
                          backgroundColor: selectedCharData.entry.completedStages[i] ? THEME : '#E5E7EB',
                          color: selectedCharData.entry.completedStages[i] ? 'white' : '#9CA3AF',
                        }}
                      >
                        {selectedCharData.entry.completedStages[i] ? '✓' : i + 1}
                      </div>
                      <span className="text-[10px] text-gray-400">{label}</span>
                    </div>
                  ))}
                </div>

                {/* 田字格 + 大字 */}
                <div className="flex flex-col items-center">
                  <div className="relative mb-3">
                    <TianzigeGrid size={150} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        className="text-[120px] leading-none text-gray-800 select-none"
                        style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}
                      >
                        {selectedCharData.char.char}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleSpeak(selectedCharData.char.char)}
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{
                        background: 'linear-gradient(135deg, #F97316, #FB923C)',
                      }}
                    >
                      <Volume2 className={`w-4 h-4 text-white ${isSpeaking ? 'animate-pulse' : ''}`} />
                    </motion.button>
                    <span className="text-[26px] font-medium text-gray-700 tracking-wider">
                      {selectedCharData.char.pinyin}
                    </span>
                  </div>
                </div>

                {/* 组词 */}
                <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                  <p className="text-[14px] text-gray-400 mb-1">📌 组词</p>
                  <p className="text-[22px] font-bold text-black">{selectedCharData.char.words.join('、')}</p>
                </div>

                {/* 造句 */}
                <div className="rounded-xl p-3 border" style={{ backgroundColor: THEME_LIGHT, borderColor: `${THEME}30` }}>
                  <p className="text-[14px] mb-1" style={{ color: THEME }}>💬 造句</p>
                  <p className="text-[18px] text-gray-700 leading-relaxed font-medium">
                    <HighlightKeyword text={selectedCharData.char.sentence} keyword={selectedCharData.char.words[0]} />
                  </p>
                </div>

                {/* 阶段进度 */}
                <div className="rounded-xl p-3 text-center border border-gray-100 bg-gray-50">
                  <p className="text-[14px] text-gray-500">
                    复习进度 <span className="font-bold" style={{ color: THEME }}>{completedStages}/6</span>
                    {completedStages === 6 && ' 🎉 已全部完成！'}
                  </p>
                </div>
              </div>

              <DialogFooter className="flex-col gap-2 sm:flex-col">
                <Button
                  onClick={handleReviewComplete}
                  className="w-full h-12 rounded-xl text-white text-[18px] font-bold border-none"
                  style={{ backgroundColor: THEME, boxShadow: '4px 4px 0px #16A34A' }}
                >
                  {completedStages >= 5 ? '🎉 复习完成' : '✅ 复习完成，下一阶段'}
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
                <Button
                  onClick={() => setSelectedCharId(null)}
                  variant="ghost"
                  className="w-full h-10 rounded-xl text-[16px] text-gray-500 hover:text-gray-700"
                >
                  关闭
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

// ==========================================
// 已识字量详情页 - 综合报告（进度 + 能力画像 + 复习 + 分享）
// ==========================================
function KnownStatsPage() {
  const { goBack, charStates, reviewEntries } = useLearnStore();

  const totalKnown = useMemo(() => computeTotalKnown(charStates), [charStates]);

  const currentLevel = useMemo(() => getLiteracyLevel(totalKnown), [totalKnown]);

  // 入学准备进度 - 以300字为目标的进度
  const enrollmentGoal = 300;
  const enrollmentProgress = useMemo(() => {
    return Math.min(100, Math.round((totalKnown / enrollmentGoal) * 100));
  }, [totalKnown]);
  const enrollmentRemaining = Math.max(0, enrollmentGoal - totalKnown);
  const enrollmentDays = Math.ceil(enrollmentRemaining / 5);

  // 汉字能力画像
  const abilityProfile = useMemo(() => {
    // 牢固掌握 = 所有标记为 known 的字
    const firmlyMastered = totalKnown;

    // 巩固提升 = 标记为 unknown 且有复习条目的字
    const unknownInReview = new Set<string>();
    for (const [charId, state] of Object.entries(charStates)) {
      if (state === 'unknown' && reviewEntries[charId]) {
        unknownInReview.add(charId);
      }
    }
    const consolidating = unknownInReview.size;

    // 待学习 = 所有合集总字数 - 已知 - 复习中
    const totalAllChars = COLLECTIONS.reduce((sum, c) => sum + c.characters.length, 0);
    const toLearn = totalAllChars - firmlyMastered - consolidating;

    return { firmlyMastered, consolidating, toLearn, totalAllChars };
  }, [charStates, reviewEntries, totalKnown]);

  // 智能复习计划 - 今日待复习数量
  const todayReviewCount = useMemo(() => {
    const todayStr = getLocalDateStr();
    let count = 0;
    for (const entry of Object.values(reviewEntries)) {
      const dates = getReviewDates(entry.startDate);
      for (let i = 0; i < dates.length; i++) {
        if (dates[i] === todayStr && !entry.completedStages[i]) {
          count++;
          break;
        }
      }
    }
    return count;
  }, [reviewEntries]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen px-4 sm:px-6 py-4 pb-8"
    >
      {/* 顶部导航 */}
      <div className="flex items-center gap-3 mb-5">
        <button onClick={goBack} className="w-10 h-10 rounded-xl bg-white flex items-center justify-center hover:bg-gray-50 transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-[22px] font-bold text-gray-900">📊 识字量报告</h1>
        </div>
      </div>

      {/* === a. 主进度卡片 === */}
      <Card className="border-none rounded-2xl overflow-hidden mb-4 p-0 py-0 gap-0">
        <div className="px-6 pt-6 pb-5 text-center" style={{ background: 'linear-gradient(135deg, #21C978, #34D399, #6EE7B7)' }}>
          <p className="text-[15px] text-white/80 mb-1">已识字量</p>
          <div className="flex items-baseline justify-center gap-1 mb-3">
            <span className="text-[72px] font-black text-white leading-none">{totalKnown}</span>
            <span className="text-[26px] font-medium text-white/80">字</span>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-sm">
            <span className="text-[20px]">{currentLevel.icon}</span>
            <span className="text-[16px] font-bold text-white">{currentLevel.label}</span>
            <span className="text-[13px] text-white/70">· {currentLevel.age}</span>
          </div>
        </div>
        <div className="px-6 py-4 bg-white text-center">
          <p className="text-[14px] text-gray-400 italic leading-relaxed">
            &ldquo;每一个汉字都是一扇窗户，推开它就能看到一个新世界&rdquo;
          </p>
        </div>
      </Card>

      {/* === b. 入学准备进度 === */}
      <Card className="border-none rounded-2xl overflow-hidden mb-4 p-0 py-0 gap-0">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <GraduationCap className="w-5 h-5" style={{ color: THEME }} />
            <span className="text-[16px] font-bold text-gray-900">入学准备进度</span>
          </div>

          {/* 进度条 + 里程碑 */}
          <div className="relative mb-3">
            <div className="h-3.5 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, ${THEME}, #34D399)` }}
                initial={{ width: 0 }}
                animate={{ width: `${enrollmentProgress}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </div>
            {/* 里程碑标记 */}
            {[
              { pct: 33, label: '100字' },
              { pct: 67, label: '200字' },
              { pct: 100, label: '300字' },
            ].map(m => (
              <div
                key={m.label}
                className="absolute top-0 h-3.5 flex flex-col items-center"
                style={{ left: `${m.pct}%`, transform: 'translateX(-50%)' }}
              >
                <div className="w-0.5 h-full bg-gray-300/70" />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-gray-400 mb-3 px-0.5">
            <span>0字</span>
            <span>100字</span>
            <span>200字</span>
            <span>300字</span>
          </div>

          <div className="text-center mb-2">
            <span className="text-[28px] font-black" style={{ color: THEME }}>{enrollmentProgress}%</span>
          </div>

          {enrollmentRemaining > 0 ? (
            <div className="rounded-xl p-3 text-center" style={{ backgroundColor: THEME_LIGHT }}>
              <p className="text-[14px] text-gray-600">
                距离入学推荐 <span className="font-bold" style={{ color: THEME }}>300字</span> 还差 <span className="font-bold" style={{ color: THEME }}>{enrollmentRemaining}</span> 字
              </p>
              <p className="text-[13px] text-gray-400 mt-1">
                每天5字，约 <span className="font-medium text-gray-600">{enrollmentDays}</span> 天达成 🎯
              </p>
            </div>
          ) : (
            <div className="rounded-xl p-3 text-center" style={{ backgroundColor: THEME_LIGHT }}>
              <p className="text-[15px] font-bold" style={{ color: THEME }}>
                🎉 恭喜！已达到入学推荐识字量！
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* === c. 汉字能力画像 === */}
      <Card className="border-none rounded-2xl overflow-hidden mb-4 p-0 py-0 gap-0">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-5 h-5 text-gray-500" />
            <span className="text-[16px] font-bold text-gray-900">汉字能力画像</span>
          </div>

          <div className="space-y-2.5">
            {/* 牢固掌握 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-xl p-3 border border-green-100"
              style={{ backgroundColor: '#F0FDF4' }}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-[18px]">☀️</span>
                  <span className="text-[15px] font-bold text-green-700">牢固掌握</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[18px] font-black text-green-600">{abilityProfile.firmlyMastered}</span>
                  <span className="text-[12px] text-green-500">
                    ({abilityProfile.totalAllChars > 0 ? Math.round((abilityProfile.firmlyMastered / abilityProfile.totalAllChars) * 100) : 0}%)
                  </span>
                </div>
              </div>
              <p className="text-[12px] text-green-500/80">已经完全记住的汉字，可以轻松认读</p>
            </motion.div>

            {/* 巩固提升 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-xl p-3 border border-amber-100"
              style={{ backgroundColor: '#FFFBEB' }}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-[18px]">📖</span>
                  <span className="text-[15px] font-bold text-amber-700">巩固提升</span>
                </div>
                <span className="text-[18px] font-black text-amber-600">{abilityProfile.consolidating}</span>
              </div>
              <p className="text-[12px] text-amber-500/80">已加入复习计划，按科学间隔巩固记忆</p>
            </motion.div>

            {/* 待学习 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-xl p-3 border border-gray-100"
              style={{ backgroundColor: '#F9FAFB' }}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-[18px]">✏️</span>
                  <span className="text-[15px] font-bold text-gray-600">待学习</span>
                </div>
                <span className="text-[18px] font-black text-gray-400">{abilityProfile.toLearn}</span>
              </div>
              <p className="text-[12px] text-gray-400">还没接触过的新汉字，等你来探索</p>
            </motion.div>
          </div>
        </div>
      </Card>

      {/* === d. 智能复习计划 === */}
      <Card className="border-none rounded-2xl overflow-hidden mb-4 p-0 py-0 gap-0">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays className="w-5 h-5 text-gray-500" />
            <span className="text-[16px] font-bold text-gray-900">智能复习计划</span>
          </div>

          {todayReviewCount === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl p-4 text-center"
              style={{ backgroundColor: THEME_LIGHT }}
            >
              <p className="text-[32px] mb-2">🎊</p>
              <p className="text-[16px] font-bold text-gray-700 mb-1">今日复习已完成</p>
              <p className="text-[13px] text-gray-400">太棒了！今天的复习任务全部完成，明天继续加油！</p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl p-4"
              style={{ backgroundColor: '#FFF7ED' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[15px] font-bold text-gray-700 mb-1">
                    📋 今日有 <span className="text-[20px]" style={{ color: '#F97316' }}>{todayReviewCount}</span> 个字待复习
                  </p>
                  <p className="text-[13px] text-gray-400">按科学间隔安排，趁热打铁效率更高哦</p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={() => useLearnStore.getState().openReview()}
                  className="px-4 py-2 rounded-xl text-white text-[14px] font-bold border-none flex-shrink-0 ml-3"
                  style={{ backgroundColor: '#F97316', boxShadow: '2px 2px 0px #EA580C' }}
                >
                  去复习
                </motion.button>
              </div>
            </motion.div>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

// ==========================================
// 今日已学详情页 - 时间轴 + 日期倒序 + 每日识字列表
// ==========================================
function TodayLearnedPage() {
  const { goBack, dailyHistory } = useLearnStore();

  const sortedDates = useMemo(() => {
    return Object.keys(dailyHistory).sort((a, b) => b.localeCompare(a));
  }, [dailyHistory]);

  // 累计学习总量：从 dailyHistory 汇总
  const totalLearned = useMemo(() => computeTotalLearned(dailyHistory), [dailyHistory]);

  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    return `${parseInt(parts[1])}月${parseInt(parts[2])}日`;
  };

  const getWeekDay = (dateStr: string) => {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return days[new Date(dateStr + 'T00:00:00').getDay()];
  };

  const todayStr = getLocalDateStr();
  const yesterdayStr = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return getLocalDateStr(d); })();
  const getRelativeDay = (dateStr: string) => {
    if (dateStr === todayStr) return '今天';
    if (dateStr === yesterdayStr) return '昨天';
    return '';
  };

  // 今日数据
  const todayRecord = dailyHistory[todayStr];
  const todayCount = todayRecord ? todayRecord.known.length + todayRecord.unknown.length : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -60 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen px-4 sm:px-6 py-4 pb-8"
    >
      <div className="flex items-center gap-3 mb-4">
        <button onClick={goBack} className="w-10 h-10 rounded-xl bg-white flex items-center justify-center hover:bg-gray-50 transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-[24px] font-bold text-gray-900">📝 学习记录</h1>
          <p className="text-[16px] text-gray-500">累计学习 {totalLearned} 字</p>
        </div>
      </div>

      {sortedDates.length === 0 ? (
        <Card className="border-none rounded-2xl p-0 py-0 gap-0">
          <div className="p-12 text-center">
            <BookCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-[18px] text-gray-400">还没有学习记录</p>
            <p className="text-[14px] text-gray-300 mt-1">快去识字合集开始学习吧！</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Card className="border-none overflow-hidden p-0 py-0 gap-0 bg-white" style={{ boxShadow: '0 3px 0px #21C978' }}>
              <div className="p-3 text-center">
                <Zap className="w-5 h-5 mx-auto mb-1" style={{ color: THEME }} />
                <p className="text-[24px] font-black" style={{ color: THEME }}>{todayCount}</p>
                <p className="text-[12px] text-gray-500">今日学习</p>
              </div>
            </Card>
            <Card className="border-none overflow-hidden p-0 py-0 gap-0 bg-white" style={{ boxShadow: '0 3px 0px #F59E0B' }}>
              <div className="p-3 text-center">
                <CalendarDays className="w-5 h-5 mx-auto mb-1 text-amber-500" />
                <p className="text-[24px] font-black text-amber-600">{sortedDates.length}</p>
                <p className="text-[12px] text-gray-500">学习天数</p>
              </div>
            </Card>
            <Card className="border-none overflow-hidden p-0 py-0 gap-0 bg-white" style={{ boxShadow: '0 3px 0px #8B5CF6' }}>
              <div className="p-3 text-center">
                <Trophy className="w-5 h-5 mx-auto mb-1 text-purple-500" />
                <p className="text-[24px] font-black text-purple-600">{totalLearned}</p>
                <p className="text-[12px] text-gray-500">累计学习</p>
              </div>
            </Card>
          </div>

          <div className="relative">
            <div className="absolute left-[18px] top-0 bottom-0 w-0.5 bg-gray-200" />
            {sortedDates.map((dateStr, dateIndex) => {
              const record = dailyHistory[dateStr];
              if (!record) return null;
              const knownChars = record.known.map(id => findCharById(id)).filter(Boolean);
              const unknownChars = record.unknown.map(id => findCharById(id)).filter(Boolean);
              return (
                <motion.div key={dateStr} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: dateIndex * 0.08 }} className="relative pl-10 pb-6">
                  <div className="absolute left-[11px] top-1 w-4 h-4 rounded-full border-2 border-white z-10"
                    style={{ backgroundColor: dateStr === todayStr ? THEME : '#CBD5E1' }} />
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[16px] font-bold text-gray-800">{formatDate(dateStr)}</span>
                    <span className="text-[13px] text-gray-400">{getWeekDay(dateStr)}</span>
                    {getRelativeDay(dateStr) && (
                      <Badge className="text-[11px] px-1.5 py-0 border-none font-medium"
                        style={{ backgroundColor: dateStr === todayStr ? THEME_LIGHT : '#FEF3C7', color: dateStr === todayStr ? THEME : '#D97706' }}>
                        {getRelativeDay(dateStr)}
                      </Badge>
                    )}
                  </div>
                  <Card className="border-none rounded-2xl overflow-hidden p-0 py-0 gap-0">
                    <div className="p-3 sm:p-4 space-y-3">
                      {knownChars.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <div className="w-2 h-2 rounded-full bg-green-500" />
                            <span className="text-[14px] font-medium text-green-700">认识了 {knownChars.length} 个字</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {knownChars.map(item => item ? (
                              <div key={item.char.id} className="flex flex-col items-center px-2 py-1.5 rounded-lg bg-green-50 border border-green-100 min-w-[44px]">
                                <span className="text-[22px] leading-none text-gray-800" style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}>{item.char.char}</span>
                                <span className="text-[10px] text-gray-400 mt-0.5">{item.char.pinyin}</span>
                              </div>
                            ) : null)}
                          </div>
                        </div>
                      )}
                      {unknownChars.length > 0 && (
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <div className="w-2 h-2 rounded-full bg-red-400" />
                            <span className="text-[14px] font-medium text-red-500">不认识 {unknownChars.length} 个字</span>
                            <span className="text-[12px] text-gray-400">（已加入复习）</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {unknownChars.map(item => item ? (
                              <div key={item.char.id} className="flex flex-col items-center px-2 py-1.5 rounded-lg bg-red-50 border border-red-100 min-w-[44px]">
                                <span className="text-[22px] leading-none text-red-600" style={{ fontFamily: '"KaiTi", "STKaiti", "楷体", serif' }}>{item.char.char}</span>
                                <span className="text-[10px] text-gray-400 mt-0.5">{item.char.pinyin}</span>
                              </div>
                            ) : null)}
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
