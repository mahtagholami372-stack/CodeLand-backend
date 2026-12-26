import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { AppLanguage, CurriculumBundle } from '../shared/codelandTypes';
import { CodeBlock } from './CodeBlock';

interface JsonAssetsViewProps {
  curriculum: CurriculumBundle;
  lang: AppLanguage;
}

export const JsonAssetsView: React.FC<JsonAssetsViewProps> = ({ curriculum, lang }) => {
  const [filterRegion, setFilterRegion] = useState<string>('all');

  const filteredBundle = useMemo(() => {
    if (filterRegion === 'all') return curriculum;
    return {
      ...curriculum,
      regions: curriculum.regions.filter((r) => r.id === filterRegion),
    };
  }, [curriculum, filterRegion]);

  const jsonString = useMemo(() => JSON.stringify(filteredBundle, null, 2), [filteredBundle]);

  const downloadUrl =
    filterRegion === 'all'
      ? '/api/v1/curriculum?download=1'
      : `/api/v1/curriculum?regionId=${encodeURIComponent(filterRegion)}&download=1`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {lang === 'fa' ? 'خروجی JSON برای پوشه assets اندروید' : 'Android Assets JSON Schema'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {lang === 'fa'
              ? 'این خروجی دقیقاً منطبق با مدل‌های Kotlinx Serialization است و هم به صورت آفلاین در app/src/main/assets/curriculum.json و هم از طریق API قابل استفاده است.'
              : 'Matches Kotlinx Serialization models for both offline app/src/main/assets/curriculum.json and remote API sync.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          >
            <option value="all">{lang === 'fa' ? 'کل برنامه (curriculum.json)' : 'All Regions (curriculum.json)'}</option>
            {curriculum.regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.titleFa} ({r.id}.json)
              </option>
            ))}
          </select>

          <a
            href={downloadUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'دانلود JSON' : 'Download JSON'}</span>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-slate-200 dark:border-slate-800 py-4 text-xs tabular-nums">
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">
            {lang === 'fa' ? 'نسخه اسکیما' : 'Schema Version'}
          </span>
          <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
            v{curriculum.schemaVersion}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">
            {lang === 'fa' ? 'مراحل در این خروجی' : 'Levels Included'}
          </span>
          <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
            {filteredBundle.regions.reduce((acc, r) => acc + r.levels.length, 0)}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">
            {lang === 'fa' ? 'مسیر اندپوینت API' : 'Remote Endpoint'}
          </span>
          <span className="font-mono text-sm font-semibold text-sky-600 dark:text-sky-400" dir="ltr">
            GET /api/v1/curriculum
          </span>
        </div>
      </div>

      <CodeBlock
        code={jsonString}
        language="json"
        label={filterRegion === 'all' ? 'assets/curriculum.json' : `assets/${filterRegion}.json`}
        maxHeightClass="max-h-[560px]"
      />
    </div>
  );
};
