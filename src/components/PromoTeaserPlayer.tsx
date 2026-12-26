import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { Mascot } from './Mascot';
import { RegionEmblem } from './RegionEmblem';
import {
  playCelebrationFanfare,
  playSuccessChime,
  playTapSound,
} from '../utils/soundEffects';
import heroWorldImg from '../assets/images/hero_codeland_world_1796115888907.jpg';
import mistakeForgeImg from '../assets/images/feature_mistake_forge_1796115889364.jpg';
import dailyStreakImg from '../assets/images/feature_daily_streak_1796115890111.jpg';

export interface TeaserAct {
  id: number;
  startSec: number;
  endSec: number;
  shortLabel: string;
  kickerFa: string;
  headlineFa: string;
  bodyFa: string;
}

export const TEASER_TOTAL_SEC = 25;

export const TEASER_ACTS: TeaserAct[] = [
  {
    id: 0,
    startSec: 0,
    endSec: 5,
    shortLabel: '۱. شروع',
    kickerFa: 'اپلیکیشن اندروید سرزمین کد · Kotlin و Compose',
    headlineFa: 'کد زدن رو حفظ نکن. بازیش کن!',
    bodyFa:
      'با اپلیکیشن بومی اندروید سرزمین کد، برنامه‌نویسی از همان دقیقه اول به یک تجربه تعاملی، کوتاه و جذاب تبدیل می‌شود.',
  },
  {
    id: 1,
    startSec: 5,
    endSec: 10,
    shortLabel: '۲. ۶ سرزمین',
    kickerFa: 'مسیر پلکانی از آسان به چالشی',
    headlineFa: 'از دره کاتلین تا React و Git',
    bodyFa:
      '۶ سرزمین مهارتی با ۲۴ مرحله و ۷۲ تمرین تعاملی؛ هر قدم مسیر پیش‌نیاز و دفترچه راهنمای فارسی خودش را دارد.',
  },
  {
    id: 2,
    startSec: 10,
    endSec: 15,
    shortLabel: '۳. تمرین زنده',
    kickerFa: 'آموزش عملی Kotlin و Jetpack Compose',
    headlineFa: 'روزی ۵ دقیقه کد بزن و خروجی رو ببین',
    bodyFa:
      'پیش‌بینی خروجی، شکار باگ، تکمیل کد و مرتب‌سازی خطوط کاتلین روی موبایل با بازخورد فوری و پاداش XP.',
  },
  {
    id: 3,
    startSec: 15,
    endSec: 20,
    shortLabel: '۴. ترمیم و استریک',
    kickerFa: 'یادگیری بدون قفل‌شدن و جریمه',
    headlineFa: 'هر خطا توضیح داره و مسیرت متوقف نمی‌شه',
    bodyFa:
      'آهنگرخانه اشتباهات دلیل دقیق خطا را نشان می‌دهد و با مرور هوشمند SRS و سپر استریک تهران همراهت می‌ماند.',
  },
  {
    id: 4,
    startSec: 20,
    endSec: 25,
    shortLabel: '۵. شروع سفر',
    kickerFa: 'آماده برای اندروید، کافه‌بازار، مایکت و وب',
    headlineFa: 'سرزمین کد؛ همراه جیبی برنامه‌نویسی تو',
    bodyFa:
      'همین حالا اولین درس کاتلین و اندروید را امتحان کن یا مسیر کامل ۶ سرزمین را آغاز کن.',
  },
];

const ANDROID_TRAIL_NODES = [
  { id: 'kotlin_valley', title: 'دره کاتلین · val و var', status: 'done' as const },
  { id: 'kotlin_null', title: 'ایمنی Null و عملگر Elvis', status: 'done' as const },
  { id: 'kotlin_compose', title: 'Jetpack Compose · UI اندروید', status: 'active' as const },
  { id: 'react_forest', title: 'جنگل React و کامپوننت‌ها', status: 'next' as const },
];

interface PromoTeaserStageProps {
  mode: 'embedded' | 'expanded';
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartKotlinPath: () => void;
  onStartJourney?: () => void;
  onToggleExpand?: () => void;
  onSwitchToMap?: () => void;
}

export const PromoTeaserStage: React.FC<PromoTeaserStageProps> = ({
  mode,
  soundEnabled,
  onToggleSound,
  onStartKotlinPath,
  onStartJourney,
  onToggleExpand,
  onSwitchToMap,
}) => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [forgeImgFailed, setForgeImgFailed] = useState(false);
  const [streakImgFailed, setStreakImgFailed] = useState(false);
  const [userInteractedForAudio, setUserInteractedForAudio] = useState(false);

  const prevActRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    if (mq.matches) setIsPlaying(false);
  }, []);

  const currentAct = useMemo(() => {
    return (
      TEASER_ACTS.find((a) => elapsedSec >= a.startSec && elapsedSec < a.endSec) ||
      TEASER_ACTS[TEASER_ACTS.length - 1]
    );
  }, [elapsedSec]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = Number((prev + 0.1).toFixed(1));
        if (next >= TEASER_TOTAL_SEC) {
          // Loop cleanly back to start in embedded showcase; pause on CTA in expanded cinema
          if (mode === 'embedded') {
            return 0;
          }
          setIsPlaying(false);
          return TEASER_TOTAL_SEC;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [isPlaying, mode]);

  useEffect(() => {
    if (prevActRef.current !== currentAct.id) {
      prevActRef.current = currentAct.id;
      if (userInteractedForAudio && soundEnabled) {
        if (currentAct.id === 2 || currentAct.id === 3) {
          playSuccessChime(true, currentAct.id);
        } else if (currentAct.id === 4) {
          playCelebrationFanfare(true);
        } else {
          playTapSound(true);
        }
      }
    }
  }, [currentAct.id, soundEnabled, userInteractedForAudio]);

  const handleTogglePlay = () => {
    setUserInteractedForAudio(true);
    playTapSound(soundEnabled);
    if (elapsedSec >= TEASER_TOTAL_SEC) {
      setElapsedSec(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((v) => !v);
  };

  const handleRestart = () => {
    setUserInteractedForAudio(true);
    playTapSound(soundEnabled);
    setElapsedSec(0);
    setIsPlaying(true);
  };

  const handleJumpAct = (act: TeaserAct) => {
    setUserInteractedForAudio(true);
    playTapSound(soundEnabled);
    setElapsedSec(act.startSec);
    setIsPlaying(true);
  };

  const actLocalSec = Math.max(0, elapsedSec - currentAct.startSec);
  const drillPicked = currentAct.id === 2 && actLocalSec >= 1.5;
  const composePreviewReady = currentAct.id === 2 && actLocalSec >= 2.4;
  const forgeRepaired = currentAct.id === 3 && actLocalSec >= 1.9;
  const formattedClock = `۰۰:${String(Math.floor(elapsedSec)).padStart(2, '0')} / ۰۰:${TEASER_TOTAL_SEC}`;

  const phoneBlock = (
    <motion.div
      animate={
        prefersReducedMotion
          ? {}
          : currentAct.id === 4
            ? { y: [0, -5, 0] }
            : { y: 0 }
      }
      transition={{ duration: 2.4, repeat: currentAct.id === 4 ? Infinity : 0, ease: 'easeInOut' }}
      className={`w-full ${
        mode === 'embedded' ? 'max-w-[300px]' : 'max-w-[335px]'
      } rounded-[32px] border-[4px] border-slate-700/90 bg-slate-900 p-2.5 shadow-2xl mx-auto`}
    >
      {/* Android Status Bar */}
      <div className="flex items-center justify-between px-3 pb-2 text-[10px] text-slate-400">
        <span className="font-mono tabular-nums">۱۲:۳۰</span>
        <span className="w-2.5 h-2.5 rounded-full bg-slate-950 border border-slate-800" aria-hidden="true" />
        <span className="font-mono text-emerald-400">Android · Kotlin</span>
      </div>

      {/* Android App Screen */}
      <div
        className={`rounded-[22px] bg-[#111827] border border-slate-800 ${
          mode === 'embedded' ? 'min-h-[305px]' : 'min-h-[345px]'
        } p-3.5 flex flex-col justify-between overflow-hidden`}
      >
        {/* Top App Bar Inside Phone */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <RegionEmblem regionId="kotlin_valley" size={22} />
            <span className="text-xs font-bold text-white">سرزمین کد</span>
          </div>
          <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums">
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Flame className="w-3.5 h-3.5" />
              <span>۷</span>
            </span>
            <span className="inline-flex items-center gap-1 text-rose-400">
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>۵</span>
            </span>
          </div>
        </div>

        {/* Dynamic Act Scene Inside Android Screen */}
        <div className="flex-1 flex flex-col justify-center py-2.5">
          <AnimatePresence mode="wait">
            {currentAct.id === 0 && (
              <motion.div
                key="phone-0"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.32 }}
                className="flex flex-col items-center text-center gap-3"
              >
                <Mascot mood="celebrating" size={78} />
                <div className="space-y-1">
                  <div className="font-['Lalezar',sans-serif] text-xl text-white">
                    کد زدن رو بازی کن!
                  </div>
                  <p className="text-[11px] text-slate-300 leading-5">
                    آموزش تعاملی کاتلین و جت‌پک کامپوز روی موبایل
                  </p>
                </div>
                <div
                  dir="ltr"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 font-mono text-[11px] text-emerald-400 text-left"
                >
                  fun main() = println(&quot;سلام سرزمین کد!&quot;)
                </div>
              </motion.div>
            )}

            {currentAct.id === 1 && (
              <motion.div
                key="phone-1"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: 0.32 }}
                className="space-y-2"
              >
                <div className="text-[11px] font-bold text-slate-200 mb-1">
                  نقشه مسیر در اندروید
                </div>
                {ANDROID_TRAIL_NODES.map((node, idx) => (
                  <motion.div
                    key={node.id}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.08, duration: 0.25 }}
                    className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                      node.status === 'active'
                        ? 'bg-emerald-950/75 border-emerald-500/70'
                        : node.status === 'done'
                          ? 'bg-slate-900 border-slate-700/80'
                          : 'bg-slate-900/50 border-slate-800/80 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <RegionEmblem
                        regionId={node.id === 'react_forest' ? 'react_forest' : 'kotlin_valley'}
                        size={20}
                      />
                      <span className="text-[11px] font-semibold text-slate-100 truncate">
                        {node.title}
                      </span>
                    </div>
                    {node.status === 'done' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    {node.status === 'active' && (
                      <span className="text-[10px] font-bold text-emerald-300 shrink-0">
                        گام فعلی
                      </span>
                    )}
                  </motion.div>
                ))}
              </motion.div>
            )}

            {currentAct.id === 2 && (
              <motion.div
                key="phone-2"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: 0.32 }}
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-sky-400 font-semibold">تمرین Jetpack Compose</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">
                    {drillPicked ? '+15 XP · کمبو ×۳' : 'تکمیل کد'}
                  </span>
                </div>

                <div
                  dir="ltr"
                  className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 font-mono text-[11px] leading-5 text-slate-100"
                >
                  <div className="text-slate-400">@Composable</div>
                  <div>
                    <span className="text-sky-400">fun</span>{' '}
                    <span className="text-amber-300">GoalCard</span>() {'{'}
                  </div>
                  <div className="pl-3">
                    <span
                      className={`font-bold ${
                        drillPicked ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {drillPicked ? 'val' : '___'}
                    </span>{' '}
                    xp = <span className="text-sky-300">15</span>
                  </div>
                  <div className="pl-3 text-slate-300">
                    Text(<span className="text-emerald-300">&quot;+$xp XP&quot;</span>)
                  </div>
                  <div>{'}'}</div>
                </div>

                <div dir="ltr" className="grid grid-cols-2 gap-2">
                  <div
                    className={`py-1.5 rounded-xl border text-center font-mono text-xs font-bold transition-colors ${
                      drillPicked
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-200'
                    }`}
                  >
                    val
                  </div>
                  <div className="py-1.5 rounded-xl border border-slate-800 bg-slate-900 text-center font-mono text-xs text-slate-400">
                    var
                  </div>
                </div>

                {composePreviewReady && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl bg-emerald-950/75 border border-emerald-500/60 px-2.5 py-1.5 flex items-center justify-between text-[11px]"
                  >
                    <span className="font-semibold text-emerald-200">خروجی آماده شد</span>
                    <span className="font-mono font-bold text-emerald-400">+15 XP</span>
                  </motion.div>
                )}
              </motion.div>
            )}

            {currentAct.id === 3 && (
              <motion.div
                key="phone-3"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: 0.32 }}
                className="space-y-2.5"
              >
                <div
                  className={`rounded-xl p-3 border transition-colors ${
                    forgeRepaired
                      ? 'bg-emerald-950/65 border-emerald-500/70'
                      : 'bg-rose-950/55 border-rose-500/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-amber-400" />
                      <span className={forgeRepaired ? 'text-emerald-300' : 'text-rose-300'}>
                        {forgeRepaired ? 'خطا ترمیم شد!' : 'تله تغییرپذیری var'}
                      </span>
                    </span>
                    <span className="text-rose-300 font-mono tabular-nums">
                      {forgeRepaired ? '+۱ قلب' : 'بررسی'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-5 mt-1.5">
                    {forgeRepaired
                      ? 'تفاوت val و var در حافظه مرور SRS با بازه ۳ روزه ثبت شد.'
                      : 'برای مقادیر ثابت در کاتلین همیشه val را انتخاب کن.'}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <div>
                      <div className="text-[11px] font-bold text-white tabular-nums">
                        ۷ روز استریک تهران
                      </div>
                      <div className="text-[10px] text-slate-400">محافظ استریک فعال</div>
                    </div>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                </div>
              </motion.div>
            )}

            {currentAct.id === 4 && (
              <motion.div
                key="phone-4"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: 0.32 }}
                className="flex flex-col items-center text-center gap-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <div className="font-['Lalezar',sans-serif] text-2xl text-white">
                    سرزمین کد اندروید
                  </div>
                  <p className="text-[11px] text-slate-300 leading-5">
                    کیت کلاینت کاتلین + سرور زنده آماده استفاده و انتشار است
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartKotlinPath}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span>ورود به دره کاتلین</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="pt-1.5 flex justify-center">
          <span className="w-20 h-1 rounded-full bg-slate-700" aria-hidden="true" />
        </div>
      </div>
    </motion.div>
  );

  return (
    <div
      className={`relative bg-[#0B1220] text-white flex flex-col justify-between overflow-hidden ${
        mode === 'expanded'
          ? 'rounded-2xl border border-slate-800'
          : 'h-full min-h-[470px]'
      }`}
    >
      {/* Atmospheric Backdrop Artwork */}
      <div className="absolute inset-0 pointer-events-none">
        {currentAct.id === 1 && !heroImgFailed && (
          <motion.img
            key="bg-hero"
            src={heroWorldImg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 0.22, scale: 1 }}
            transition={{ duration: 1.0 }}
            className="w-full h-full object-cover"
          />
        )}
        {currentAct.id === 3 && !forgeImgFailed && (
          <motion.img
            key="bg-forge"
            src={mistakeForgeImg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setForgeImgFailed(true)}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 0.2, scale: 1 }}
            transition={{ duration: 0.9 }}
            className="w-full h-full object-cover"
          />
        )}
        {currentAct.id === 4 && !streakImgFailed && (
          <motion.img
            key="bg-streak"
            src={dailyStreakImg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setStreakImgFailed(true)}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 0.2, scale: 1 }}
            transition={{ duration: 0.9 }}
            className="w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 25% 20%, rgba(16, 185, 129, 0.14), transparent 55%), linear-gradient(to top, #0B1220 10%, rgba(11,18,32,0.82) 55%, rgba(11,18,32,0.72) 100%)',
          }}
        />
      </div>

      {/* Top Overlay Controls */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 sm:px-6 pt-4">
        {mode === 'embedded' && onSwitchToMap ? (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/10 backdrop-blur-sm">
            <button
              type="button"
              className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              تیزر زنده اندروید
            </button>
            <button
              type="button"
              onClick={onSwitchToMap}
              className="px-3 py-1 rounded-lg text-slate-200 hover:text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              نقشه ۶ جزیره
            </button>
          </div>
        ) : (
          <div className="text-xs font-semibold text-emerald-400">
            تیزر رسمی · نسخه اندروید و کاتلین
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setUserInteractedForAudio(true);
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'قطع صدای تیزر' : 'روشن کردن صدای تیزر'}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-xs cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'صدا' : 'بی‌صدا'}</span>
          </button>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={mode === 'expanded' ? 'کوچک کردن تیزر' : 'نمایش تمام‌عرض تیزر'}
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-xs cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {mode === 'expanded' ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>بستن نما</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">بزرگ‌نمایی</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Content Stage */}
      {mode === 'expanded' ? (
        <div className="relative z-10 px-6 sm:px-10 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentAct.id}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="space-y-3"
              >
                <div className="text-xs sm:text-sm font-semibold text-sky-400">
                  {currentAct.kickerFa}
                </div>
                <h2 className="font-['Lalezar',sans-serif] text-3xl sm:text-5xl text-white leading-[1.18] text-balance">
                  {currentAct.headlineFa}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-7 max-w-[46ch]">
                  {currentAct.bodyFa}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartKotlinPath}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-slate-950 text-sm font-bold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>شروع مسیر کاتلین و اندروید</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              {onStartJourney && (
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/70 hover:bg-slate-800 text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  شروع از مرحله اول
                </button>
              )}
            </div>
          </div>
          <div className="lg:col-span-6">{phoneBlock}</div>
        </div>
      ) : (
        <div className="relative z-10 px-5 py-4 flex flex-col items-center justify-center gap-3">
          {phoneBlock}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentAct.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="text-center max-w-sm"
            >
              <div className="text-xs sm:text-sm font-bold text-white">
                {currentAct.headlineFa}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                {currentAct.kickerFa}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Compact Video Scrub & Transport Bar */}
      <div className="relative z-20 px-4 sm:px-6 pb-4 pt-2.5 border-t border-slate-800/80 bg-[#080D18]/85 space-y-2.5">
        <div className="grid grid-cols-5 gap-1.5">
          {TEASER_ACTS.map((act) => {
            const actDuration = act.endSec - act.startSec;
            const actProgress =
              elapsedSec >= act.endSec
                ? 1
                : elapsedSec <= act.startSec
                  ? 0
                  : (elapsedSec - act.startSec) / actDuration;
            const isCurrent = currentAct.id === act.id;

            return (
              <button
                key={act.id}
                type="button"
                onClick={() => handleJumpAct(act)}
                className="text-start group cursor-pointer space-y-1 py-0.5"
              >
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full w-full origin-right transition-transform duration-100 ${
                      isCurrent ? 'bg-emerald-400' : 'bg-emerald-600'
                    }`}
                    style={{ transform: `scaleX(${actProgress})` }}
                  />
                </div>
                <div
                  className={`text-[10px] sm:text-[11px] font-medium truncate transition-colors ${
                    isCurrent ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {act.shortLabel}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="min-h-[32px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>
                {isPlaying
                  ? 'توقف'
                  : elapsedSec >= TEASER_TOTAL_SEC
                    ? 'پخش دوباره'
                    : 'پخش'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[32px] px-2.5 py-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>از اول</span>
            </button>
          </div>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {formattedClock}
          </span>
        </div>
      </div>
    </div>
  );
};
