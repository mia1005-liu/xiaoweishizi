// 识字量测评字库 - 按难度等级分组
// 从PDF 1300字中精选测评用字，覆盖不同难度

export interface CharacterItem {
  char: string;
  pinyin: string;
  hint: string;
  category: string; // 基础字词 | 动物植物 | 动作动词 | 数理概念
}

export type DifficultyLevel = 'L1' | 'L2' | 'L3' | 'L4';

export interface LevelConfig {
  level: DifficultyLevel;
  label: string;
  weight: number; // 计算权重
  characters: CharacterItem[];
}

// L1 简单：日常高频字
const L1_CHARS: CharacterItem[] = [
  { char: '人', pinyin: 'rén', hint: '这个字孩子经常在绘本里看到', category: '基础字词' },
  { char: '口', pinyin: 'kǒu', hint: '我们每天都要用到的部位', category: '基础字词' },
  { char: '大', pinyin: 'dà', hint: '和"小"是好朋友', category: '基础字词' },
  { char: '小', pinyin: 'xiǎo', hint: '和"大"是反义词', category: '基础字词' },
  { char: '日', pinyin: 'rì', hint: '天上最亮最热的就是它', category: '基础字词' },
  { char: '月', pinyin: 'yuè', hint: '晚上天上有的时候圆有的时候弯', category: '基础字词' },
  { char: '天', pinyin: 'tiān', hint: '我们头顶上蓝蓝的', category: '基础字词' },
  { char: '火', pinyin: 'huǒ', hint: '红红的、热热的', category: '基础字词' },
  { char: '水', pinyin: 'shuǐ', hint: '喝了不渴，可以洗手', category: '基础字词' },
  { char: '山', pinyin: 'shān', hint: '高高的，上面有树', category: '基础字词' },
];

// L2 较易：常见名词
const L2_CHARS: CharacterItem[] = [
  { char: '爸', pinyin: 'bà', hint: '家里最有力气的人', category: '基础字词' },
  { char: '妈', pinyin: 'mā', hint: '最温柔的人', category: '基础字词' },
  { char: '花', pinyin: 'huā', hint: '春天开的，五颜六色的', category: '动物植物' },
  { char: '鸟', pinyin: 'niǎo', hint: '天上飞的，会唱歌', category: '动物植物' },
  { char: '鱼', pinyin: 'yú', hint: '水里游的，用鳃呼吸', category: '动物植物' },
  { char: '牛', pinyin: 'niú', hint: '农场里的大家伙，会哞哞叫', category: '动物植物' },
  { char: '羊', pinyin: 'yáng', hint: '毛茸茸的，爱吃草', category: '动物植物' },
  { char: '瓜', pinyin: 'guā', hint: '圆圆的，可以吃', category: '动物植物' },
  { char: '车', pinyin: 'chē', hint: '嘀嘀嘀，在路上跑', category: '数理概念' },
  { char: '门', pinyin: 'mén', hint: '进出房间要经过', category: '基础字词' },
];

// L3 中等：常用动词/形容词
const L3_CHARS: CharacterItem[] = [
  { char: '跑', pinyin: 'pǎo', hint: '比走路更快', category: '动作动词' },
  { char: '飞', pinyin: 'fēi', hint: '像小鸟一样在天上', category: '动作动词' },
  { char: '雨', pinyin: 'yǔ', hint: '从天上掉下来的水滴', category: '数理概念' },
  { char: '风', pinyin: 'fēng', hint: '看不见，但能感觉到', category: '数理概念' },
  { char: '虫', pinyin: 'chóng', hint: '小小的，在地上爬', category: '动物植物' },
  { char: '出', pinyin: 'chū', hint: '和"进"是反义词', category: '动作动词' },
  { char: '头', pinyin: 'tóu', hint: '在身体最上面', category: '基础字词' },
  { char: '手', pinyin: 'shǒu', hint: '有五个手指头', category: '基础字词' },
  { char: '土', pinyin: 'tǔ', hint: '种花种菜要用的', category: '数理概念' },
  { char: '木', pinyin: 'mù', hint: '可以做成桌子椅子', category: '动物植物' },
];

// L4 较难：幼小衔接必备
const L4_CHARS: CharacterItem[] = [
  { char: '白', pinyin: 'bái', hint: '云的颜色', category: '数理概念' },
  { char: '中', pinyin: 'zhōng', hint: '在中间的"中"', category: '数理概念' },
  { char: '伞', pinyin: 'sǎn', hint: '下雨天要带的', category: '基础字词' },
  { char: '女', pinyin: 'nǚ', hint: '和"男"是反义词', category: '基础字词' },
  { char: '气', pinyin: 'qì', hint: '呼吸要用的', category: '数理概念' },
];

export const ASSESSMENT_LEVELS: LevelConfig[] = [
  { level: 'L1', label: '基础入门', weight: 10, characters: L1_CHARS },
  { level: 'L2', label: '词汇拓展', weight: 20, characters: L2_CHARS },
  { level: 'L3', label: '理解运用', weight: 30, characters: L3_CHARS },
  { level: 'L4', label: '幼小衔接', weight: 50, characters: L4_CHARS },
];

// 鼓励文案话术库
export const ENCOURAGEMENTS = {
  consecutiveCorrect: [
    '宝贝真棒！认识这么多字~',
    '太厉害了！连续答对了！',
    '厉害厉害！认识这么多字~',
  ],
  progress30: [
    '加油！前面还有很多字等着你~',
    '已经开始了，继续加油！',
  ],
  progress50: [
    '已经测了快一半啦，继续加油！',
    '加油加油，快到一半了！',
  ],
  progress80: [
    '马上就好了，宝贝再坚持一下~',
    '就快完成了，冲刺吧！',
  ],
  hardCorrect: [
    '哇！这个字都认识，真厉害！',
    '太强了！这个字很多小朋友都不认识呢！',
  ],
  wrong: [
    '没关系，不认识很正常~',
    '没事没事，我们继续~',
  ],
  hardWrong: [
    '这个字有点难，很多小朋友都不认识',
    '别着急，后面还有更简单的字',
  ],
  earlyExit: [
    '测评结束啦！来看看结果吧~',
  ],
  complete: [
    '太棒了！全部完成了！来看看结果吧~',
    '测评完成！等待结果揭晓~',
  ],
};

// 结果等级配置
export const RESULT_LEVELS = [
  {
    id: 'excellent' as const,
    label: '优秀',
    range: [350, 999],
    color: '#22C55E',
    bgColor: '#F0FDF4',
    emoji: '🏆',
    text: '太棒了！超越90%同龄孩子',
  },
  {
    id: 'good' as const,
    label: '良好',
    range: [250, 349],
    color: '#84CC16',
    bgColor: '#F7FEE7',
    emoji: '⭐',
    text: '不错！继续保持哦',
  },
  {
    id: 'pass' as const,
    label: '达标',
    range: [200, 249],
    color: '#EAB308',
    bgColor: '#FEFCE8',
    emoji: '📋',
    text: '基本达标，还可以更好',
  },
  {
    id: 'warning' as const,
    label: '预警',
    range: [100, 199],
    color: '#F97316',
    bgColor: '#FFF7ED',
    emoji: '⚠️',
    text: '需要加油啦！小学跟不上哦',
  },
  {
    id: 'danger' as const,
    label: '危险',
    range: [0, 99],
    color: '#EF4444',
    bgColor: '#FEF2F2',
    emoji: '🚨',
    text: '危险！赶紧开始学习！',
  },
];

// 能力维度
export const ABILITY_DIMENSIONS = [
  { key: 'basic', label: '基础字词', sourceLevels: ['L1', 'L2'] as DifficultyLevel[] },
  { key: 'animals', label: '动物植物', sourceLevels: ['L2'] as DifficultyLevel[], filterCategory: '动物植物' },
  { key: 'actions', label: '动作动词', sourceLevels: ['L3'] as DifficultyLevel[], filterCategory: '动作动词' },
  { key: 'math', label: '数理概念', sourceLevels: ['L3', 'L4'] as DifficultyLevel[], filterCategory: '数理概念' },
];

// 标准配置
export const STANDARD = {
  schoolEntryTarget: 300, // 小学入学建议识字量
  warningThreshold: 200,  // 低于此影响语文学习
  dangerThreshold: 100,   // 低于此影响数学读题
};

// 焦虑文案
export const ANXIETY_COPY = [
  '孩子上大班了，还不知道认了多少字？\n小学班主任：低于这个数很危险',
  '大班毕业还只会认100字？\n上小学第一批被淘汰的就是你家娃',
  '别让孩子输在起跑线上！\n幼小衔接识字量不达标，后果很严重',
];

// 计算识字量估算
export function calculateVocabulary(results: Record<string, boolean>): number {
  let total = 0;
  for (const levelConfig of ASSESSMENT_LEVELS) {
    let correct = 0;
    for (const charItem of levelConfig.characters) {
      if (results[charItem.char] === true) {
        correct++;
      }
    }
    total += correct * levelConfig.weight;
  }
  return total;
}

// 获取结果等级
export function getResultLevel(vocabulary: number) {
  return RESULT_LEVELS.find(level => vocabulary >= level.range[0] && vocabulary <= level.range[1]) || RESULT_LEVELS[4];
}

// 获取同龄对比百分比（模拟数据，基于正态分布）
export function getPeerPercentile(vocabulary: number): number {
  // 模拟：均值200，标准差80
  const mean = 200;
  const std = 80;
  const z = (vocabulary - mean) / std;
  // 使用近似正态分布CDF
  const percentile = 50 * (1 + erf(z / Math.sqrt(2)));
  return Math.min(99, Math.max(1, Math.round(percentile)));
}

// 误差函数近似
function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
}

// 获取能力分析数据
export function getAbilityAnalysis(results: Record<string, boolean>) {
  return ABILITY_DIMENSIONS.map(dim => {
    const sourceLevel = ASSESSMENT_LEVELS.find(l => l.level === dim.sourceLevels[0]);
    const sourceLevel2 = dim.sourceLevels.length > 1
      ? ASSESSMENT_LEVELS.find(l => l.level === dim.sourceLevels[1])
      : null;

    let total = 0;
    let correct = 0;

    if (sourceLevel) {
      const chars = dim.filterCategory
        ? sourceLevel.characters.filter(c => c.category === dim.filterCategory)
        : sourceLevel.characters;
      total += chars.length;
      correct += chars.filter(c => results[c.char] === true).length;
    }
    if (sourceLevel2) {
      const chars = dim.filterCategory
        ? sourceLevel2.characters.filter(c => c.category === dim.filterCategory)
        : sourceLevel2.characters;
      total += chars.length;
      correct += chars.filter(c => results[c.char] === true).length;
    }

    const rate = total > 0 ? Math.round((correct / total) * 100) : 0;
    let grade: 'excellent' | 'good' | 'needImprove';
    if (rate >= 80) grade = 'excellent';
    else if (rate >= 60) grade = 'good';
    else grade = 'needImprove';

    return {
      ...dim,
      total,
      correct,
      rate,
      grade,
      gradeLabel: grade === 'excellent' ? '优秀' : grade === 'good' ? '良好' : '需加强',
    };
  });
}
