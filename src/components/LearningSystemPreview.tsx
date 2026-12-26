import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Flame,
  Heart,
  HelpCircle,
  Keyboard,
  Lock,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  codelandApi,
  setAuthToken,
  type DailyResponse,
  type LearningPathLevel,
  type LearningPathResponse,
  type LearningReviewCenterResponse,
  type UserWithRank,
} from '../api/codelandClient';
import type {
  CodeLanguage,
  CodeLineAnnotation,
  DifficultyTier,
  InteractiveExercise,
  MentalModelKey,
  NodeKind,
  UnitGuidebook,
} from '../shared/codelandTypes';
import {
  ENCOURAGING_CORRECT_LINES,
  ENCOURAGING_MISTAKE_LINES,
  EXERCISE_HINTS,
  INITIAL_MISTAKES,
  INITIAL_SRS_CONCEPTS,
  PREVIEW_LESSONS,
  PREVIEW_PATH_NODES,
  SRS_INTERVAL_LADDER_DAYS,
  SUPPORTIVE_LEAGUE_PEERS,
  UNIT_METADATA,
  type LeaguePeer,
  type MistakeItem,
  type PreviewNodeStatus,
  type SpacedRepetitionConcept,
} from '../data/previewCurriculum';
import { CodeBlock } from './CodeBlock';
import { Mascot, type MascotMood } from './Mascot';
import { CelebrationBurst } from './CelebrationBurst';
import { HeroWorldShowcase } from './HeroWorldShowcase';
import { LivePlaygroundStudio } from './LivePlaygroundStudio';
import { MentalModelExplainers } from './MentalModelExplainers';
import { RegionEmblem, getRegionTheme } from './RegionEmblem';
import { SimulatedConsoleTracer } from './SimulatedConsoleTracer';
import {
  playCelebrationFanfare,
  playGentleErrorSound,
  playSuccessChime,
  playTapSound,
} from '../utils/soundEffects';
import mistakeForgeImg from '../assets/images/feature_mistake_forge_1796115889364.jpg';
import dailyStreakImg from '../assets/images/feature_daily_streak_1796115890111.jpg';

type PreviewModuleTab = 'path' | 'lesson' | 'mistakes' | 'mastery';

interface LearningSystemPreviewProps {
  onSwitchToDocs: () => void;
}

interface UnifiedPathNode {
  id: string;
  regionId: string;
  regionTitleFa: string;
  unitNumber: number;
  unitTitleFa: string;
  titleFa: string;
  titleEn: string;
  conceptTag: string;
  difficulty: DifficultyTier;
  estimatedMinutes: number;
  xpReward: number;
  nodeType: NodeKind;
  prerequisiteIds: string[];
  whyLearnFa: string;
  unlocksNextFa: string;
  lessonId: string;
  serverStatus?: PreviewNodeStatus;
}

interface UnifiedLesson {
  id: string;
  regionId: string;
  regionTitleFa: string;
  titleFa: string;
  titleEn: string;
  difficulty: DifficultyTier;
  estimatedMinutes: number;
  xpReward: number;
  whyLearnFa?: string;
  objectiveFa: string;
  conceptBiteFa: string;
  codeLanguage: CodeLanguage;
  exampleCode: string;
  exampleCaptionFa: string;
  commonMistakeTitleFa: string;
  commonMistakeExplainFa: string;
  liveSandboxHtml?: string;
  mentalModelKey?: MentalModelKey;
  codeAnnotationsFa?: CodeLineAnnotation[];
  simulatedOutput?: string[];
  capstoneTitleFa?: string;
  capstoneBriefFa?: string;
  capstoneStarterCode?: string;
  capstoneChecklistFa?: string[];
  exercises: InteractiveExercise[];
  masteryCheckSummaryFa: string;
}

type OfflineQueueItem =
  | {
      id: string;
      kind: 'exercise_attempt';
      payload: Parameters<typeof codelandApi.submitExerciseAttempt>[0];
      queuedAt: string;
    }
  | {
      id: string;
      kind: 'complete_lesson';
      payload: Parameters<typeof codelandApi.completeLearningLesson>[0];
      queuedAt: string;
    };

const OFFLINE_QUEUE_STORAGE_KEY = 'codeland_offline_queue_v1';

const PERSIAN_WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

const DIFFICULTY_RANK: Record<DifficultyTier, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

function formatDifficultyLabelFa(difficulty: DifficultyTier): string {
  if (difficulty === 'easy') return 'سطح ۱ · آسان (شروع)';
  if (difficulty === 'medium') return 'سطح ۲ · متوسط (تمرین)';
  return 'سطح ۳ · چالشی (تسلط)';
}

function formatShortDifficultyFa(difficulty: DifficultyTier): string {
  if (difficulty === 'easy') return 'آسان';
  if (difficulty === 'medium') return 'متوسط';
  return 'چالشی';
}

function getDifficultyTextClass(difficulty: DifficultyTier): string {
  if (difficulty === 'easy') return 'text-emerald-700';
  if (difficulty === 'medium') return 'text-sky-700';
  return 'text-amber-700';
}

function sortExercisesEasyToHard(exercises: InteractiveExercise[]): InteractiveExercise[] {
  return [...exercises].sort(
    (a, b) => (DIFFICULTY_RANK[a.difficulty] ?? 2) - (DIFFICULTY_RANK[b.difficulty] ?? 2)
  );
}

function computeTehranDiffDays(dueDateStr: string, tehranToday: string): number {
  const [dy, dm, dd] = dueDateStr.split('-').map(Number);
  const [ty, tm, td] = tehranToday.split('-').map(Number);
  if (!dy || !dm || !dd || !ty || !tm || !td) return 0;
  const dueMs = Date.UTC(dy, dm - 1, dd);
  const todayMs = Date.UTC(ty, tm - 1, td);
  return Math.max(0, Math.round((dueMs - todayMs) / 86_400_000));
}

function fireMatomoEvent(params: {
  category: string;
  action: string;
  name?: string;
  value?: number;
  screenPath?: string;
  userId?: string;
}) {
  void fetch('/api/v1/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      userId: params.userId || 'preview_visitor',
    }),
  }).catch(() => {
    // Non-blocking analytics call
  });
}

function mapServerLevelToLesson(lvl: LearningPathLevel): UnifiedLesson {
  const rawExercises = Array.isArray(lvl.interactiveExercises) ? lvl.interactiveExercises : [];
  const exercises = sortExercisesEasyToHard(rawExercises);
  const firstQuestion = lvl.questions?.[0];

  const fallbackExercise: InteractiveExercise[] =
    exercises.length > 0
      ? exercises
      : firstQuestion
        ? [
            {
              kind: 'predict_output',
              id: `${lvl.id}_fallback_q1`,
              difficulty: lvl.difficulty || 'easy',
              conceptId: lvl.id,
              conceptTitleFa: lvl.titleFa,
              promptFa: firstQuestion.questionFa,
              hintFa: firstQuestion.hintFa || 'به کد نمونه درس دقت کنید.',
              codeLanguage: lvl.lesson.codeLanguage,
              code: lvl.lesson.codeSnippet,
              options: firstQuestion.optionsFa.map((opt, idx) => ({
                label: opt,
                misconceptionFa:
                  idx === firstQuestion.correctIndex ? undefined : firstQuestion.explanationFa,
              })),
              correctIndex: firstQuestion.correctIndex,
              successExplanationFa: firstQuestion.explanationFa,
              repairQuestionFa: firstQuestion.questionFa,
              repairOptionsFa: [
                firstQuestion.optionsFa[0],
                firstQuestion.optionsFa[1],
                firstQuestion.optionsFa[2],
              ],
              repairCorrectIndex:
                firstQuestion.correctIndex <= 2
                  ? (firstQuestion.correctIndex as 0 | 1 | 2)
                  : 0,
              simplerExampleCode: lvl.lesson.codeSnippet,
            },
          ]
        : [];

  return {
    id: lvl.id,
    regionId: lvl.regionId,
    regionTitleFa: lvl.regionTitleFa,
    titleFa: lvl.titleFa,
    titleEn: lvl.titleEn,
    difficulty: lvl.difficulty || 'easy',
    estimatedMinutes: lvl.estimatedMinutes,
    xpReward: lvl.xpReward,
    whyLearnFa: lvl.whyLearnFa,
    objectiveFa: lvl.lesson.summaryFa || lvl.whyLearnFa || lvl.titleFa,
    conceptBiteFa: lvl.lesson.bodyFa,
    codeLanguage: lvl.lesson.codeLanguage,
    exampleCode: lvl.lesson.codeSnippet,
    exampleCaptionFa: lvl.lesson.keyTakeawayFa,
    commonMistakeTitleFa: lvl.lesson.commonMistakeTitleFa || 'نکته کلیدی و خطای رایج',
    commonMistakeExplainFa:
      lvl.lesson.commonMistakeExplainFa ||
      lvl.lesson.keyTakeawayFa ||
      'دقت به ساختار و نحو دقیق از خطاهای رایج جلوگیری می‌کند.',
    liveSandboxHtml: lvl.lesson.liveSandboxHtml,
    mentalModelKey: lvl.lesson.mentalModelKey,
    codeAnnotationsFa: lvl.lesson.codeAnnotationsFa,
    simulatedOutput: lvl.lesson.simulatedOutput,
    capstoneTitleFa: lvl.lesson.capstoneTitleFa,
    capstoneBriefFa: lvl.lesson.capstoneBriefFa,
    capstoneStarterCode: lvl.lesson.capstoneStarterCode,
    capstoneChecklistFa: lvl.lesson.capstoneChecklistFa,
    exercises: fallbackExercise,
    masteryCheckSummaryFa:
      lvl.unlocksNextFa || lvl.lesson.keyTakeawayFa || 'این مفهوم در حافظه مهارتی شما ثبت شد.',
  };
}

export const LearningSystemPreview: React.FC<LearningSystemPreviewProps> = ({
  onSwitchToDocs,
}) => {
  const [activeTab, setActiveTab] = useState<PreviewModuleTab>('path');

  // Server curriculum & live learner sync state
  const [serverPath, setServerPath] = useState<LearningPathResponse | null>(null);
  const [serverLoading, setServerLoading] = useState<boolean>(true);
  const [serverError, setServerError] = useState<string>('');
  const [actionStatusMsg, setActionStatusMsg] = useState<string>('');

  const [connectedUser, setConnectedUser] = useState<UserWithRank | null>(null);
  const [learnerNameInput, setLearnerNameInput] = useState<string>('سارا کدنویس');
  const [isConnectingServer, setIsConnectingServer] = useState<boolean>(false);

  const [liveDaily, setLiveDaily] = useState<DailyResponse | null>(null);
  const [liveLeague, setLiveLeague] = useState<LeaguePeer[] | null>(null);

  // Module 1: Duolingo Winding Path & Guidebooks
  const [completedNodeIds, setCompletedNodeIds] = useState<string[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('html_1_tags');
  const [openGuidebookUnit, setOpenGuidebookUnit] = useState<number | null>(null);

  // Supportive Hearts & Combo State (Duolingo-inspired, never locks learners out)
  const [hearts, setHearts] = useState<number>(5);
  const [comboStreak, setComboStreak] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [lessonsFinishedCount, setLessonsFinishedCount] = useState<number>(0);
  const [mistakesRepairedCount, setMistakesRepairedCount] = useState<number>(0);

  // Module 2: Bite-sized Lesson Player state
  const [activeLessonId, setActiveLessonId] = useState<string>('html_1_tags');
  const [lessonStepIndex, setLessonStepIndex] = useState<number>(0);
  const [lessonResults, setLessonResults] = useState<Record<string, boolean>>({});
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [fillTypedMode, setFillTypedMode] = useState<boolean>(false);
  const [playgroundOpen, setPlaygroundOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [heroSparkSolved, setHeroSparkSolved] = useState<boolean>(false);
  const [mistakeArtFailed, setMistakeArtFailed] = useState<boolean>(false);
  const [streakArtFailed, setStreakArtFailed] = useState<boolean>(false);
  const [isSubmittingExercise, setIsSubmittingExercise] = useState<boolean>(false);
  const [isCompletingLesson, setIsCompletingLesson] = useState<boolean>(false);

  // Offline-first resilient sync queue state
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncingQueue, setIsSyncingQueue] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
    } catch {
      return [];
    }
  });

  // Exercise local interaction state
  const [selectedPredictIdx, setSelectedPredictIdx] = useState<number | null>(null);
  const [selectedBugLine, setSelectedBugLine] = useState<number | null>(null);
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [orderedLines, setOrderedLines] = useState<string[]>([]);
  const [exerciseSubmitted, setExerciseSubmitted] = useState<boolean>(false);
  const [exerciseCorrect, setExerciseCorrect] = useState<boolean | null>(null);
  const [exerciseFeedback, setExerciseFeedback] = useState<string>('');
  const [encouragementBanner, setEncouragementBanner] = useState<string>('');

  // Module 3: Mistakes & Spaced Repetition state
  const [mistakes, setMistakes] = useState<MistakeItem[]>(INITIAL_MISTAKES);
  const [repairSelections, setRepairSelections] = useState<Record<string, number>>({});
  const [srsConcepts, setSrsConcepts] = useState<SpacedRepetitionConcept[]>(INITIAL_SRS_CONCEPTS);
  const [activeReviewConceptId, setActiveReviewConceptId] = useState<string | null>(null);
  const [reviewAnswerIdx, setReviewAnswerIdx] = useState<number | null>(null);
  const [reviewChecked, setReviewChecked] = useState<boolean>(false);
  const [reviewExplanation, setReviewExplanation] = useState<string>('');

  // Module 4: Mastery, Quests, Daily Challenge, Streak & Share Card
  const [dailyXp, setDailyXp] = useState<number>(0);
  const [totalXp, setTotalXp] = useState<number>(0);
  const [dailyGoalXp, setDailyGoalXp] = useState<30 | 50 | 100>(50);
  const [streakDays, setStreakDays] = useState<number>(1);
  const [streakFreezes, setStreakFreezes] = useState<number>(1);
  const [missedDaySimulated, setMissedDaySimulated] = useState<boolean>(false);
  const [dailyChoiceIdx, setDailyChoiceIdx] = useState<number | null>(null);
  const [dailySubmitted, setDailySubmitted] = useState<boolean>(false);
  const [dailyFeedback, setDailyFeedback] = useState<string>('');
  const [shareHandle, setShareHandle] = useState<string>('@sara.codes');
  const [shareAccent, setShareAccent] = useState<'sky' | 'emerald' | 'amber'>('sky');
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  const hydrateUserFromServer = useCallback(
    (user: UserWithRank, reviewData?: LearningReviewCenterResponse | null) => {
      setConnectedUser(user);
      setCompletedNodeIds(user.completedLevelIds || []);
      setTotalXp(user.xp);
      setStreakDays(user.streakDays);

      const ls = user.learningState;
      if (ls) {
        setHearts(ls.hearts);
        setDailyXp(ls.dailyXpToday);
        setDailyGoalXp(ls.dailyXpGoal);
        setStreakFreezes(ls.streakFreezes);

        const lessonQuest = ls.dailyQuests.find((q) => q.id === 'quest_lesson');
        const repairQuest = ls.dailyQuests.find((q) => q.id === 'quest_repair');
        if (lessonQuest) setLessonsFinishedCount(lessonQuest.progress);
        if (repairQuest) setMistakesRepairedCount(repairQuest.progress);
      }

      if (reviewData) {
        setHearts(reviewData.hearts);
        const mappedMistakes: MistakeItem[] = reviewData.mistakes.map((m) => ({
          id: m.id,
          conceptId: m.conceptId,
          conceptTitleFa: m.conceptTitleFa,
          regionTitleFa: m.regionTitleFa,
          codeLanguage: m.codeLanguage,
          yourAnswerLabel: m.yourAnswerLabel,
          correctAnswerLabel: m.correctAnswerLabel,
          misconceptionFa: m.misconceptionFa,
          simplerExampleCode: m.simplerExampleCode,
          repairQuestionFa: m.repairQuestionFa,
          repairOptionsFa: m.repairOptionsFa,
          repairCorrectIndex: m.repairCorrectIndex,
          repaired: m.repaired,
          createdAtLabel: 'ثبت‌شده در سرور',
        }));
        setMistakes(mappedMistakes);

        const mappedSrs: SpacedRepetitionConcept[] = reviewData.srsConcepts.map((c) => ({
          id: c.id,
          titleFa: c.titleFa,
          regionTitleFa: c.regionTitleFa,
          masteryPercent: c.masteryPercent,
          intervalDays: c.intervalDays,
          stageIndex: c.stageIndex,
          dueInDays: c.isDue ? 0 : computeTehranDiffDays(c.dueDateTehran, reviewData.tehranDate),
          mistakesCount: c.mistakesCount,
          quickCheckPromptFa: c.quickCheckPromptFa,
          quickCheckCode: c.quickCheckCode,
          quickCheckLanguage: c.quickCheckLanguage,
          quickCheckOptionsFa: c.quickCheckOptionsFa,
          quickCheckCorrectIndex: c.quickCheckCorrectIndex,
          quickCheckExplanationFa: c.quickCheckExplanationFa,
        }));
        setSrsConcepts(mappedSrs);
      }
    },
    []
  );

  const loadServerData = useCallback(
    async (userId?: string) => {
      setServerLoading(true);
      setServerError('');
      try {
        const [pathData, reviewData, dailyData, leagueRes] = await Promise.all([
          codelandApi.getLearningPath(userId),
          codelandApi.getReviewCenter(),
          codelandApi.getDaily().catch(() => null),
          fetch('/api/v1/leaderboard?limit=5')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);

        setServerPath(pathData);

        if (dailyData) {
          setLiveDaily(dailyData);
          if (dailyData.challengeCompletedToday) {
            setDailySubmitted(true);
          }
        }
        if (leagueRes && Array.isArray((leagueRes as { leaderboard?: LeaguePeer[] }).leaderboard)) {
          const lb = (leagueRes as { leaderboard: LeaguePeer[] }).leaderboard;
          if (lb.length > 0) setLiveLeague(lb);
        }

        if (userId && pathData.user) {
          hydrateUserFromServer(pathData.user, reviewData);
        } else {
          // Read-only initial load: hydrate server SRS concepts catalog without creating any user in DB
          const mappedSrs: SpacedRepetitionConcept[] = reviewData.srsConcepts.map((c) => ({
            id: c.id,
            titleFa: c.titleFa,
            regionTitleFa: c.regionTitleFa,
            masteryPercent: c.masteryPercent,
            intervalDays: c.intervalDays,
            stageIndex: c.stageIndex,
            dueInDays: c.isDue ? 0 : computeTehranDiffDays(c.dueDateTehran, reviewData.tehranDate),
            mistakesCount: c.mistakesCount,
            quickCheckPromptFa: c.quickCheckPromptFa,
            quickCheckCode: c.quickCheckCode,
            quickCheckLanguage: c.quickCheckLanguage,
            quickCheckOptionsFa: c.quickCheckOptionsFa,
            quickCheckCorrectIndex: c.quickCheckCorrectIndex,
            quickCheckExplanationFa: c.quickCheckExplanationFa,
          }));
          setSrsConcepts(mappedSrs);
          setMistakes([]);
        }
      } catch (err) {
        setServerError(
          err instanceof Error
            ? `خطا در دریافت برنامه درسی از سرور: ${err.message}`
            : 'ارتباط با سرور برقرار نشد؛ نسخه پشتیبانی آفلاین نمایش داده می‌شود.'
        );
      } finally {
        setServerLoading(false);
      }
    },
    [hydrateUserFromServer]
  );

  // Read-only fetch of curriculum, SRS concepts catalog, daily challenge, and leaderboard
  useEffect(() => {
    void loadServerData();
  }, [loadServerData]);

  // Unified units, nodes & lessons derived directly from real server curriculum (with fallback if server is unreachable)
  const unitsCatalog: UnitGuidebook[] = useMemo(() => {
    if (serverPath?.units && serverPath.units.length > 0) {
      return serverPath.units;
    }
    const unitRegionMap: Record<number, string> = {
      1: 'html_island',
      2: 'css_plains',
      3: 'kotlin_valley',
      4: 'js_mountains',
      5: 'react_forest',
      6: 'git_harbor',
    };
    return UNIT_METADATA.map((u) => ({
      unitNumber: u.unitNumber,
      regionId: unitRegionMap[u.unitNumber] || 'html_island',
      titleFa: u.titleFa,
      subtitleFa: u.subtitleFa,
      bgClass: u.bgClass,
      borderClass: u.borderClass,
      guidebookSummaryFa: u.guidebookSummaryFa,
      guidebookBulletsFa: u.guidebookBulletsFa,
    }));
  }, [serverPath]);

  const lessonsMap: Record<string, UnifiedLesson> = useMemo(() => {
    if (serverPath?.levels && serverPath.levels.length > 0) {
      const map: Record<string, UnifiedLesson> = {};
      for (const lvl of serverPath.levels) {
        map[lvl.id] = mapServerLevelToLesson(lvl);
      }
      return map;
    }
    const fallback: Record<string, UnifiedLesson> = {};
    for (const [id, l] of Object.entries(PREVIEW_LESSONS)) {
      fallback[id] = {
        ...l,
        difficulty: 'easy',
        exercises: l.exercises.map((ex, idx) => ({
          ...ex,
          difficulty: idx === 0 ? 'easy' : idx === 1 ? 'medium' : 'hard',
          hintFa: EXERCISE_HINTS[ex.id] || 'به ساختار کد و مثال قبلی دقت کن.',
        })) as InteractiveExercise[],
      };
    }
    return fallback;
  }, [serverPath]);

  const allLessonsList = useMemo(() => Object.values(lessonsMap), [lessonsMap]);

  const pathNodes: UnifiedPathNode[] = useMemo(() => {
    if (serverPath?.levels && serverPath.levels.length > 0) {
      const unitByRegion = new Map(unitsCatalog.map((u) => [u.regionId, u]));
      return serverPath.levels.map((lvl) => {
        const unit = unitByRegion.get(lvl.regionId);
        return {
          id: lvl.id,
          regionId: lvl.regionId,
          regionTitleFa: lvl.regionTitleFa,
          unitNumber: lvl.unitNumber ?? unit?.unitNumber ?? 1,
          unitTitleFa: lvl.unitTitleFa ?? unit?.titleFa ?? lvl.regionTitleFa,
          titleFa: lvl.titleFa,
          titleEn: lvl.titleEn,
          conceptTag: `${formatShortDifficultyFa(lvl.difficulty)} · ${lvl.estimatedMinutes} دقیقه`,
          difficulty: lvl.difficulty,
          estimatedMinutes: lvl.estimatedMinutes,
          xpReward: lvl.xpReward,
          nodeType: lvl.nodeType ?? 'lesson',
          prerequisiteIds: lvl.prerequisiteLevelIds ?? [],
          whyLearnFa: lvl.whyLearnFa ?? lvl.lesson.summaryFa,
          unlocksNextFa: lvl.unlocksNextFa ?? lvl.lesson.keyTakeawayFa,
          lessonId: lvl.id,
          serverStatus: lvl.status,
        };
      });
    }
    return PREVIEW_PATH_NODES.map((n, idx) => ({
      ...n,
      regionTitleFa: n.unitTitleFa,
      difficulty: idx % 3 === 0 ? 'easy' : idx % 3 === 1 ? 'medium' : 'hard',
      lessonId: n.lessonId || 'lesson_html_headings',
    }));
  }, [serverPath, unitsCatalog]);

  // Keep selectedNodeId & activeLessonId aligned with server curriculum when it finishes loading
  useEffect(() => {
    if (pathNodes.length === 0) return;
    if (!pathNodes.some((n) => n.id === selectedNodeId)) {
      const firstActive =
        pathNodes.find((n) => n.serverStatus === 'active') || pathNodes[0];
      setSelectedNodeId(firstActive.id);
    }
    if (!lessonsMap[activeLessonId]) {
      const firstLesson = allLessonsList[0];
      if (firstLesson) {
        setActiveLessonId(firstLesson.id);
      }
    }
  }, [pathNodes, selectedNodeId, lessonsMap, activeLessonId, allLessonsList]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // Ignore storage quota errors
    }
  }, [offlineQueue]);

  const activeLesson: UnifiedLesson =
    lessonsMap[activeLessonId] || allLessonsList[0] || {
      ...PREVIEW_LESSONS.lesson_html_headings,
      difficulty: 'easy',
      exercises: [],
    };

  const totalLessonSteps = activeLesson.exercises.length + 2;
  const currentExercise: InteractiveExercise | null =
    lessonStepIndex >= 1 && lessonStepIndex <= activeLesson.exercises.length
      ? activeLesson.exercises[lessonStepIndex - 1]
      : null;

  const resetStepInteraction = (nextExercise: InteractiveExercise | null) => {
    setSelectedPredictIdx(null);
    setSelectedBugLine(null);
    setSelectedToken(null);
    setExerciseSubmitted(false);
    setExerciseCorrect(null);
    setExerciseFeedback('');
    setEncouragementBanner('');
    setHintTier(0);
    setFillTypedMode(false);
    if (nextExercise && nextExercise.kind === 'order_lines') {
      setOrderedLines([...nextExercise.initialScrambled]);
    } else {
      setOrderedLines([]);
    }
  };

  const startLesson = (lessonId: string) => {
    const target = lessonsMap[lessonId] || allLessonsList[0];
    if (!target) return;
    playTapSound(soundEnabled);
    setActiveLessonId(target.id);
    setLessonStepIndex(0);
    setLessonResults({});
    setComboStreak(0);
    resetStepInteraction(null);
    setActiveTab('lesson');
    fireMatomoEvent({
      category: 'Learning',
      action: 'lesson_started',
      name: target.id,
      userId: connectedUser?.userId,
      screenPath: `/lessons/${target.id}`,
    });
  };

  const goToLessonStep = (nextIdx: number) => {
    if (nextIdx === totalLessonSteps - 1) {
      playCelebrationFanfare(soundEnabled);
    } else {
      playTapSound(soundEnabled);
    }
    setLessonStepIndex(nextIdx);
    const nextEx =
      nextIdx >= 1 && nextIdx <= activeLesson.exercises.length
        ? activeLesson.exercises[nextIdx - 1]
        : null;
    resetStepInteraction(nextEx);
  };

  const getNodeStatus = (node: UnifiedPathNode): PreviewNodeStatus => {
    if (completedNodeIds.includes(node.id)) return 'completed';
    if (connectedUser && node.serverStatus) {
      return node.serverStatus;
    }
    const prereqsMet = node.prerequisiteIds.every((pid) => completedNodeIds.includes(pid));
    return prereqsMet ? 'active' : 'locked';
  };

  const selectedNode = useMemo(
    () => pathNodes.find((n) => n.id === selectedNodeId) || pathNodes[0],
    [pathNodes, selectedNodeId]
  );

  const dueSrsCount = useMemo(
    () => srsConcepts.filter((c) => c.dueInDays <= 0).length,
    [srsConcepts]
  );
  const unrepairedMistakesCount = useMemo(
    () => mistakes.filter((m) => !m.repaired).length,
    [mistakes]
  );
  const averageMastery = useMemo(() => {
    if (srsConcepts.length === 0) return 0;
    const sum = srsConcepts.reduce((acc, c) => acc + c.masteryPercent, 0);
    return Math.round(sum / srsConcepts.length);
  }, [srsConcepts]);

  const weakestSrsConcept = useMemo(() => {
    if (srsConcepts.length === 0) return null;
    return [...srsConcepts].sort((a, b) => {
      if (a.dueInDays <= 0 && b.dueInDays > 0) return -1;
      if (b.dueInDays <= 0 && a.dueInDays > 0) return 1;
      if (a.masteryPercent !== b.masteryPercent) return a.masteryPercent - b.masteryPercent;
      return b.mistakesCount - a.mistakesCount;
    })[0];
  }, [srsConcepts]);

  const handleFlushOfflineQueue = useCallback(async () => {
    if (offlineQueue.length === 0 || isSyncingQueue) return;
    setIsSyncingQueue(true);
    setServerError('');
    const remaining: OfflineQueueItem[] = [];
    let syncedCount = 0;

    for (const item of offlineQueue) {
      try {
        if (item.kind === 'exercise_attempt') {
          await codelandApi.submitExerciseAttempt(item.payload);
        } else {
          await codelandApi.completeLearningLesson(item.payload);
        }
        syncedCount += 1;
      } catch {
        remaining.push(item);
      }
    }

    setOfflineQueue(remaining);
    setIsSyncingQueue(false);
    if (syncedCount > 0 && connectedUser) {
      await loadServerData(connectedUser.userId);
      setActionStatusMsg(`${syncedCount} عملیات آفلاین با موفقیت روی سرور همگام‌سازی شد.`);
    } else if (remaining.length > 0) {
      setServerError('هنوز اتصال پایدار به سرور برقرار نیست؛ پیشرفت شما به‌صورت محلی امن مانده است.');
    }
  }, [offlineQueue, isSyncingQueue, connectedUser, loadServerData]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => {
      setIsOnline(true);
      void handleFlushOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [handleFlushOfflineQueue]);

  const handleConnectToServer = async () => {
    const cleanName = learnerNameInput.trim() || 'سارا کدنویس';
    setIsConnectingServer(true);
    setServerError('');
    try {
      const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 20) || 'learner';
      const deviceId = `web_${slug}_${Date.now().toString(36)}`;
      const sessionRes = await codelandApi.createSession(deviceId, cleanName);
      setAuthToken(sessionRes.token);
      setConnectedUser(sessionRes.user);
      setActionStatusMsg(`حساب یادگیری «${sessionRes.user.displayName}» به سرور متصل شد و پیشرفت شما واقعی ذخیره می‌شود.`);
      await loadServerData(sessionRes.user.userId);
    } catch (err) {
      setServerError(
        err instanceof Error ? `خطا در اتصال جلسه به سرور: ${err.message}` : 'خطا در اتصال به سرور'
      );
    } finally {
      setIsConnectingServer(false);
    }
  };

  const handleDisconnectServer = () => {
    setAuthToken(null);
    setConnectedUser(null);
    setCompletedNodeIds([]);
    setHearts(5);
    setDailyXp(0);
    setTotalXp(0);
    setStreakDays(1);
    setStreakFreezes(1);
    setLessonsFinishedCount(0);
    setMistakesRepairedCount(0);
    setActionStatusMsg('به حالت پیش‌نمایش آزاد برگشتید (تغییرات روی سرور ذخیره نمی‌شود).');
    void loadServerData();
  };

  const recordLocalOutcome = (
    ex: InteractiveExercise,
    isCorrect: boolean,
    yourAnswerLabel: string,
    correctAnswerLabel: string,
    misconceptionFa: string
  ) => {
    setLessonResults((prev) => ({ ...prev, [ex.id]: isCorrect }));
    fireMatomoEvent({
      category: 'Learning',
      action: isCorrect ? 'exercise_correct' : 'exercise_mistake',
      name: `${ex.id}:${ex.difficulty}`,
      value: isCorrect ? 15 : 0,
      screenPath: `/preview/lessons/${activeLesson.id}/${ex.id}`,
    });

    if (isCorrect) {
      const nextCombo = comboStreak + 1;
      playSuccessChime(soundEnabled, nextCombo);
      const gain = ex.difficulty === 'hard' ? 20 : ex.difficulty === 'medium' ? 15 : 10;
      setComboStreak(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setDailyXp((xp) => xp + gain);
      setTotalXp((xp) => xp + gain);
      setEncouragementBanner(
        ENCOURAGING_CORRECT_LINES[nextCombo % ENCOURAGING_CORRECT_LINES.length]
      );
      setSrsConcepts((prev) =>
        prev.map((c) =>
          c.id === ex.conceptId
            ? { ...c, masteryPercent: Math.min(100, c.masteryPercent + 6) }
            : c
        )
      );
      return;
    }

    playGentleErrorSound(soundEnabled);
    setComboStreak(0);
    setHearts((h) => Math.max(1, h - 1));
    setEncouragementBanner(
      ENCOURAGING_MISTAKE_LINES[Math.floor(Math.random() * ENCOURAGING_MISTAKE_LINES.length)]
    );

    const mistakeId = `m_${ex.id}`;
    setMistakes((prev) => {
      const exists = prev.some((m) => m.id === mistakeId && !m.repaired);
      if (exists) return prev;
      const newMistake: MistakeItem = {
        id: mistakeId,
        conceptId: ex.conceptId,
        conceptTitleFa: ex.conceptTitleFa,
        regionTitleFa: activeLesson.regionTitleFa,
        codeLanguage: ex.codeLanguage,
        yourAnswerLabel,
        correctAnswerLabel,
        misconceptionFa,
        simplerExampleCode: ex.simplerExampleCode,
        repairQuestionFa: ex.repairQuestionFa,
        repairOptionsFa: ex.repairOptionsFa,
        repairCorrectIndex: ex.repairCorrectIndex,
        repaired: false,
        createdAtLabel: 'هم‌اکنون (در مرور جلسه)',
      };
      return [newMistake, ...prev.filter((m) => m.id !== mistakeId)];
    });

    setSrsConcepts((prev) =>
      prev.map((c) =>
        c.id === ex.conceptId
          ? {
              ...c,
              masteryPercent: Math.max(20, c.masteryPercent - 10),
              stageIndex: 0,
              intervalDays: SRS_INTERVAL_LADDER_DAYS[0],
              dueInDays: 0,
              mistakesCount: c.mistakesCount + 1,
            }
          : c
      )
    );
  };

  const handleCheckExercise = async () => {
    if (!currentExercise || isSubmittingExercise) return;

    // Build payload & local fallback labels
    let payload: Parameters<typeof codelandApi.submitExerciseAttempt>[0] | null = null;
    let localCorrect = false;
    let localFeedback = '';
    let localYourAnswer = '';
    let localExpected = '';

    if (currentExercise.kind === 'predict_output') {
      if (selectedPredictIdx === null) return;
      const chosen = currentExercise.options[selectedPredictIdx];
      localCorrect = selectedPredictIdx === currentExercise.correctIndex;
      localFeedback = localCorrect
        ? currentExercise.successExplanationFa
        : chosen.misconceptionFa || 'به رفتار خط‌به‌خط کد دقت کن و دوباره بررسی کن.';
      localYourAnswer = chosen.label;
      localExpected = currentExercise.options[currentExercise.correctIndex].label;
      if (connectedUser) {
        payload = {
          userId: connectedUser.userId,
          levelId: activeLesson.id,
          exerciseId: currentExercise.id,
          selectedIndex: selectedPredictIdx,
        };
      }
    } else if (currentExercise.kind === 'find_bug') {
      if (selectedBugLine === null) return;
      localCorrect = selectedBugLine === currentExercise.bugLineIndex;
      localFeedback = localCorrect
        ? currentExercise.successExplanationFa
        : currentExercise.lineFeedbackFa[selectedBugLine] || 'این خط صحیح است؛ خط دیگری را بررسی کن.';
      localYourAnswer = currentExercise.lines[selectedBugLine];
      localExpected = currentExercise.fixedLine;
      if (connectedUser) {
        payload = {
          userId: connectedUser.userId,
          levelId: activeLesson.id,
          exerciseId: currentExercise.id,
          lineIndex: selectedBugLine,
        };
      }
    } else if (currentExercise.kind === 'fill_blank') {
      const cleanToken = (selectedToken ?? '').trim();
      if (!cleanToken) return;
      const accepted = [
        currentExercise.correctToken,
        ...(currentExercise.acceptableTokens ?? []),
      ].map((t) => t.trim());
      localCorrect = accepted.includes(cleanToken);
      localFeedback = localCorrect
        ? currentExercise.successExplanationFa
        : currentExercise.tokenMisconceptions[cleanToken] ||
          `عبارت «${cleanToken}» با سینتکس دقیق (${currentExercise.correctToken}) متفاوت است؛ به ساختار کد دقت کن.`;
      localYourAnswer = cleanToken;
      localExpected = currentExercise.correctToken;
      if (connectedUser) {
        payload = {
          userId: connectedUser.userId,
          levelId: activeLesson.id,
          exerciseId: currentExercise.id,
          token: cleanToken,
        };
      }
    } else if (currentExercise.kind === 'order_lines') {
      const validOrders = [
        currentExercise.correctOrder,
        ...(currentExercise.acceptableOrders ?? []),
      ];
      localCorrect = validOrders.some(
        (order) =>
          orderedLines.length === order.length &&
          orderedLines.every((line, idx) => line === order[idx])
      );
      localFeedback = localCorrect
        ? currentExercise.successExplanationFa
        : currentExercise.orderMisconceptionFa ||
          'ترتیب خط‌ها هنوز دقیق نیست؛ از مرحله شروع تا خروجی نهایی را مرور کن.';
      localYourAnswer = orderedLines.join(' → ');
      localExpected = currentExercise.correctOrder.join(' → ');
      if (connectedUser) {
        payload = {
          userId: connectedUser.userId,
          levelId: activeLesson.id,
          exerciseId: currentExercise.id,
          orderedLines,
        };
      }
    }

    // Connected to real backend: server grades authoritatively, with offline-first queue fallback
    if (connectedUser && payload) {
      setIsSubmittingExercise(true);
      setServerError('');
      try {
        const res = await codelandApi.submitExerciseAttempt(payload);
        setExerciseSubmitted(true);
        setExerciseCorrect(res.isCorrect);
        setExerciseFeedback(res.isCorrect ? res.explanationFa : res.misconceptionFa);
        setLessonResults((prev) => ({ ...prev, [currentExercise.id]: res.isCorrect }));

        if (res.isCorrect) {
          const nextCombo = comboStreak + 1;
          playSuccessChime(soundEnabled, nextCombo);
          setComboStreak(nextCombo);
          setBestCombo((b) => Math.max(b, nextCombo));
          setEncouragementBanner(
            ENCOURAGING_CORRECT_LINES[nextCombo % ENCOURAGING_CORRECT_LINES.length]
          );
        } else {
          playGentleErrorSound(soundEnabled);
          setComboStreak(0);
          setEncouragementBanner(
            ENCOURAGING_MISTAKE_LINES[Math.floor(Math.random() * ENCOURAGING_MISTAKE_LINES.length)]
          );
        }

        const reviewData = await codelandApi.getReviewCenter();
        hydrateUserFromServer(res.user, reviewData);
      } catch {
        setOfflineQueue((prev) => [
          ...prev,
          {
            id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            kind: 'exercise_attempt',
            payload,
            queuedAt: new Date().toISOString(),
          },
        ]);
        setExerciseSubmitted(true);
        setExerciseCorrect(localCorrect);
        setExerciseFeedback(localFeedback);
        recordLocalOutcome(
          currentExercise,
          localCorrect,
          localYourAnswer,
          localExpected,
          localFeedback
        );
        setServerError(
          'ارتباط با سرور قطع شد؛ پاسخ شما در صف آفلاین ذخیره شد و به محض اتصال ارسال می‌شود.'
        );
      } finally {
        setIsSubmittingExercise(false);
      }
      return;
    }

    // Free preview mode (no test user created in DB)
    setExerciseSubmitted(true);
    setExerciseCorrect(localCorrect);
    setExerciseFeedback(localFeedback);
    recordLocalOutcome(
      currentExercise,
      localCorrect,
      localYourAnswer,
      localExpected,
      localFeedback
    );
  };

  const moveOrderLine = (index: number, direction: -1 | 1) => {
    if (exerciseSubmitted) return;
    const target = index + direction;
    if (target < 0 || target >= orderedLines.length) return;
    const next = [...orderedLines];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    setOrderedLines(next);
  };

  const handleCompleteLessonSummary = async () => {
    if (connectedUser) {
      setIsCompletingLesson(true);
      setServerError('');
      const lessonPayload = {
        userId: connectedUser.userId,
        levelId: activeLesson.id,
        correctCount: Object.values(lessonResults).filter(Boolean).length,
        totalExercises: Math.max(1, activeLesson.exercises.length),
      };
      try {
        const res = await codelandApi.completeLearningLesson(lessonPayload);
        setActionStatusMsg(
          `مرحله «${activeLesson.titleFa}» روی سرور ثبت شد (+${res.xpEarned} XP).`
        );
        await loadServerData(connectedUser.userId);
        setActiveTab('path');
      } catch {
        setOfflineQueue((prev) => [
          ...prev,
          {
            id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            kind: 'complete_lesson',
            payload: lessonPayload,
            queuedAt: new Date().toISOString(),
          },
        ]);
        const matchingNodes = pathNodes
          .filter((n) => n.lessonId === activeLesson.id)
          .map((n) => n.id);
        setCompletedNodeIds((prev) => Array.from(new Set([...prev, ...matchingNodes])));
        setServerError(
          'تکمیل درس در صف همگام‌سازی آفلاین ذخیره شد تا به محض بازگشت اینترنت ثبت شود.'
        );
        setActiveTab('path');
      } finally {
        setIsCompletingLesson(false);
      }
      return;
    }

    const matchingNodes = pathNodes
      .filter((n) => n.lessonId === activeLesson.id)
      .map((n) => n.id);
    setCompletedNodeIds((prev) => Array.from(new Set([...prev, ...matchingNodes])));
    setLessonsFinishedCount((c) => c + 1);
    setDailyXp((xp) => xp + activeLesson.xpReward);
    setTotalXp((xp) => xp + activeLesson.xpReward);
    setActiveTab('path');
  };

  const handleRepairMistakeOption = async (mistake: MistakeItem, optionIdx: number) => {
    setRepairSelections((prev) => ({ ...prev, [mistake.id]: optionIdx }));

    if (connectedUser) {
      try {
        const res = await codelandApi.repairMistake(mistake.id, {
          userId: connectedUser.userId,
          selectedIndex: optionIdx,
        });
        const reviewData = await codelandApi.getReviewCenter();
        hydrateUserFromServer(res.user, reviewData);
        if (res.isCorrect) {
          playSuccessChime(soundEnabled, 2);
          setActionStatusMsg(
            `اشتباه با موفقیت اصلاح شد (+${res.xpEarned} XP${res.heartRestored ? ' و +1 قلب' : ''}).`
          );
        } else {
          playGentleErrorSound(soundEnabled);
        }
      } catch (err) {
        setServerError(
          err instanceof Error ? `خطا در اصلاح اشتباه: ${err.message}` : 'خطا در ارتباط با سرور'
        );
      }
      return;
    }

    if (optionIdx === mistake.repairCorrectIndex) {
      playSuccessChime(soundEnabled, 2);
      setMistakes((prev) =>
        prev.map((m) => (m.id === mistake.id ? { ...m, repaired: true } : m))
      );
      setMistakesRepairedCount((c) => c + 1);
      setHearts((h) => Math.min(5, h + 1));
      setDailyXp((xp) => xp + 10);
      setTotalXp((xp) => xp + 10);
      fireMatomoEvent({
        category: 'Mistakes',
        action: 'mistake_repaired',
        name: mistake.conceptId,
        value: 10,
        screenPath: '/preview/mistakes',
      });
      setSrsConcepts((prev) =>
        prev.map((c) =>
          c.id === mistake.conceptId
            ? {
                ...c,
                masteryPercent: Math.min(100, c.masteryPercent + 15),
                stageIndex: Math.min(SRS_INTERVAL_LADDER_DAYS.length - 1, c.stageIndex + 1),
                intervalDays:
                  SRS_INTERVAL_LADDER_DAYS[
                    Math.min(SRS_INTERVAL_LADDER_DAYS.length - 1, c.stageIndex + 1)
                  ],
                dueInDays: 1,
              }
            : c
        )
      );
    }
  };

  const handleSubmitSrsReview = async (concept: SpacedRepetitionConcept) => {
    if (reviewAnswerIdx === null) return;

    if (connectedUser) {
      try {
        const res = await codelandApi.reviewSrsConcept(concept.id, {
          userId: connectedUser.userId,
          selectedIndex: reviewAnswerIdx,
        });
        setReviewChecked(true);
        setReviewExplanation(res.explanationFa);
        if (res.isCorrect) {
          playSuccessChime(soundEnabled, 2);
        } else {
          playGentleErrorSound(soundEnabled);
        }
        const reviewData = await codelandApi.getReviewCenter();
        hydrateUserFromServer(res.user, reviewData);
      } catch (err) {
        setServerError(
          err instanceof Error ? `خطا در ثبت مرور فاصله‌دار: ${err.message}` : 'خطا در ارتباط با سرور'
        );
      }
      return;
    }

    setReviewChecked(true);
    setReviewExplanation(concept.quickCheckExplanationFa);
    const isCorrect = reviewAnswerIdx === concept.quickCheckCorrectIndex;
    if (isCorrect) {
      playSuccessChime(soundEnabled, 2);
    } else {
      playGentleErrorSound(soundEnabled);
    }
    setSrsConcepts((prev) =>
      prev.map((c) => {
        if (c.id !== concept.id) return c;
        if (isCorrect) {
          const nextStage = Math.min(SRS_INTERVAL_LADDER_DAYS.length - 1, c.stageIndex + 1);
          const nextDays = SRS_INTERVAL_LADDER_DAYS[nextStage];
          return {
            ...c,
            stageIndex: nextStage,
            intervalDays: nextDays,
            dueInDays: nextDays,
            masteryPercent: Math.min(100, c.masteryPercent + 12),
          };
        }
        return {
          ...c,
          stageIndex: 0,
          intervalDays: 1,
          dueInDays: 0,
          mistakesCount: c.mistakesCount + 1,
          masteryPercent: Math.max(20, c.masteryPercent - 8),
        };
      })
    );
    if (isCorrect) {
      setDailyXp((xp) => xp + 10);
      setTotalXp((xp) => xp + 10);
      setHearts((h) => Math.min(5, h + 1));
    }
  };

  const handleUpdateDailyGoal = async (goal: 30 | 50 | 100) => {
    setDailyGoalXp(goal);
    if (!connectedUser) return;
    try {
      const res = await codelandApi.updateLearningGoals({
        userId: connectedUser.userId,
        dailyXpGoal: goal,
      });
      hydrateUserFromServer(res.user);
    } catch (err) {
      setServerError(
        err instanceof Error ? `خطا در ذخیره هدف روزانه: ${err.message}` : 'خطا در ذخیره هدف روزانه'
      );
    }
  };

  const handleSimulateAdvanceDay = () => {
    setSrsConcepts((prev) =>
      prev.map((c) => ({
        ...c,
        dueInDays: Math.max(0, c.dueInDays - 1),
      }))
    );
  };

  const handleUseStreakFreeze = async () => {
    if (connectedUser) {
      try {
        const res = await codelandApi.updateLearningGoals({
          userId: connectedUser.userId,
          useStreakFreeze: true,
        });
        setMissedDaySimulated(true);
        hydrateUserFromServer(res.user);
      } catch (err) {
        setServerError(
          err instanceof Error ? `خطا در فعال‌سازی محافظ: ${err.message}` : 'خطا در فعال‌سازی محافظ'
        );
      }
      return;
    }

    if (missedDaySimulated) return;
    setMissedDaySimulated(true);
    if (streakFreezes > 0) {
      setStreakFreezes((f) => f - 1);
    } else {
      setStreakDays(0);
    }
  };

  const handleResetLocalPreview = () => {
    if (connectedUser) {
      handleDisconnectServer();
      return;
    }
    setCompletedNodeIds([]);
    setSelectedNodeId(pathNodes[0]?.id || 'html_1_tags');
    setOpenGuidebookUnit(null);
    setHearts(5);
    setComboStreak(0);
    setBestCombo(0);
    setLessonsFinishedCount(0);
    setMistakesRepairedCount(0);
    const firstLesson = allLessonsList[0];
    if (firstLesson) {
      setActiveLessonId(firstLesson.id);
    }
    setLessonStepIndex(0);
    setLessonResults({});
    resetStepInteraction(null);
    setMistakes([]);
    setRepairSelections({});
    setActiveReviewConceptId(null);
    setReviewAnswerIdx(null);
    setReviewChecked(false);
    setReviewExplanation('');
    setDailyXp(0);
    setTotalXp(0);
    setStreakDays(1);
    setStreakFreezes(1);
    setMissedDaySimulated(false);
    setDailyChoiceIdx(null);
    setDailySubmitted(false);
    setDailyFeedback('');
    setActionStatusMsg('');
    void loadServerData();
  };

  const currentHintsList: string[] = useMemo(() => {
    if (!currentExercise) return [];
    if (currentExercise.hintsFa && currentExercise.hintsFa.length > 0) {
      return currentExercise.hintsFa;
    }
    return [
      currentExercise.hintFa || EXERCISE_HINTS[currentExercise.id] || 'به ساختار کد درس دقت کن.',
    ];
  }, [currentExercise]);

  const mascotMood: MascotMood =
    lessonStepIndex === totalLessonSteps - 1
      ? 'celebrating'
      : exerciseSubmitted
        ? exerciseCorrect
          ? 'happy'
          : 'sad'
        : hintTier > 0 || currentExercise
          ? 'thinking'
          : 'idle';

  const mascotSpeech =
    lessonStepIndex === totalLessonSteps - 1
      ? 'آفرین! تمام گام‌های آسان تا چالشی این درس را با موفقیت پشت سر گذاشتی.'
      : exerciseSubmitted
        ? `${encouragementBanner} ${exerciseFeedback}`
        : hintTier > 0 && currentHintsList.length > 0
          ? currentHintsList[Math.min(hintTier - 1, currentHintsList.length - 1)]
          : currentExercise
            ? 'با آرامش از ساده به چالشی پیش برو — اگر گیر افتادی، نردبان ۳ مرحله‌ای راهنما کنارت هست!'
            : activeLesson.objectiveFa;

  const lessonTotalChecked = Object.keys(lessonResults).length;
  const lessonCorrectCount = Object.values(lessonResults).filter(Boolean).length;
  const lessonAccuracy =
    lessonTotalChecked > 0 ? Math.round((lessonCorrectCount / lessonTotalChecked) * 100) : 100;

  const activeReviewConcept =
    srsConcepts.find((c) => c.id === activeReviewConceptId) || null;

  const dailyGoalPct = Math.min(100, Math.round((dailyXp / dailyGoalXp) * 100));
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - dailyGoalPct / 100);

  const shareAccentClasses =
    shareAccent === 'emerald'
      ? { ring: 'border-emerald-500/40', text: 'text-emerald-400', bar: 'bg-emerald-500' }
      : shareAccent === 'amber'
        ? { ring: 'border-amber-500/40', text: 'text-amber-400', bar: 'bg-amber-500' }
        : { ring: 'border-sky-500/40', text: 'text-sky-400', bar: 'bg-sky-500' };

  const dailyQuests = useMemo(() => {
    if (connectedUser?.learningState?.dailyQuests) {
      return connectedUser.learningState.dailyQuests.map((q) => ({
        id: q.id,
        title: q.titleFa,
        current: q.progress,
        target: q.target,
        reward: `+${q.xpReward} XP`,
      }));
    }
    return [
      {
        id: 'quest_lesson',
        title: 'تکمیل ۱ درس کوتاه امروز',
        current: Math.min(1, lessonsFinishedCount),
        target: 1,
        reward: '+20 XP',
      },
      {
        id: 'quest_exercises',
        title: 'پاسخ درست به ۵ تمرین تعاملی',
        current: Math.min(5, Object.values(lessonResults).filter(Boolean).length),
        target: 5,
        reward: '+25 XP',
      },
      {
        id: 'quest_repair',
        title: 'اصلاح ۱ اشتباه یا مرور مفهومی',
        current: Math.min(1, mistakesRepairedCount),
        target: 1,
        reward: '+15 XP',
      },
    ];
  }, [connectedUser, lessonsFinishedCount, lessonResults, mistakesRepairedCount]);

  // Group server path nodes by Unit (6 regions)
  const groupedUnits = useMemo(() => {
    return unitsCatalog
      .map((meta) => ({
        meta,
        nodes: pathNodes.filter((n) => n.regionId === meta.regionId),
      }))
      .filter((u) => u.nodes.length > 0);
  }, [unitsCatalog, pathNodes]);

  const nextRecommendedNode = useMemo(() => {
    const active = pathNodes.find((n) => {
      if (completedNodeIds.includes(n.id)) return false;
      if (connectedUser && n.serverStatus) return n.serverStatus === 'active';
      return n.prerequisiteIds.every((pid) => completedNodeIds.includes(pid));
    });
    return active || pathNodes[0];
  }, [pathNodes, completedNodeIds, connectedUser]);

  const leagueList: LeaguePeer[] = useMemo(() => {
    if (liveLeague && liveLeague.length > 0) return liveLeague;
    return SUPPORTIVE_LEAGUE_PEERS.map((p) =>
      p.isCurrentUser ? { ...p, xp: totalXp || dailyXp, streakDays } : p
    ).sort((a, b) => b.xp - a.xp);
  }, [liveLeague, totalXp, dailyXp, streakDays]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#f7f8fa] text-slate-900 flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('path')}
            className="font-['Lalezar',sans-serif] text-2xl text-slate-900 tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            سرزمین کد
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav
            aria-label="بخش‌های اصلی سرزمین کد"
            className="hidden md:flex items-center gap-6"
          >
            {(
              [
                { id: 'path', label: 'مسیر یادگیری' },
                { id: 'lesson', label: 'درس و تمرین' },
                { id: 'mistakes', label: 'مرور و بازیابی' },
                { id: 'mastery', label: 'اهداف و لیگ' },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-16 inline-flex items-center text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-emerald-600 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onSwitchToDocs}
              className="h-16 inline-flex items-center text-sm font-medium border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              مستندات API
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {activeTab === 'lesson' ? (
              <button
                type="button"
                onClick={() => setActiveTab('path')}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                بازگشت به نقشه
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (nextRecommendedNode) {
                    setSelectedNodeId(nextRecommendedNode.id);
                    startLesson(nextRecommendedNode.lessonId);
                  }
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-2 border-emerald-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                ادامه یادگیری
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Non-sticky Mobile Tab Selector */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'path', label: 'مسیر' },
              { id: 'lesson', label: 'درس' },
              { id: 'mistakes', label: 'مرور' },
              { id: 'mastery', label: 'اهداف' },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {(!isOnline || offlineQueue.length > 0) && (
          <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-950">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                {!isOnline
                  ? 'حالت آفلاین فعال است — پیشرفت شما محلی ذخیره می‌شود.'
                  : `${offlineQueue.length} تغییر در صف همگام‌سازی آفلاین منتظر ارسال است.`}
              </span>
            </div>
            {offlineQueue.length > 0 && (
              <button
                type="button"
                disabled={isSyncingQueue}
                onClick={() => void handleFlushOfflineQueue()}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingQueue ? 'animate-spin' : ''}`} />
                <span>{isSyncingQueue ? 'در حال همگام‌سازی...' : 'تلاش دوباره همگام‌سازی'}</span>
              </button>
            )}
          </div>
        )}

        {serverError && (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-rose-900">
            <span>{serverError}</span>
            <button
              type="button"
              onClick={() => void loadServerData(connectedUser?.userId)}
              className="text-xs font-semibold underline cursor-pointer"
            >
              تلاش مجدد
            </button>
          </div>
        )}
        {actionStatusMsg && !serverError && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900">
            {actionStatusMsg}
          </div>
        )}

        {/* ================= MODULE 1: WORLD HERO, ATLAS & CONNECTED PATH ================= */}
        {activeTab === 'path' && (
          <div className="space-y-8">
            <HeroWorldShowcase
              regions={groupedUnits.map(({ meta, nodes }) => ({
                regionId: meta.regionId,
                unitNumber: meta.unitNumber,
                titleFa: meta.titleFa,
                subtitleFa: meta.subtitleFa,
                completedCount: nodes.filter((n) => getNodeStatus(n) === 'completed').length,
                totalCount: nodes.length,
              }))}
              completedTotal={completedNodeIds.length}
              levelsTotal={pathNodes.length}
              sparkSolved={heroSparkSolved}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((v) => !v)}
              onSolveInstantSpark={() => {
                setHeroSparkSolved(true);
                setDailyXp((xp) => xp + 10);
                setTotalXp((xp) => xp + 10);
                playSuccessChime(soundEnabled, 2);
              }}
              onStartKotlinPath={() => {
                playTapSound(soundEnabled);
                const kotlinNode =
                  pathNodes.find((n) => n.regionId === 'kotlin_valley') || nextRecommendedNode;
                if (kotlinNode) {
                  setSelectedNodeId(kotlinNode.id);
                  startLesson(kotlinNode.lessonId);
                }
              }}
              onStartJourney={() => {
                if (nextRecommendedNode) {
                  setSelectedNodeId(nextRecommendedNode.id);
                  startLesson(nextRecommendedNode.lessonId);
                }
              }}
              onJumpToRegion={(regionId) => {
                playTapSound(soundEnabled);
                const firstNodeInRegion = pathNodes.find((n) => n.regionId === regionId);
                if (firstNodeInRegion) {
                  setSelectedNodeId(firstNodeInRegion.id);
                }
                const el = document.getElementById(`unit-${regionId}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onOpenPlayground={() => {
                playTapSound(soundEnabled);
                setPlaygroundOpen(true);
                setTimeout(() => {
                  document
                    .getElementById('live-playground-studio')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 40);
              }}
            />

            {playgroundOpen && (
              <LivePlaygroundStudio onClose={() => setPlaygroundOpen(false)} />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Winding Path Column */}
              <section className="lg:col-span-7 space-y-6">
                {serverLoading && !serverPath && (
                  <div className="p-6 rounded-2xl bg-white border border-slate-200 text-sm text-slate-600">
                    در حال دریافت واحدها و مراحل آموزشی...
                  </div>
                )}

                {groupedUnits.map(({ meta, nodes }) => {
                  const isGuideOpen = openGuidebookUnit === meta.unitNumber;
                  const completedInUnit = nodes.filter(
                    (n) => getNodeStatus(n) === 'completed'
                  ).length;
                  const regionTheme = getRegionTheme(meta.regionId);

                  return (
                    <div
                      key={meta.unitNumber}
                      id={`unit-${meta.regionId}`}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden scroll-mt-24"
                    >
                      {/* Editorial Territory Header */}
                      <div
                        className={`px-6 py-5 ${regionTheme.softBg} border-b border-slate-200 flex flex-wrap items-center justify-between gap-4`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <RegionEmblem regionId={meta.regionId} size={42} />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-600 tabular-nums">
                              واحد {meta.unitNumber} · {completedInUnit} از {nodes.length} مرحله تکمیل شده
                            </div>
                            <h2 className="font-['Lalezar',sans-serif] text-2xl text-slate-900 mt-0.5 text-balance">
                              {meta.titleFa}
                            </h2>
                            <p className="text-sm text-slate-600 mt-0.5">{meta.subtitleFa}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGuidebookUnit(isGuideOpen ? null : meta.unitNumber)
                          }
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <BookOpen className={`w-4 h-4 ${regionTheme.accentText}`} />
                          <span>{isGuideOpen ? 'بستن راهنما' : 'دفترچه واحد'}</span>
                        </button>
                      </div>

                      {/* Guidebook Drawer */}
                      {isGuideOpen && (
                        <div className="px-6 py-5 bg-white border-b border-slate-200 space-y-2.5">
                          <div className="text-xs font-bold text-slate-900">
                            خلاصه این واحد پیش از شروع:
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 leading-6">
                            {meta.guidebookSummaryFa}
                          </p>
                          <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                            {meta.guidebookBulletsFa.map((b, bIdx) => (
                              <li key={bIdx}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Connected Stepping Stones */}
                      <div className="py-8 px-4 flex flex-col items-center">
                        {nodes.map((node, idx) => {
                          const status = getNodeStatus(node);
                          const isSelected = selectedNode && node.id === selectedNode.id;
                          const offsetClass =
                            idx % 3 === 1
                              ? 'translate-x-7 sm:translate-x-10'
                              : idx % 3 === 2
                                ? '-translate-x-7 sm:-translate-x-10'
                                : 'translate-x-0';

                          const circleClasses =
                            status === 'completed'
                              ? regionTheme.stoneCompleted
                              : status === 'active'
                                ? `${regionTheme.stoneActive} ring-4 ${regionTheme.activeRing}`
                                : 'bg-slate-100 border-slate-300 text-slate-400';

                          return (
                            <div key={node.id} className="flex flex-col items-center">
                              {idx > 0 && (
                                <div
                                  aria-hidden="true"
                                  className={`w-0.5 h-7 my-1 ${
                                    status === 'completed' ? 'bg-emerald-300' : 'bg-slate-200'
                                  }`}
                                />
                              )}
                              <div
                                className={`flex flex-col items-center gap-2 transition-transform ${offsetClass}`}
                              >
                                {status === 'active' && (
                                  <span className={`text-xs font-bold ${regionTheme.accentText}`}>
                                    گام بعدی شما
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    playTapSound(soundEnabled);
                                    setSelectedNodeId(node.id);
                                  }}
                                  aria-label={node.titleFa}
                                  className={`w-16 h-16 rounded-full border-b-4 flex items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 ${circleClasses} ${
                                    isSelected
                                      ? 'scale-105 outline-2 outline-offset-4 outline-slate-900'
                                      : ''
                                  }`}
                                >
                                  {status === 'completed' ? (
                                    <Check className="w-7 h-7 stroke-[2.5]" />
                                  ) : status === 'locked' ? (
                                    <Lock className="w-5 h-5" />
                                  ) : node.nodeType === 'milestone' ? (
                                    <Trophy className="w-7 h-7" />
                                  ) : node.nodeType === 'review' ? (
                                    <Wrench className="w-6 h-6" />
                                  ) : (
                                    <Star className="w-7 h-7 fill-current" />
                                  )}
                                </button>

                                <div className="text-center max-w-[220px]">
                                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                                    {node.titleFa}
                                  </div>
                                  <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                                    <span
                                      className={`font-semibold ${getDifficultyTextClass(node.difficulty)}`}
                                    >
                                      {formatShortDifficultyFa(node.difficulty)}
                                    </span>
                                    <span aria-hidden="true"> · </span>
                                    <span>{node.estimatedMinutes} دقیقه</span>
                                    <span aria-hidden="true"> · </span>
                                    <span>+{node.xpReward} XP</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>

            {/* Right Sticky Supportive Rail */}
            <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              {/* 1. Selected Lesson Spotlight */}
              {selectedNode && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-500">
                        <span className="text-emerald-700 font-semibold">
                          {selectedNode.unitTitleFa}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span
                          className={`font-semibold ${getDifficultyTextClass(selectedNode.difficulty)}`}
                        >
                          {formatDifficultyLabelFa(selectedNode.difficulty)}
                        </span>
                      </div>
                      <h3 className="font-['Lalezar',sans-serif] text-2xl text-slate-900 mt-1 text-balance">
                        {selectedNode.titleFa}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                      +{selectedNode.xpReward} XP
                    </span>
                  </div>

                  <p className="text-sm leading-7 text-slate-700">{selectedNode.whyLearnFa}</p>

                  {selectedNode.prerequisiteIds.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-1.5">
                      <div className="text-xs font-semibold text-slate-600">پیش‌نیازها:</div>
                      <div className="divide-y divide-slate-100">
                        {selectedNode.prerequisiteIds.map((pid) => {
                          const pNode = pathNodes.find((n) => n.id === pid);
                          const isMet = completedNodeIds.includes(pid);
                          return (
                            <div
                              key={pid}
                              className="py-1.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="text-slate-700">
                                {pNode ? pNode.titleFa : pid}
                              </span>
                              <span
                                className={
                                  isMet
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-amber-700 font-semibold'
                                }
                              >
                                {isMet ? 'تکمیل شده ✓' : 'در انتظار'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {getNodeStatus(selectedNode) === 'locked' && connectedUser ? (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs text-amber-800 leading-6">
                        برای باز شدن این مرحله در حساب کاربری، ابتدا پیش‌نیاز بالا را کامل کنید تا مسیر از ساده به چالشی منظم پیش برود.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const firstActive = pathNodes.find(
                            (n) => getNodeStatus(n) === 'active'
                          );
                          if (firstActive) {
                            setSelectedNodeId(firstActive.id);
                            startLesson(firstActive.lessonId);
                          }
                        }}
                        className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 text-white text-sm font-bold cursor-pointer flex items-center justify-center gap-2"
                      >
                        <span>برو به قدم آماده الان</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startLesson(selectedNode.lessonId)}
                      className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 text-white text-sm font-bold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4" />
                      <span>
                        {getNodeStatus(selectedNode) === 'locked' && !connectedUser
                          ? `امتحان آزاد درس (${selectedNode.estimatedMinutes} دقیقه)`
                          : `شروع درس (${selectedNode.estimatedMinutes} دقیقه)`}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* 1.5 Recommended 3-Minute Drill Card */}
              {weakestSrsConcept && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-amber-700">
                      <Target className="w-4 h-4" />
                      <span>تمرین پیشنهادی ۳ دقیقه‌ای</span>
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      تسلط {weakestSrsConcept.masteryPercent}%
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {weakestSrsConcept.titleFa}
                  </div>
                  <p className="text-xs text-slate-600 leading-6">
                    {weakestSrsConcept.regionTitleFa} ·{' '}
                    {weakestSrsConcept.dueInDays <= 0
                      ? 'آماده مرور فوری برای تثبیت حافظه'
                      : 'کمترین درصد تسلط در نقشه حرارتی شما'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound(soundEnabled);
                      setActiveTab('mistakes');
                      setActiveReviewConceptId(weakestSrsConcept.id);
                      setReviewAnswerIdx(null);
                      setReviewChecked(false);
                      setReviewExplanation('');
                    }}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold cursor-pointer"
                  >
                    شروع مرور سریع این مفهوم
                  </button>
                </div>
              )}

              {/* 2. Learner Vitals & Server Progress Sync */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-100 text-center tabular-nums">
                  <div className="px-2">
                    <div className="text-xs text-slate-500">زنجیره</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-base font-bold text-amber-600">
                      <Flame className="w-4 h-4" />
                      <span>{streakDays} روز</span>
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-xs text-slate-500">امتیاز کل</div>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      {connectedUser ? totalXp : dailyXp} XP
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-xs text-slate-500">قلب مهربان</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-base font-bold text-rose-600">
                      <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                      <span>{hearts}/5</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs pb-2 border-b border-slate-100">
                    <span className="text-slate-600">بازخورد صوتی تمرین‌ها</span>
                    <button
                      type="button"
                      onClick={() => setSoundEnabled((v) => !v)}
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-800 hover:text-emerald-700 cursor-pointer whitespace-nowrap"
                    >
                      {soundEnabled ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>روشن</span>
                        </>
                      ) : (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                          <span>بی‌صدا</span>
                        </>
                      )}
                    </button>
                  </div>

                  {!connectedUser ? (
                    <>
                      <div className="text-xs text-slate-600">
                        ذخیره پیشرفت در سرور (اختیاری):
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={learnerNameInput}
                          onChange={(e) => setLearnerNameInput(e.target.value)}
                          placeholder="نام یادگیرنده..."
                          aria-label="نام یادگیرنده برای ذخیره در سرور"
                          className="min-h-[40px] flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          disabled={isConnectingServer}
                          onClick={handleConnectToServer}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isConnectingServer ? 'در حال اتصال...' : 'ذخیره پیشرفت'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-emerald-700">
                        متصل با نام «{connectedUser.displayName}»
                      </span>
                      <button
                        type="button"
                        onClick={handleDisconnectServer}
                        className="text-slate-600 hover:text-slate-900 underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        بازگشت به حالت آزاد
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 3. 7-Day Streak Strip + Daily Quests */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-slate-900">تقویم هفته</div>
                  <span className="text-xs text-slate-600 font-medium tabular-nums">
                    {streakFreezes} محافظ زنجیره
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center tabular-nums">
                  {PERSIAN_WEEKDAYS.map((day, idx) => {
                    const done = idx < Math.min(7, streakDays);
                    return (
                      <div
                        key={day}
                        className={`py-2 rounded-xl border text-xs font-bold ${
                          done
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div>{day}</div>
                        <div className="mt-0.5 text-[11px]">{done ? '✓' : '·'}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="text-xs font-bold text-slate-900">ماموریت‌های امروز</div>
                  {dailyQuests.map((q) => {
                    const pct = Math.min(100, Math.round((q.current / q.target) * 100));
                    return (
                      <div key={q.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="text-slate-700">{q.title}</span>
                          <span className="font-mono text-emerald-700 font-semibold tabular-nums shrink-0">
                            {q.current}/{q.target} · {q.reward}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
            </div>
          </div>
        )}

        {/* ================= MODULE 2: DISTRACTION-FREE LESSON STAGE ================= */}
        {activeTab === 'lesson' && (
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Compact Lesson Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 min-w-[240px]">
                <label
                  htmlFor="lesson-switcher-select"
                  className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  تغییر درس:
                </label>
                <select
                  id="lesson-switcher-select"
                  value={activeLesson.id}
                  onChange={(e) => startLesson(e.target.value)}
                  className="min-h-[42px] flex-1 max-w-md px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-800 cursor-pointer"
                >
                  {groupedUnits.map(({ meta, nodes }) => (
                    <optgroup key={meta.regionId} label={meta.titleFa}>
                      {nodes.map((node) => (
                        <option key={node.id} value={node.lessonId}>
                          {node.titleFa} ({formatShortDifficultyFa(node.difficulty)})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {allLessonsList.length} درس فعال از آسان به چالشی
              </span>
            </div>

            {/* Session Stage Card */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {/* Segmented Progress Bar + Hearts + Combo */}
              <div className="px-6 pt-5 pb-4 border-b border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-800 font-semibold">
                      {activeLesson.regionTitleFa} · {activeLesson.titleFa}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      /
                    </span>
                    <span
                      className={`font-semibold ${getDifficultyTextClass(activeLesson.difficulty)}`}
                    >
                      {formatDifficultyLabelFa(activeLesson.difficulty)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {comboStreak >= 2 && (
                      <span className="font-bold text-amber-600">
                        {comboStreak} پاسخ درست پیاپی!
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSoundEnabled((v) => !v)}
                      aria-label={soundEnabled ? 'قطع صدای تمرین' : 'روشن کردن صدای تمرین'}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {soundEnabled ? (
                        <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                      {hearts}/5
                    </span>
                    <span className="text-slate-500">
                      {lessonStepIndex + 1}/{totalLessonSteps}
                    </span>
                  </div>
                </div>
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${totalLessonSteps}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: totalLessonSteps }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-2 rounded-full transition-colors ${
                        idx < lessonStepIndex
                          ? 'bg-emerald-500'
                          : idx === lessonStepIndex
                            ? 'bg-sky-500'
                            : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Supportive Mascot Coach */}
              <div className="px-6 pt-5">
                <Mascot mood={mascotMood} size={64} speech={mascotSpeech} />
              </div>

              <div className="p-6 space-y-6">
                {lessonStepIndex === 0 && (
                  <div className="space-y-6">
                    {/* Part 1: Motivation (whyLearnFa) */}
                    {activeLesson.whyLearnFa && (
                      <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1">
                        <div className="text-xs font-bold text-sky-900">
                          ۱. چرا یادگیری این مبحث مهم است؟
                        </div>
                        <p className="text-xs sm:text-sm leading-6 text-sky-950">
                          {activeLesson.whyLearnFa}
                        </p>
                      </div>
                    )}

                    {/* Part 2: Core Concept + Visual Mental Model */}
                    <div>
                      <h2 className="font-['Lalezar',sans-serif] text-2xl sm:text-3xl text-slate-900 text-balance">
                        {activeLesson.titleFa}
                      </h2>
                      <p className="mt-2.5 text-sm sm:text-base leading-7 text-slate-700 max-w-[65ch]">
                        {activeLesson.conceptBiteFa}
                      </p>
                    </div>

                    <MentalModelExplainers modelKey={activeLesson.mentalModelKey || 'html_dom'} />

                    {/* Part 3: Annotated Code Example */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-slate-600">
                        ۳. مثال کد استاندارد و توضیحات خط‌به‌خط:
                      </div>
                      <CodeBlock
                        code={activeLesson.exampleCode}
                        language={activeLesson.codeLanguage}
                        label={activeLesson.titleEn}
                      />
                      {activeLesson.codeAnnotationsFa && activeLesson.codeAnnotationsFa.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {activeLesson.codeAnnotationsFa.map((ann) => (
                            <div
                              key={ann.line}
                              className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-5"
                            >
                              <span className="font-mono font-bold text-emerald-700">
                                خط {ann.line}:
                              </span>{' '}
                              <span>{ann.noteFa}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-slate-500">{activeLesson.exampleCaptionFa}</p>
                    </div>

                    {/* Part 4: Common Beginner Pitfall */}
                    <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5">
                      <div className="text-xs font-bold text-amber-900">
                        ۴. {activeLesson.commonMistakeTitleFa}
                      </div>
                      <p className="text-xs sm:text-sm leading-6 text-amber-800">
                        {activeLesson.commonMistakeExplainFa}
                      </p>
                    </div>

                    {/* Live Web Preview / Simulated Console Tracer / Capstone Brief */}
                    <SimulatedConsoleTracer
                      language={activeLesson.codeLanguage}
                      exampleCode={activeLesson.exampleCode}
                      liveSandboxHtml={activeLesson.liveSandboxHtml}
                      simulatedOutput={activeLesson.simulatedOutput}
                      capstoneTitleFa={activeLesson.capstoneTitleFa}
                      capstoneBriefFa={activeLesson.capstoneBriefFa}
                      capstoneStarterCode={activeLesson.capstoneStarterCode}
                      capstoneChecklistFa={activeLesson.capstoneChecklistFa}
                    />

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => goToLessonStep(1)}
                        className="min-h-[48px] px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
                      >
                        <span>
                          ۵. شروع تمرین‌های پلکانی ({activeLesson.exercises.length} گام)
                        </span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {currentExercise && (
                  <div className="space-y-5">
                    {/* Exercise Difficulty Breadcrumb */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sky-700">
                          {currentExercise.kind === 'predict_output'
                            ? 'پیش‌بینی خروجی کد'
                            : currentExercise.kind === 'find_bug'
                              ? 'پیدا کردن خط مشکل‌دار'
                              : currentExercise.kind === 'fill_blank'
                                ? 'تکمیل کد با تکه مناسب'
                                : 'مرتب‌سازی منطقی کد'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-bold ${getDifficultyTextClass(currentExercise.difficulty)}`}
                        >
                          {formatDifficultyLabelFa(currentExercise.difficulty)}
                        </span>
                      </div>
                      <span>{currentExercise.conceptTitleFa}</span>
                    </div>

                    {/* Clean Unboxed Easy -> Medium -> Hard Step Indicator */}
                    <div className="flex items-center gap-4 pb-3 border-b border-slate-100 text-xs tabular-nums">
                      {(['easy', 'medium', 'hard'] as const).map((tier, tIdx) => {
                        const isActiveTier = currentExercise.difficulty === tier;
                        const isPassedTier =
                          DIFFICULTY_RANK[currentExercise.difficulty] > DIFFICULTY_RANK[tier];
                        return (
                          <div
                            key={tier}
                            className={`inline-flex items-center gap-1.5 ${
                              isActiveTier
                                ? 'text-slate-900 font-bold'
                                : isPassedTier
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-slate-400'
                            }`}
                          >
                            <span>{tIdx + 1}.</span>
                            <span>{formatShortDifficultyFa(tier)}</span>
                            {isPassedTier && <Check className="w-3.5 h-3.5" />}
                          </div>
                        );
                      })}
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-7">
                      {currentExercise.promptFa}
                    </h3>

                    {currentExercise.kind === 'predict_output' && (
                      <div className="space-y-4">
                        <CodeBlock
                          code={currentExercise.code}
                          language={currentExercise.codeLanguage}
                          label="Predict Output"
                        />
                        <div className="grid grid-cols-1 gap-2.5">
                          {currentExercise.options.map((opt, idx) => {
                            const isPicked = selectedPredictIdx === idx;
                            const isCorrectOpt = idx === currentExercise.correctIndex;
                            let btnCls =
                              'border-slate-200 border-b-4 bg-white hover:border-sky-400 text-slate-800';
                            if (exerciseSubmitted) {
                              if (isCorrectOpt) {
                                btnCls =
                                  'border-emerald-500 border-b-4 bg-emerald-50 text-emerald-900 font-semibold';
                              } else if (isPicked) {
                                btnCls = 'border-rose-400 border-b-4 bg-rose-50 text-rose-900';
                              } else {
                                btnCls = 'border-slate-200 bg-slate-50 text-slate-400';
                              }
                            } else if (isPicked) {
                              btnCls =
                                'border-sky-600 border-b-4 bg-sky-50 text-sky-950 font-semibold';
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={exerciseSubmitted}
                                onClick={() => setSelectedPredictIdx(idx)}
                                dir={opt.isCode ? 'ltr' : 'rtl'}
                                className={`min-h-[50px] w-full text-start px-4 py-3 rounded-xl border text-sm transition-all cursor-pointer flex items-center justify-between gap-3 ${btnCls} ${
                                  opt.isCode ? 'font-mono' : ''
                                }`}
                              >
                                <span>{opt.label}</span>
                                {exerciseSubmitted && isCorrectOpt && (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                )}
                                {exerciseSubmitted && isPicked && !isCorrectOpt && (
                                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {currentExercise.kind === 'find_bug' && (
                      <div className="space-y-3">
                        <div
                          dir="ltr"
                          className="rounded-xl border border-slate-800 bg-[#0B1120] overflow-hidden"
                        >
                          <div className="px-4 py-2 border-b border-slate-800 text-xs font-mono text-slate-400 flex items-center justify-between">
                            <span>Tap the buggy line · {currentExercise.codeLanguage}</span>
                            {selectedBugLine !== null && (
                              <span className="text-sky-400">Line {selectedBugLine + 1}</span>
                            )}
                          </div>
                          <div className="p-2 space-y-1 font-mono text-xs sm:text-sm">
                            {currentExercise.lines.map((line, idx) => {
                              const isPicked = selectedBugLine === idx;
                              const isActualBug = idx === currentExercise.bugLineIndex;
                              let lineCls =
                                'text-slate-200 hover:bg-slate-800/80 border-transparent';
                              if (exerciseSubmitted) {
                                if (isActualBug) {
                                  lineCls =
                                    'bg-emerald-500/20 text-emerald-200 border-emerald-500/60';
                                } else if (isPicked) {
                                  lineCls = 'bg-rose-500/20 text-rose-200 border-rose-500/60';
                                }
                              } else if (isPicked) {
                                lineCls = 'bg-sky-500/25 text-white border-sky-400';
                              }

                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={exerciseSubmitted}
                                  onClick={() => setSelectedBugLine(idx)}
                                  className={`w-full min-h-[44px] px-3 py-2 rounded-lg border text-left flex items-center gap-3 transition-colors cursor-pointer ${lineCls}`}
                                >
                                  <span className="w-6 text-slate-500 tabular-nums select-none shrink-0">
                                    {idx + 1}
                                  </span>
                                  <code className="whitespace-pre overflow-x-auto">{line}</code>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {exerciseSubmitted && (
                          <div
                            dir="ltr"
                            className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 font-mono text-xs text-emerald-900"
                          >
                            Fixed: {currentExercise.fixedLine}
                          </div>
                        )}
                      </div>
                    )}

                    {currentExercise.kind === 'fill_blank' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-slate-600">
                            روش پاسخ‌گویی: انتخاب گزینه یا تایپ مستقیم سینتکس
                          </span>
                          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                            <button
                              type="button"
                              onClick={() => setFillTypedMode(false)}
                              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                                !fillTypedMode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                              }`}
                            >
                              انتخاب تکه کد
                            </button>
                            <button
                              type="button"
                              onClick={() => setFillTypedMode(true)}
                              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer inline-flex items-center gap-1 ${
                                fillTypedMode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                              }`}
                            >
                              <Keyboard className="w-3.5 h-3.5" />
                              <span>تایپ کد واقعی</span>
                            </button>
                          </div>
                        </div>

                        <div
                          dir="ltr"
                          className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 font-mono text-sm text-slate-100 leading-7 whitespace-pre-wrap"
                        >
                          <span>{currentExercise.beforeBlank}</span>
                          <span
                            className={`inline-block min-w-[72px] text-center px-2.5 py-0.5 mx-1 rounded-lg border ${
                              exerciseSubmitted
                                ? exerciseCorrect
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                  : 'bg-rose-500/25 border-rose-400 text-rose-200'
                                : selectedToken
                                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                                  : 'bg-slate-800 border-slate-600 text-slate-400'
                            }`}
                          >
                            {selectedToken || '____'}
                          </span>
                          <span>{currentExercise.afterBlank}</span>
                        </div>

                        {fillTypedMode ? (
                          <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-slate-700">
                              کد جای خالی را دقیق تایپ کنید:
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              disabled={exerciseSubmitted}
                              value={selectedToken ?? ''}
                              onChange={(e) => setSelectedToken(e.target.value)}
                              placeholder="تایپ سینتکس دقیق..."
                              className="w-full min-h-[46px] px-4 py-2 rounded-xl border border-slate-300 bg-white font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <div dir="ltr" className="flex flex-wrap gap-2.5">
                            {currentExercise.tokens.map((tok) => {
                              const isPicked = selectedToken === tok;
                              const isCorrectTok = tok === currentExercise.correctToken;
                              return (
                                <button
                                  key={tok}
                                  type="button"
                                  disabled={exerciseSubmitted}
                                  onClick={() => setSelectedToken(tok)}
                                  className={`min-h-[46px] px-4 py-2 rounded-xl border border-b-4 font-mono text-sm font-medium cursor-pointer transition-all ${
                                    exerciseSubmitted && isCorrectTok
                                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                      : exerciseSubmitted && isPicked && !isCorrectTok
                                        ? 'border-rose-400 bg-rose-50 text-rose-800'
                                        : isPicked
                                          ? 'border-sky-700 bg-sky-600 text-white'
                                          : 'border-slate-300 bg-white text-slate-800 hover:border-sky-400'
                                  }`}
                                >
                                  {tok}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {currentExercise.kind === 'order_lines' && (
                      <div
                        dir="ltr"
                        className="rounded-xl border border-slate-800 bg-[#0B1120] p-3 space-y-2"
                      >
                        {orderedLines.map((line, idx) => {
                          const validOrders = [
                            currentExercise.correctOrder,
                            ...(currentExercise.acceptableOrders ?? []),
                          ];
                          const isLineInRightSpot =
                            exerciseSubmitted &&
                            (Boolean(exerciseCorrect) ||
                              validOrders.some((ord) => ord[idx] === line));
                          return (
                            <div
                              key={`${line}-${idx}`}
                              className={`min-h-[46px] px-3 py-2 rounded-lg border flex items-center justify-between gap-3 font-mono text-xs sm:text-sm ${
                                exerciseSubmitted
                                  ? isLineInRightSpot
                                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                                    : 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                                  : 'border-slate-700 bg-slate-900 text-slate-100'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="text-slate-500 tabular-nums">{idx + 1}</span>
                                <code className="whitespace-pre truncate">{line}</code>
                              </div>
                              {!exerciseSubmitted && (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => moveOrderLine(idx, -1)}
                                    disabled={idx === 0}
                                    aria-label="Move line up"
                                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveOrderLine(idx, 1)}
                                    disabled={idx === orderedLines.length - 1}
                                    aria-label="Move line down"
                                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Supportive Feedback Drawer */}
                    {exerciseSubmitted && (
                      <div
                        className={`p-4 rounded-xl border text-sm leading-7 ${
                          exerciseCorrect
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-rose-50 border-rose-200 text-rose-950'
                        }`}
                      >
                        <div className="font-bold mb-1">{encouragementBanner}</div>
                        <p>{exerciseFeedback}</p>
                        {!exerciseCorrect && (
                          <div className="mt-2 text-xs text-rose-800">
                            نگران نباش — در بخش «مرور و بازیابی» می‌تونی با ۱ تمرین اصلاحی قلبت را پس بگیری!
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3-Tier Progressive Hint Ladder Drawer */}
                    {!exerciseSubmitted && hintTier > 0 && currentHintsList.length > 0 && (
                      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                          <span>نردبان راهنمای ۳ مرحله‌ای</span>
                          <span className="tabular-nums">
                            سطح {hintTier} از {currentHintsList.length}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {currentHintsList.slice(0, hintTier).map((hText, hIdx) => (
                            <p key={hIdx} className="text-xs leading-6 text-amber-950">
                              {hText}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bottom Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => goToLessonStep(lessonStepIndex - 1)}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          گام قبل
                        </button>
                        {!exerciseSubmitted && (
                          <button
                            type="button"
                            onClick={() =>
                              setHintTier((t) =>
                                t >= currentHintsList.length ? 0 : ((t + 1) as 0 | 1 | 2 | 3)
                              )
                            }
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-medium cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <HelpCircle className="w-4 h-4" />
                            <span>
                              {hintTier === 0
                                ? 'راهنمای ۱ (مفهومی)'
                                : hintTier < currentHintsList.length
                                  ? `راهنمای بعدی (${hintTier + 1}/${currentHintsList.length})`
                                  : 'بستن نردبان راهنما'}
                            </span>
                          </button>
                        )}
                      </div>

                      {!exerciseSubmitted ? (
                        <button
                          type="button"
                          onClick={handleCheckExercise}
                          disabled={
                            isSubmittingExercise ||
                            (currentExercise.kind === 'predict_output' &&
                              selectedPredictIdx === null) ||
                            (currentExercise.kind === 'find_bug' &&
                              selectedBugLine === null) ||
                            (currentExercise.kind === 'fill_blank' &&
                              !(selectedToken ?? '').trim())
                          }
                          className="min-h-[48px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 disabled:opacity-40 text-white text-sm font-bold cursor-pointer"
                        >
                          {isSubmittingExercise ? 'در حال بررسی...' : 'بررسی پاسخ'}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          {!exerciseCorrect && (
                            <button
                              type="button"
                              onClick={() => resetStepInteraction(currentExercise)}
                              className="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-medium cursor-pointer"
                            >
                              تلاش دوباره
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => goToLessonStep(lessonStepIndex + 1)}
                            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 border-b-4 border-sky-700 text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
                          >
                            <span>
                              {lessonStepIndex === activeLesson.exercises.length
                                ? 'دیدن نتیجه درس'
                                : 'ادامه'}
                            </span>
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {lessonStepIndex === totalLessonSteps - 1 && (
                  <div className="space-y-6">
                    <CelebrationBurst active={true} />
                    <div className="p-5 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                        <Sparkles className="w-5 h-5" />
                        <span>تبریک! درس «{activeLesson.titleFa}» تمام شد</span>
                      </div>
                      <p className="text-sm text-emerald-900 leading-7">
                        {activeLesson.masteryCheckSummaryFa}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 py-4 border-y border-slate-200 text-center tabular-nums">
                      <div className="px-2">
                        <div className="text-xs text-slate-500">دقت در این درس</div>
                        <div className="text-2xl font-bold text-slate-900 mt-1">
                          {lessonAccuracy}%
                        </div>
                      </div>
                      <div className="px-2">
                        <div className="text-xs text-slate-500">پاداش مرحله</div>
                        <div className="text-2xl font-bold text-emerald-700 mt-1">
                          +{activeLesson.xpReward} XP
                        </div>
                      </div>
                      <div className="px-2">
                        <div className="text-xs text-slate-500">بهترین زنجیره</div>
                        <div className="text-2xl font-bold text-amber-600 mt-1">
                          {bestCombo} پیاپی
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-medium">
                        <button
                          type="button"
                          onClick={() => setActiveTab('mistakes')}
                          className="text-amber-800 hover:underline cursor-pointer"
                        >
                          مرور اشتباهات ({unrepairedMistakesCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('mastery')}
                          className="text-slate-700 hover:underline cursor-pointer"
                        >
                          ماموریت‌ها و کارت کد
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={isCompletingLesson}
                        onClick={handleCompleteLessonSummary}
                        className="min-h-[48px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                      >
                        {isCompletingLesson
                          ? 'در حال ثبت در سرور...'
                          : 'ثبت موفقیت و بازگشت به نقشه'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= MODULE 3: SUPPORTIVE MISTAKE BANK & SPACED REPETITION ================= */}
        {activeTab === 'mistakes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-start gap-3.5">
                  {!mistakeArtFailed && (
                    <img
                      src={mistakeForgeImg}
                      alt="کارگاه اصلاح اشتباهات و تبدیل خطا به تسلط"
                      referrerPolicy="no-referrer"
                      onError={() => setMistakeArtFailed(true)}
                      className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0 hidden sm:block"
                    />
                  )}
                  <div>
                    <h2 className="font-['Lalezar',sans-serif] text-2xl text-slate-900 text-balance">
                      بانک اشتباهات و بازیابی قلب
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 leading-6">
                      هر اشتباه به یک فرصت یادگیری تبدیل می‌شود — با اصلاح هر مورد +10 XP و ۱ قلب برمی‌گردد.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-amber-700 tabular-nums shrink-0">
                  {unrepairedMistakesCount} آماده اصلاح
                </span>
              </div>

              {mistakes.length === 0 ? (
                <p className="py-4 text-xs sm:text-sm text-slate-600 leading-7">
                  هنوز اشتباه ثبت‌شده‌ای وجود ندارد. هنگام تمرین در درس‌ها اگر گزینه‌ای را اشتباه بزنید، به‌طور خودکار اینجا ذخیره می‌شود تا با مثال ساده‌تر برطرفش کنید.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {mistakes.map((m) => {
                    const selectedRepair = repairSelections[m.id];
                    return (
                      <div key={m.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs text-slate-500">
                              {m.regionTitleFa} · {m.createdAtLabel}
                            </div>
                            <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                              {m.conceptTitleFa}
                            </h3>
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              m.repaired ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {m.repaired ? 'اصلاح شد (+1 ♥) ✓' : 'نیازمند تمرین'}
                          </span>
                        </div>

                        <div
                          dir="ltr"
                          className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono"
                        >
                          <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 truncate">
                            Yours: {m.yourAnswerLabel}
                          </div>
                          <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 truncate">
                            Expected: {m.correctAnswerLabel}
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 leading-6">
                          <strong className="text-slate-900">توضیح دوستانه: </strong>
                          {m.misconceptionFa}
                        </p>

                        <pre
                          dir="ltr"
                          className="p-3 rounded-lg bg-[#0B1120] text-slate-100 font-mono text-xs overflow-x-auto"
                        >
                          {m.simplerExampleCode}
                        </pre>

                        {!m.repaired && (
                          <div className="pt-2 space-y-2">
                            <div className="text-xs font-semibold text-slate-800">
                              تمرین اصلاحی: {m.repairQuestionFa}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {m.repairOptionsFa.map((opt, idx) => {
                                const isPicked = selectedRepair === idx;
                                const isWrongPick = isPicked && idx !== m.repairCorrectIndex;
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleRepairMistakeOption(m, idx)}
                                    dir="ltr"
                                    className={`min-h-[44px] px-3 py-2 rounded-xl border font-mono text-xs cursor-pointer transition-colors ${
                                      isWrongPick
                                        ? 'border-rose-400 bg-rose-50 text-rose-800'
                                        : 'border-slate-200 bg-slate-50 hover:border-emerald-400 text-slate-800'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="font-['Lalezar',sans-serif] text-2xl text-slate-900 text-balance">
                    تکرار فاصله‌دار (Spaced Repetition)
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 leading-6">
                    مفاهیم چالش‌برانگیز زودتر برمی‌گردند تا در حافظه بلندمدت تثبیت شوند.
                  </p>
                </div>
                {!connectedUser && (
                  <button
                    type="button"
                    onClick={handleSimulateAdvanceDay}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 cursor-pointer shrink-0"
                  >
                    <CalendarClock className="w-4 h-4 text-sky-600" />
                    <span>شبیه‌سازی گذشت ۱ روز</span>
                  </button>
                )}
              </div>

              <div className="text-xs text-slate-600 tabular-nums">
                <span className="font-semibold text-slate-800">نردبان فاصله مرور: </span>
                {SRS_INTERVAL_LADDER_DAYS.map((days, sIdx) => (
                  <span key={days}>
                    {sIdx > 0 && ' · '}
                    گام {sIdx + 1} ({days} روز)
                  </span>
                ))}
              </div>

              {weakestSrsConcept && (
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
                      <Target className="w-4 h-4" />
                      <span>تمرین پیشنهادی ۳ دقیقه‌ای برای نقطه ضعف فعلی</span>
                    </div>
                    <div className="text-xs text-amber-950 font-semibold">
                      {weakestSrsConcept.titleFa} ({weakestSrsConcept.masteryPercent}% تسلط)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReviewConceptId(weakestSrsConcept.id);
                      setReviewAnswerIdx(null);
                      setReviewChecked(false);
                      setReviewExplanation('');
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                  >
                    باز کردن مرور این مبحث
                  </button>
                </div>
              )}

              {srsConcepts.length === 0 ? (
                <p className="py-4 text-xs sm:text-sm text-slate-600 leading-7">
                  هنوز مفهومی در حافظه تکرار فاصله‌دار شما ثبت نشده است! پس از انجام اولین تمرین یا تکمیل یک درس، مفاهیم همان درس به‌صورت خودکار وارد برنامه مرور هوشمند می‌شوند.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {srsConcepts.map((c) => {
                    const isDue = c.dueInDays <= 0;
                    const isReviewing = activeReviewConceptId === c.id;
                    return (
                      <div key={c.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs text-slate-500">
                              {c.regionTitleFa} · بازه فعلی {c.intervalDays} روز
                            </div>
                            <div className="text-sm font-bold text-slate-900 mt-0.5">
                              {c.titleFa}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span
                              className={`text-xs font-semibold tabular-nums ${
                                isDue ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {isDue ? 'آماده مرور امروز' : `${c.dueInDays} روز دیگر`}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveReviewConceptId(isReviewing ? null : c.id);
                                setReviewAnswerIdx(null);
                                setReviewChecked(false);
                                setReviewExplanation('');
                              }}
                              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                                isDue
                                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                                  : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              {isReviewing ? 'بستن' : 'مرور سریع'}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                            <span>میزان تسلط</span>
                            <span className="font-semibold text-slate-900">
                              {c.masteryPercent}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                c.masteryPercent >= 80
                                  ? 'bg-emerald-500'
                                  : c.masteryPercent >= 60
                                    ? 'bg-sky-500'
                                    : 'bg-amber-500'
                              }`}
                              style={{ width: `${c.masteryPercent}%` }}
                            />
                          </div>
                        </div>

                        {isReviewing && activeReviewConcept && (
                          <div className="pt-3 border-t border-slate-100 space-y-3">
                            <div className="text-xs font-semibold text-slate-900">
                              {activeReviewConcept.quickCheckPromptFa}
                            </div>
                            <pre
                              dir="ltr"
                              className="p-3 rounded-lg bg-[#0B1120] text-slate-100 font-mono text-xs overflow-x-auto"
                            >
                              {activeReviewConcept.quickCheckCode}
                            </pre>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {activeReviewConcept.quickCheckOptionsFa.map((opt, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  disabled={reviewChecked}
                                  onClick={() => setReviewAnswerIdx(idx)}
                                  dir="ltr"
                                  className={`min-h-[44px] px-3 py-2 rounded-xl border font-mono text-xs cursor-pointer ${
                                    reviewChecked &&
                                    idx === activeReviewConcept.quickCheckCorrectIndex
                                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold'
                                      : reviewChecked && reviewAnswerIdx === idx
                                        ? 'border-rose-400 bg-rose-50 text-rose-800'
                                        : reviewAnswerIdx === idx
                                          ? 'border-sky-600 bg-sky-50 text-sky-900 font-semibold'
                                          : 'border-slate-200 bg-white text-slate-800'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            {!reviewChecked ? (
                              <button
                                type="button"
                                disabled={reviewAnswerIdx === null}
                                onClick={() => handleSubmitSrsReview(activeReviewConcept)}
                                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                              >
                                ثبت مرور (+15 XP)
                              </button>
                            ) : (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-6">
                                {reviewExplanation ||
                                  activeReviewConcept.quickCheckExplanationFa}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= MODULE 4: QUESTS, SUPPORTIVE LEAGUE, DAILY & SHARE CARD ================= */}
        {activeTab === 'mastery' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-7 space-y-6">
              {/* Goal & Streak Freeze */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center gap-4">
                  <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={ringRadius}
                        stroke="#E2E8F0"
                        strokeWidth="8"
                        fill="none"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={ringRadius}
                        stroke="#059669"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringDashOffset}
                        fill="none"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                      <span className="text-base font-bold text-slate-900">
                        {dailyGoalPct}%
                      </span>
                      <span className="text-[10px] text-slate-500">هدف روزانه</span>
                    </div>
                  </div>

                  <div className="space-y-2 min-w-0">
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      هدف امروز: {dailyXp} / {dailyGoalXp} XP
                    </div>
                    <p className="text-xs text-slate-600 leading-5">
                      سطح تعهد روزانه‌ات را انتخاب کن:
                    </p>
                    <div className="flex items-center gap-1.5">
                      {([30, 50, 100] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => handleUpdateDailyGoal(g)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer border ${
                            dailyGoalXp === g
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {g} XP
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {!streakArtFailed && (
                        <img
                          src={dailyStreakImg}
                          alt="مسیر کوهستانی استمرار روزانه و قطب‌نمای پیشرفت"
                          referrerPolicy="no-referrer"
                          onError={() => setStreakArtFailed(true)}
                          className="w-12 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="flex items-center gap-1.5">
                        <Flame className="w-5 h-5 text-amber-500" />
                        <span className="text-base font-bold text-slate-900 tabular-nums">
                          {streakDays} روز پیوسته
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 tabular-nums">
                      <ShieldCheck className="w-4 h-4" />
                      {streakFreezes} محافظ
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-6">
                    اگر یک روز به برنامه نرسیدید، محافظ زنجیره بدون صفر کردن امتیاز، استریک را نگه می‌دارد.
                  </p>

                  <button
                    type="button"
                    onClick={handleUseStreakFreeze}
                    disabled={missedDaySimulated || streakFreezes <= 0}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-60 text-xs font-medium text-slate-800 cursor-pointer"
                  >
                    {missedDaySimulated
                      ? 'محافظ زنجیره فعال شد ✓'
                      : 'فعال‌سازی محافظ زنجیره'}
                  </button>
                </div>
              </div>

              {/* Supportive Weekly League */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <h2 className="font-['Lalezar',sans-serif] text-2xl text-slate-900">
                    لیگ هفتگی هم‌مسیرها
                  </h2>
                  <span className="text-xs text-slate-500">
                    {liveLeague && liveLeague.length > 0
                      ? 'رتبه‌بندی زنده سرور'
                      : 'گروه هم‌سطح نمونه'}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {leagueList.map((peer, idx) => (
                    <div
                      key={`${peer.displayName}-${idx}`}
                      className={`py-2.5 px-3 rounded-lg flex items-center justify-between text-xs sm:text-sm ${
                        peer.isCurrentUser ? 'bg-emerald-50/70 font-bold text-emerald-950' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-center font-mono font-bold text-slate-500 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span>{peer.displayName}</span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-xs text-amber-600">{peer.streakDays} روز</span>
                        <span className="font-mono font-semibold text-sky-700">
                          {peer.xp} XP
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Topic Mastery Heatmap & Concept Breakdown */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      نقشه حرارتی تسلط موضوعی و تشخیص نقاط ضعف
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      عملکرد هر ریز‌مفهوم بر اساس درصد تسلط و تعداد خطاهای اخیر
                    </p>
                  </div>
                  <span className="text-base font-bold text-emerald-700 tabular-nums">
                    میانگین {averageMastery}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {srsConcepts.map((c) => {
                    const statusLabel =
                      c.masteryPercent >= 80
                        ? 'مسلط'
                        : c.masteryPercent >= 55
                          ? 'در حال پیشرفت'
                          : 'نیازمند تمرین';
                    const cellTone =
                      c.masteryPercent >= 80
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                        : c.masteryPercent >= 55
                          ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                          : 'bg-amber-50/80 border-amber-200 text-amber-950';
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setActiveTab('mistakes');
                          setActiveReviewConceptId(c.id);
                          setReviewAnswerIdx(null);
                          setReviewChecked(false);
                          setReviewExplanation('');
                        }}
                        className={`p-3 rounded-xl border text-start space-y-1.5 cursor-pointer hover:shadow-xs transition-shadow ${cellTone}`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium opacity-80 truncate">
                            {c.regionTitleFa}
                          </span>
                          <span className="font-mono font-bold tabular-nums shrink-0">
                            {c.masteryPercent}%
                          </span>
                        </div>
                        <div className="text-xs font-bold leading-5 line-clamp-2">
                          {c.titleFa}
                        </div>
                        <div className="flex items-center justify-between text-[11px] opacity-85 tabular-nums pt-0.5">
                          <span>{statusLabel}</span>
                          <span>{c.mistakesCount} خطا</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Tehran Daily Tip & Daily Challenge */}
              {liveDaily && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-sky-700 tabular-nums">
                        نکته و چالش امروز · {liveDaily.tehranDate}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {liveDaily.tipOfTheDay.titleFa}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                      +{liveDaily.dailyChallenge.xpBonus} XP جایزه روزانه
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-6">
                    {liveDaily.tipOfTheDay.tipFa}
                  </p>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="text-xs font-semibold text-slate-900">
                      چالش امروز: {liveDaily.dailyChallenge.questionFa}
                    </div>
                    <CodeBlock
                      code={liveDaily.dailyChallenge.codeSnippet}
                      language={liveDaily.dailyChallenge.codeLanguage}
                      label="Daily Challenge"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {liveDaily.dailyChallenge.optionsFa.map((opt, idx) => {
                        const isPicked = dailyChoiceIdx === idx;
                        const isCorrectOpt = idx === liveDaily.dailyChallenge.correctIndex;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={dailySubmitted}
                            onClick={() => setDailyChoiceIdx(idx)}
                            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-start text-xs leading-5 cursor-pointer ${
                              dailySubmitted && isCorrectOpt
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold'
                                : dailySubmitted && isPicked && !isCorrectOpt
                                  ? 'border-rose-400 bg-rose-50 text-rose-900'
                                  : isPicked
                                    ? 'border-sky-600 bg-sky-50 text-sky-900 font-semibold'
                                    : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {!dailySubmitted ? (
                      <button
                        type="button"
                        disabled={dailyChoiceIdx === null}
                        onClick={async () => {
                          if (dailyChoiceIdx === null) return;
                          if (connectedUser) {
                            try {
                              const res = await codelandApi.submitDailyChallenge({
                                userId: connectedUser.userId,
                                selectedIndex: dailyChoiceIdx,
                              });
                              setDailySubmitted(true);
                              setDailyFeedback(res.explanationFa);
                              hydrateUserFromServer(res.user);
                              return;
                            } catch (err) {
                              setServerError(
                                err instanceof Error
                                  ? `خطا در ثبت چالش روزانه: ${err.message}`
                                  : 'خطا در ارتباط با سرور'
                              );
                            }
                          }

                          setDailySubmitted(true);
                          setDailyFeedback(liveDaily.dailyChallenge.explanationFa);
                          const isOk =
                            dailyChoiceIdx === liveDaily.dailyChallenge.correctIndex;
                          if (isOk) {
                            setDailyXp((xp) => xp + liveDaily.dailyChallenge.xpBonus);
                            setTotalXp((xp) => xp + liveDaily.dailyChallenge.xpBonus);
                          }
                          fireMatomoEvent({
                            category: 'DailyChallenge',
                            action: isOk ? 'solved' : 'attempted',
                            name: liveDaily.dailyChallenge.id,
                            value: isOk ? liveDaily.dailyChallenge.xpBonus : 0,
                            screenPath: '/preview/daily-challenge',
                          });
                        }}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        ثبت پاسخ چالش امروز
                      </button>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-6">
                        {dailyFeedback || liveDaily.dailyChallenge.explanationFa}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Right: Shareable Branded Code Card */}
            <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div>
                  <h2 className="font-['Lalezar',sans-serif] text-2xl text-slate-900 text-balance">
                    کارت دستاورد قابل اشتراک‌گذاری
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-6">
                    موفقیتت را با دوستانت به اشتراک بگذار تا انگیزه مسیر جمعی بیشتر شود.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      شناسه صفحه روی کارت
                    </label>
                    <input
                      dir="ltr"
                      value={shareHandle}
                      onChange={(e) => setShareHandle(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      رنگ کارت
                    </label>
                    <div className="flex items-center gap-2">
                      {(['sky', 'emerald', 'amber'] as const).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setShareAccent(c)}
                          className={`min-h-[40px] flex-1 rounded-xl border text-xs font-mono cursor-pointer ${
                            shareAccent === c
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-2xl bg-[#0F172A] border-2 ${shareAccentClasses.ring} p-5 text-slate-100 space-y-4`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-['Lalezar',sans-serif] text-lg text-white">
                      سرزمین کد · CodeLand
                    </span>
                    <span
                      dir="ltr"
                      className={`font-mono font-semibold ${shareAccentClasses.text}`}
                    >
                      {shareHandle || '@codeland'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs text-slate-400">دستاورد امروز در یادگیری</div>
                    <div className="text-base font-bold text-white">{activeLesson.titleFa}</div>
                  </div>

                  <pre
                    dir="ltr"
                    className="p-3.5 rounded-xl bg-[#020617] border border-slate-800 font-mono text-xs text-slate-200 overflow-x-auto leading-6"
                  >
                    {activeLesson.exampleCode}
                  </pre>

                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${shareAccentClasses.bar}`}
                      style={{ width: `${averageMastery}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
                    <span>زنجیره: {streakDays} روز</span>
                    <span>تسلط: {averageMastery}%</span>
                    <span className={shareAccentClasses.text}>
                      {connectedUser ? totalXp : dailyXp} XP
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const xpShown = connectedUser ? totalXp : dailyXp;
                    const summaryText = `سرزمین کد (${shareHandle || '@codeland'}) · ${activeLesson.titleFa} · ${xpShown} XP · تسلط ${averageMastery}%`;
                    if (connectedUser) {
                      void codelandApi
                        .trackShare({
                          userId: connectedUser.userId,
                          cardType: 'tip',
                          referenceId: activeLesson.id,
                        })
                        .catch(() => {});
                    } else {
                      fireMatomoEvent({
                        category: 'Share',
                        action: 'card_copied',
                        name: activeLesson.id,
                        screenPath: '/preview/share',
                      });
                    }
                    try {
                      await navigator.clipboard.writeText(summaryText);
                    } catch {
                      // ignore clipboard sandbox restriction
                    }
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 1800);
                  }}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 text-white text-sm font-bold cursor-pointer flex items-center justify-center gap-2"
                >
                  {shareCopied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  <span>
                    {shareCopied ? 'کپشن کارت کپی شد ✓' : 'کپی و اشتراک‌گذاری دستاورد'}
                  </span>
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>سرزمین کد · مسیر یادگیری تعاملی برنامه‌نویسی</span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/api/v1/learning/export"
              download="CodeLand-Curriculum-And-Learning-Export.txt"
              className="hover:text-slate-900 transition-colors"
            >
              دانلود خروجی برنامه درسی (.txt)
            </a>
            <button
              type="button"
              onClick={handleResetLocalPreview}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              {connectedUser ? 'خروج از حساب' : 'ریست پیش‌نمایش'}
            </button>
            <button
              type="button"
              onClick={onSwitchToDocs}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              مستندات API
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
