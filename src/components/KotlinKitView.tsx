import React, { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import type { AppLanguage, AppRemoteConfig } from '../shared/codelandTypes';
import { codelandApi, type KotlinKitFile } from '../api/codelandClient';
import { CodeBlock } from './CodeBlock';

interface KotlinKitViewProps {
  config: AppRemoteConfig;
  lang: AppLanguage;
  onConfigUpdated: () => Promise<void>;
}

export const KotlinKitView: React.FC<KotlinKitViewProps> = ({
  config,
  lang,
  onConfigUpdated,
}) => {
  const [files, setFiles] = useState<KotlinKitFile[]>([]);
  const [baseUrl, setBaseUrl] = useState('');
  const [activeFileId, setActiveFileId] = useState('libs_versions');

  const [instagramHandle, setInstagramHandle] = useState(config.instagramHandle);
  const [packageName, setPackageName] = useState(config.packageName);
  const [adProvider, setAdProvider] = useState<'adivery' | 'tapsell'>(config.ads.provider);
  const [interstitialEvery, setInterstitialEvery] = useState(config.ads.interstitialEveryNLevels);
  const [homeBanner, setHomeBanner] = useState(config.ads.homeBannerEnabled);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    codelandApi.getKotlinKit().then((res) => {
      setFiles(res.files);
      setBaseUrl(res.baseUrl);
      if (res.files[0]) setActiveFileId(res.files[0].id);
    });
  }, []);

  const activeFile = files.find((f) => f.id === activeFileId) || files[0];

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setSaveError(null);
    try {
      await codelandApi.updateConfig({
        instagramHandle,
        packageName,
        ads: {
          provider: adProvider,
          interstitialEveryNLevels: Number(interstitialEvery) || 2,
          homeBannerEnabled: homeBanner,
        },
      });
      await onConfigUpdated();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save config');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Remote App Config Form */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'fa'
              ? 'تنظیمات ریموت اینستاگرام، تبلیغات و کافه‌بازار/مایکت'
              : 'Remote Instagram, Ads & Billing Configuration'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {lang === 'fa'
              ? 'اپ اندروید این مقادیر را از GET /api/v1/config دریافت می‌کند تا بدون انتشار آپدیت بتوانید آیدی واترمارک یا پلتفرم تبلیغاتی را تغییر دهید.'
              : 'Fetched by the Android app via GET /api/v1/config so you can update watermark handle and ad rules remotely.'}
          </p>
        </div>

        <form onSubmit={handleSaveConfig} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">
              {lang === 'fa' ? 'آیدی اینستاگرام (واترمارک کارت‌ها)' : 'Instagram Handle'}
            </label>
            <input
              dir="ltr"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {lang === 'fa' ? 'پکیج‌نیم اندروید' : 'Android Package Name'}
            </label>
            <input
              dir="ltr"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {lang === 'fa' ? 'شبکه تبلیغاتی ایران' : 'Ad Provider'}
            </label>
            <select
              value={adProvider}
              onChange={(e) => setAdProvider(e.target.value as 'adivery' | 'tapsell')}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            >
              <option value="adivery">Adivery</option>
              <option value="tapsell">Tapsell</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {lang === 'fa' ? 'تبلیغ بینابینی هر N مرحله' : 'Interstitial Every N Levels'}
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={interstitialEvery}
              onChange={(e) => setInterstitialEvery(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono tabular-nums"
            />
          </div>

          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              id="homeBannerCheck"
              type="checkbox"
              checked={homeBanner}
              onChange={(e) => setHomeBanner(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700"
            />
            <label htmlFor="homeBannerCheck" className="text-xs text-slate-700 dark:text-slate-300">
              {lang === 'fa'
                ? 'نمایش بنر در صفحه اصلی (در حین سوالات آزمون هرگز تبلیغ نمایش داده نمی‌شود)'
                : 'Enable Home banner (never shown during active quiz questions)'}
            </label>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>
                {savedNotice
                  ? lang === 'fa'
                    ? 'ذخیره شد'
                    : 'Saved'
                  : lang === 'fa'
                    ? 'ذخیره تنظیمات سرور'
                    : 'Save Config'}
              </span>
            </button>
          </div>
        </form>
        {saveError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{saveError}</p>
        )}
      </section>

      {/* Kotlin Integration Files */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'fa'
                ? 'کیت آماده اتصال کلاینت کاتلین به این بک‌اند'
                : 'Kotlin Android Client Integration Kit'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'fa'
                ? 'آدرس پایه سرور (Base URL): '
                : 'Backend Base URL: '}
              <span className="font-mono text-sky-600 dark:text-sky-400" dir="ltr">
                {baseUrl}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {files.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFileId(f.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  f.id === activeFile?.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {f.fileName}
              </button>
            ))}
          </div>
        </div>

        {activeFile && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>{lang === 'fa' ? activeFile.descriptionFa : activeFile.descriptionEn}</span>
              <span className="font-mono" dir="ltr">
                {activeFile.targetPath}
              </span>
            </div>
            <CodeBlock
              code={activeFile.code}
              language={activeFile.language}
              label={activeFile.fileName}
              maxHeightClass="max-h-[500px]"
            />
          </div>
        )}
      </section>
    </div>
  );
};
