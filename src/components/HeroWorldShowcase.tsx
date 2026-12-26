import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Film,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import heroWorldImg from '../assets/images/hero_codeland_world_1796115888907.jpg';
import { RegionEmblem, getRegionTheme } from './RegionEmblem';
import { PromoTeaserStage } from './PromoTeaserPlayer';

export interface AtlasRegionItem {
  regionId: string;
  unitNumber: number;
  titleFa: string;
  subtitleFa: string;
  completedCount: number;
  totalCount: number;
}

interface HeroWorldShowcaseProps {
  regions: AtlasRegionItem[];
  completedTotal: number;
  levelsTotal: number;
  sparkSolved: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSolveInstantSpark: () => void;
  onStartKotlinPath: () => void;
  onStartJourney: () => void;
  onJumpToRegion: (regionId: string) => void;
  onOpenPlayground: () => void;
}

const SPARK_TRACKS = {
  kotlin: {
    title: 'Kotlin اندروید',
    prompt: 'در کاتلین کدام خط یک مقدار ثابت و امن برای امتیاز کاربر می‌سازد؟',
    options: [
      { label: 'val xp = 10', correct: true },
      { label: 'var xp = 10', correct: false },
      { label: 'let xp = 10', correct: false },
    ],
    successMsg:
      'دقیق زدی! در Kotlin و Jetpack Compose برای مقادیر ثابت از val استفاده می‌کنیم (+10 XP).',
    errorMsg:
      'نزدیک بود! var متغیر قابل تغییر است و let دستور کاتلین نیست؛ برای مقدار ثابت از val استفاده کن.',
  },
  html: {
    title: 'HTML وب',
    prompt: 'کدام خط کد، تیتر اصلی صفحه را با عنوان «سرزمین کد» می‌سازد؟',
    options: [
      { label: '<h1>سرزمین کد</h1>', correct: true },
      { label: '<p>سرزمین کد</p>', correct: false },
      { label: '<div>سرزمین کد</div>', correct: false },
    ],
    successMsg: 'دقیق زدی! تگ <h1> مهم‌ترین تیتر صفحه است و +10 XP به حسابت اضافه شد.',
    errorMsg:
      'نزدیک بود! <p> برای پاراگراف و <div> برای کادر عمومی است؛ برای تیتر اصلی از <h1> استفاده می‌کنیم.',
  },
} as const;

export const HeroWorldShowcase: React.FC<HeroWorldShowcaseProps> = ({
  regions,
  completedTotal,
  levelsTotal,
  sparkSolved,
  soundEnabled,
  onToggleSound,
  onSolveInstantSpark,
  onStartKotlinPath,
  onStartJourney,
  onJumpToRegion,
  onOpenPlayground,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [stageMode, setStageMode] = useState<'teaser' | 'map'>('teaser');
  const [teaserExpanded, setTeaserExpanded] = useState(false);
  const [sparkTrack, setSparkTrack] = useState<'kotlin' | 'html'>('kotlin');
  const [pickedIdx, setPickedIdx] = useState<number | null>(sparkSolved ? 0 : null);

  const activeSpark = SPARK_TRACKS[sparkTrack];
  const isCorrect = pickedIdx !== null && activeSpark.options[pickedIdx]?.correct;

  const handlePickSpark = (idx: number) => {
    setPickedIdx(idx);
    if (activeSpark.options[idx]?.correct && !sparkSolved) {
      onSolveInstantSpark();
    }
  };

  return (
    <section className="space-y-5">
      {/* Expanded Full-Width Cinema Mode (When User Clicks Expand) */}
      {teaserExpanded ? (
        <PromoTeaserStage
          mode="expanded"
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onStartKotlinPath={onStartKotlinPath}
          onStartJourney={onStartJourney}
          onToggleExpand={() => setTeaserExpanded(false)}
        />
      ) : (
        /* Unified First-Look Showstopper Split Stage */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Right (RTL Start): Bold Editorial Copy + Instant 10s Interactive Spark */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold text-emerald-700">
                اپلیکیشن اندروید (Kotlin · Jetpack Compose) و مسیر تعاملی فارسی
              </div>
              <h1 className="font-['Lalezar',sans-serif] text-4xl sm:text-5xl text-slate-900 leading-[1.15] text-balance">
                کد زدن رو حفظ نکن. با بازی فتحش کن!
              </h1>
              <p className="text-sm sm:text-base leading-7 text-slate-600 max-w-[50ch]">
                در ۶ سرزمین از Kotlin و اندروید تا HTML، CSS، JavaScript، React و Git — با تمرین‌های ۵ دقیقه‌ای، اجرای زنده کد و بازیابی هوشمند اشتباهات.
              </p>
            </div>

            {/* 10-Second Instant Interactive Spark */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900">
                  اولین کد را همین الان تست کن:
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/80">
                    {(['kotlin', 'html'] as const).map((track) => (
                      <button
                        key={track}
                        type="button"
                        onClick={() => {
                          setSparkTrack(track);
                          setPickedIdx(null);
                        }}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          sparkTrack === track
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {SPARK_TRACKS[track].title}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    +10 XP
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600">{activeSpark.prompt}</p>

              <div dir="ltr" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {activeSpark.options.map((opt, idx) => {
                  const selected = pickedIdx === idx;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handlePickSpark(idx)}
                      className={`min-h-[42px] px-2.5 py-2 rounded-xl border font-mono text-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                        selected
                          ? opt.correct
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold'
                            : 'bg-rose-50 border-rose-400 text-rose-900'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {selected && opt.correct && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                      {selected && !opt.correct && (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {pickedIdx !== null && (
                <div
                  className={`text-xs leading-5 ${
                    isCorrect ? 'text-emerald-800 font-medium' : 'text-rose-800'
                  }`}
                >
                  {isCorrect ? activeSpark.successMsg : activeSpark.errorMsg}
                </div>
              )}
            </div>

            {/* Clean Single-Primary + Secondary CTA Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartKotlinPath}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 border-b-4 border-emerald-700 text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" />
                <span>شروع مسیر کاتلین و اندروید</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTeaserExpanded(true)}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Film className="w-4 h-4 text-emerald-600" />
                <span>تماشای تیزر تمام‌صفحه</span>
              </button>
              <button
                type="button"
                onClick={onOpenPlayground}
                className="min-h-[40px] px-2 py-2 text-slate-600 hover:text-slate-900 hover:underline underline-offset-4 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                <span>آزمایشگاه آزاد کد</span>
              </button>
            </div>
          </div>

          {/* Left (RTL End): Live Obsidian Showcase (Animated Android Teaser OR 6-Island World Map) */}
          <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-r border-slate-200 bg-[#0B1220] flex flex-col">
            {stageMode === 'teaser' ? (
              <PromoTeaserStage
                mode="embedded"
                soundEnabled={soundEnabled}
                onToggleSound={onToggleSound}
                onStartKotlinPath={onStartKotlinPath}
                onToggleExpand={() => setTeaserExpanded(true)}
                onSwitchToMap={() => setStageMode('map')}
              />
            ) : (
              <div className="relative flex-1 min-h-[470px] flex flex-col justify-between">
                <div className="relative z-20 flex items-center justify-between gap-2 px-4 sm:px-6 pt-4">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/75 backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={() => setStageMode('teaser')}
                      className="px-3 py-1 rounded-lg text-slate-200 hover:text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      تیزر زنده اندروید
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      نقشه ۶ جزیره
                    </button>
                  </div>
                </div>

                {!imgFailed ? (
                  <img
                    src={heroWorldImg}
                    alt="نقشه ۶ جزیره سرزمین کد شامل جزیره HTML، دشت CSS، دره کاتلین، کوهستان جاوااسکریپت، جنگل ری‌اکت و بندر گیت"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-6 text-center gap-3">
                    <Compass className="w-10 h-10 text-emerald-400" />
                    <div className="font-['Lalezar',sans-serif] text-2xl text-white">
                      مجمع‌الجزایر سرزمین کد
                    </div>
                  </div>
                )}

                <div className="relative z-10 mt-auto p-6 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent text-white flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="text-xs text-emerald-300 font-semibold">
                      نقشه ۶ سرزمین کد
                    </div>
                    <div className="text-base font-bold mt-0.5 tabular-nums">
                      {completedTotal} از {levelsTotal} مرحله فتح شده
                    </div>
                  </div>
                  <div className="text-xs text-slate-200 tabular-nums">
                    ۷۲ تمرین تعاملی · ۱۲۰ پرسش
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6-Territory Interactive Atlas Strip */}
      <div
        id="world-map"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
      >
        {regions.map((region) => {
          const theme = getRegionTheme(region.regionId);
          const pct =
            region.totalCount > 0
              ? Math.round((region.completedCount / region.totalCount) * 100)
              : 0;
          const shortTitle = region.titleFa.split('·')[0].trim();

          return (
            <button
              key={region.regionId}
              type="button"
              onClick={() => onJumpToRegion(region.regionId)}
              className="group bg-white hover:bg-slate-50 hover:-translate-y-0.5 rounded-xl border border-slate-200 overflow-hidden text-start transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className={`h-1 w-full ${theme.progressBar}`} />
              <div className="p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <RegionEmblem regionId={region.regionId} size={34} />
                  <span className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums">
                    {region.completedCount}/{region.totalCount}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                    {shortTitle}
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${theme.progressBar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
