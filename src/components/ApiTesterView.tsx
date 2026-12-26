import React, { useEffect, useState } from 'react';
import { Award, Flame, Play, ShieldCheck, UserPlus, Zap } from 'lucide-react';
import type {
  AppLanguage,
  CurriculumBundle,
  IapSku,
  IapStore,
} from '../shared/codelandTypes';
import { codelandApi, setAuthToken, type DailyResponse, type UserWithRank } from '../api/codelandClient';
import { CodeBlock } from './CodeBlock';

interface ApiTesterViewProps {
  curriculum: CurriculumBundle;
  lang: AppLanguage;
  onStatsChanged: () => Promise<void>;
}

export const ApiTesterView: React.FC<ApiTesterViewProps> = ({
  curriculum,
  lang,
  onStatsChanged,
}) => {
  const [deviceId, setDeviceId] = useState('android_pixel_demo_01');
  const [displayName, setDisplayName] = useState('سارا محمدی');
  const [activeUser, setActiveUser] = useState<UserWithRank | null>(null);
  const [daily, setDaily] = useState<DailyResponse | null>(null);
  const [selectedLevelId, setSelectedLevelId] = useState('html_lvl_1');
  const [selectedStore, setSelectedStore] = useState<IapStore>('cafebazaar');
  const [selectedSku, setSelectedSku] = useState<IapSku>('premium_regions_pack');
  const [purchaseToken, setPurchaseToken] = useState('bazaar_sandbox_token_987654');
  const [lastApiLog, setLastApiLog] = useState<{
    endpoint: string;
    payload: unknown;
    response: unknown;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const allLevels = curriculum.regions.flatMap((r) => r.levels);

  const loadInitialSession = async () => {
    try {
      const dailyRes = await codelandApi.getDaily();
      setDaily(dailyRes);
    } catch {
      // handled on action
    }
  };

  useEffect(() => {
    loadInitialSession();
  }, []);

  const handleCreateOrResumeSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await codelandApi.createSession(deviceId, displayName);
      setAuthToken(res.token);
      setActiveUser(res.user);
      const dailyRes = await codelandApi.getDaily();
      setDaily(dailyRes);
      setLastApiLog({
        endpoint: 'POST /api/v1/users/session',
        payload: { deviceId, displayName },
        response: res,
      });
      await onStatsChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateLevelPass = async (perfect: boolean) => {
    if (!activeUser) return;
    const lvl = allLevels.find((l) => l.id === selectedLevelId);
    if (!lvl) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const answers = lvl.questions.map((q, idx) =>
        perfect || idx < 4 ? q.correctIndex : ((q.correctIndex + 1) % 4)
      );
      const res = await codelandApi.completeLevel({
        userId: activeUser.userId,
        levelId: lvl.id,
        answers,
        usedHint: false,
      });
      setActiveUser(res.user as UserWithRank);
      setLastApiLog({
        endpoint: 'POST /api/v1/progress/complete-level',
        payload: { userId: activeUser.userId, levelId: lvl.id, answers },
        response: res,
      });
      await onStatsChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to complete level');
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateDailyChallenge = async () => {
    if (!activeUser || !daily) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const payload = {
        userId: activeUser.userId,
        selectedIndex: daily.dailyChallenge.correctIndex,
      };
      const res = await codelandApi.submitDailyChallenge(payload);
      setActiveUser(res.user as UserWithRank);
      const refreshedDaily = await codelandApi.getDaily();
      setDaily(refreshedDaily);
      setLastApiLog({
        endpoint: 'POST /api/v1/progress/daily-challenge',
        payload,
        response: res,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Daily challenge failed');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyIap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const payload = {
        userId: activeUser.userId,
        store: selectedStore,
        sku: selectedSku,
        purchaseToken,
      };
      const res = await codelandApi.verifyIap(payload);
      setActiveUser(res.user as UserWithRank);
      setLastApiLog({
        endpoint: 'POST /api/v1/iap/verify',
        payload,
        response: res,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Session Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <form onSubmit={handleCreateOrResumeSession} className="flex flex-wrap items-end gap-3 flex-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {lang === 'fa' ? 'شناسه دستگاه (Device ID)' : 'Device ID'}
              </label>
              <input
                dir="ltr"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono w-56"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {lang === 'fa' ? 'نام کاربر' : 'Display Name'}
              </label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs w-44"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'ایجاد / بازیابی نشست' : 'Start Session'}</span>
            </button>
          </form>

          {activeUser && (
            <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
              <div className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {activeUser.xp} XP
                </span>
                <span className="text-slate-500">· {activeUser.levelTitle.titleFa}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500" />
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {activeUser.streakDays}
                </span>
                <span className="text-slate-500">{lang === 'fa' ? 'روز استریک' : 'day streak'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-500" />
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {activeUser.unlockedBadgeIds.length}
                </span>
                <span className="text-slate-500">{lang === 'fa' ? 'نشان' : 'badges'}</span>
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="mt-3 text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
        )}
      </section>

      {/* Simulators Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quiz & Daily Challenge Simulator */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'fa' ? 'شبیه‌ساز ثبت آزمون و استریک' : 'Quiz & Streak Engine Tester'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {lang === 'fa'
                ? 'پاسخ‌دهی به آزمون ۵ سوالی را تست کنید تا امتیاز، سطح، نشان‌ها، بازشدن سرزمین بعدی و تریگر تبلیغ بینابینی محاسبه شود.'
                : 'Simulate submitting a 5-question quiz to verify server XP, badges, region unlocks, and interstitial ad pacing.'}
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {lang === 'fa' ? 'انتخاب مرحله' : 'Select Level'}
            </label>
            <select
              value={selectedLevelId}
              onChange={(e) => setSelectedLevelId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {allLevels.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.titleFa} ({lvl.id} · +{lvl.xpReward} XP)
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!activeUser || busy}
                onClick={() => handleSimulateLevelPass(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{lang === 'fa' ? 'ثبت نمره کامل (۵ از ۵)' : 'Submit 5/5 Perfect'}</span>
              </button>
              <button
                type="button"
                disabled={!activeUser || busy}
                onClick={() => handleSimulateLevelPass(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <span>{lang === 'fa' ? 'ثبت قبولی (۴ از ۵)' : 'Submit 4/5 Pass'}</span>
              </button>
            </div>
          </div>

          {daily && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'fa' ? 'چالش روزانه امروز' : "Today's Daily Challenge"}
                </span>
                <span className="font-mono text-slate-500 tabular-nums">
                  {daily.tehranDate} · +{daily.dailyChallenge.xpBonus} XP
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {daily.dailyChallenge.questionFa}
              </p>
              <button
                type="button"
                disabled={!activeUser || busy || daily.challengeCompletedToday}
                onClick={handleSimulateDailyChallenge}
                className="px-3.5 py-2 rounded-lg border border-sky-500/40 text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {daily.challengeCompletedToday
                  ? lang === 'fa'
                    ? 'چالش امروز تکمیل شده است'
                    : 'Completed Today'
                  : lang === 'fa'
                    ? 'حل چالش روزانه (+XP)'
                    : 'Complete Daily Challenge'}
              </button>
            </div>
          )}
        </section>

        {/* Cafe Bazaar & Myket IAP Verification Tester */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'fa' ? 'تایید خرید کافه‌بازار و مایکت (IAP)' : 'Cafe Bazaar & Myket IAP Verification'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {lang === 'fa'
                ? 'توکن خرید دریافتی از SDK کافه‌بازار یا مایکت را در سمت سرور اعتبارسنجی و پکیج را فعال کنید.'
                : 'Verify purchase tokens from Cafe Bazaar or Myket billing SDKs and grant user entitlements.'}
            </p>
          </div>

          <form onSubmit={handleVerifyIap} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  {lang === 'fa' ? 'مارکت' : 'Store'}
                </label>
                <select
                  value={selectedStore}
                  onChange={(e) => setSelectedStore(e.target.value as IapStore)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                >
                  <option value="cafebazaar">cafebazaar</option>
                  <option value="myket">myket</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SKU</label>
                <select
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value as IapSku)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                >
                  <option value="remove_ads">remove_ads</option>
                  <option value="premium_regions_pack">premium_regions_pack</option>
                  <option value="pro_monthly">pro_monthly</option>
                  <option value="pro_quarterly">pro_quarterly</option>
                  <option value="pro_annual">pro_annual</option>
                  <option value="heart_refill">heart_refill</option>
                  <option value="streak_shield">streak_shield</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {lang === 'fa' ? 'توکن خرید (Purchase Token)' : 'Purchase Token'}
              </label>
              <input
                dir="ltr"
                value={purchaseToken}
                onChange={(e) => setPurchaseToken(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={!activeUser || busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'تایید و فعال‌سازی خرید' : 'Verify Purchase'}</span>
            </button>
          </form>

          {activeUser && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
              <span>
                {lang === 'fa' ? 'حذف تبلیغات: ' : 'Ad-free: '}
                <strong className={activeUser.entitlements.adFree ? 'text-emerald-500' : ''}>
                  {activeUser.entitlements.adFree ? (lang === 'fa' ? 'فعال' : 'Active') : (lang === 'fa' ? 'غیرفعال' : 'Inactive')}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'fa' ? 'سرزمین‌های ویژه: ' : 'Premium regions: '}
                <strong className={activeUser.entitlements.premiumRegionsUnlocked ? 'text-emerald-500' : ''}>
                  {activeUser.entitlements.premiumRegionsUnlocked
                    ? lang === 'fa'
                      ? 'باز'
                      : 'Unlocked'
                    : lang === 'fa'
                      ? 'قفل'
                      : 'Locked'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'fa' ? 'اشتراک پرو: ' : 'Pro: '}
                <strong className={activeUser.entitlements.isPro ? 'text-amber-500' : ''}>
                  {activeUser.entitlements.isPro ? (lang === 'fa' ? 'فعال' : 'Active') : (lang === 'fa' ? 'غیرفعال' : 'Free')}
                </strong>
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Live Request / Response Inspector */}
      {lastApiLog && (
        <section className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
              {lastApiLog.endpoint}
            </span>
            <span>{lang === 'fa' ? 'خروجی زنده سرور' : 'Live Server Response'}</span>
          </div>
          <CodeBlock
            code={JSON.stringify(
              { request: lastApiLog.payload, response: lastApiLog.response },
              null,
              2
            )}
            language="json"
            label="HTTP 200"
            maxHeightClass="max-h-80"
          />
        </section>
      )}
    </div>
  );
};
