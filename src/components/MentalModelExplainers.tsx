import React, { useState } from 'react';
import { GitBranch, Layers, Play, RotateCcw, Sliders } from 'lucide-react';
import type { MentalModelKey } from '../shared/codelandTypes';

interface MentalModelExplainersProps {
  modelKey: MentalModelKey;
}

export const MentalModelExplainers: React.FC<MentalModelExplainersProps> = ({ modelKey }) => {
  // CSS Box Model & Flexbox interactive state
  const [boxPadding, setBoxPadding] = useState<number>(16);
  const [boxMargin, setBoxMargin] = useState<number>(12);
  const [flexDir, setFlexDir] = useState<'row' | 'column'>('row');
  const [flexJustify, setFlexJustify] = useState<'flex-start' | 'center' | 'space-between'>('space-between');

  // JS Array Pipeline & Scope state
  const [jsMinScore, setJsMinScore] = useState<number>(60);
  const [jsStep, setJsStep] = useState<0 | 1 | 2>(2);

  // React State & Tree state
  const [reactXp, setReactXp] = useState<number>(20);
  const [reactRenderCount, setReactRenderCount] = useState<number>(1);

  // Git 4-Stage Pipeline state
  const [gitStage, setGitStage] = useState<0 | 1 | 2 | 3>(0);

  // Kotlin Null-Safety state
  const [kotlinNullableName, setKotlinNullableName] = useState<string | null>('سارا');

  // HTML DOM inspector state
  const [domFocus, setDomFocus] = useState<'head' | 'main' | 'footer'>('main');

  if (modelKey === 'css_box_flex') {
    return (
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Sliders className="w-4 h-4 text-sky-700" />
            <span>مدل ذهنی تعاملی CSS: Box Model و تراز Flexbox</span>
          </div>
          <span className="text-[11px] text-slate-500">مقادیر را تغییر بده و اثر زنده را ببین</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
            <div className="text-[11px] font-medium text-slate-500">
              نمایش زنده جعبه (Margin بیرونی · Border · Padding داخلی)
            </div>
            <div className="rounded-xl bg-amber-50/70 border border-dashed border-amber-300 flex items-center justify-center p-3">
              <div
                style={{ margin: `${boxMargin}px`, padding: `${boxPadding}px` }}
                className="w-full rounded-xl border-2 border-sky-600 bg-sky-50/80 transition-all"
              >
                <div
                  dir="rtl"
                  style={{
                    display: 'flex',
                    flexDirection: flexDir,
                    justifyContent: flexJustify,
                    gap: '8px',
                  }}
                  className="rounded-lg bg-white border border-slate-200 p-2.5 text-xs font-semibold text-slate-800"
                >
                  <span className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                    آیتم ۱
                  </span>
                  <span className="px-2.5 py-1 rounded bg-sky-50 border border-sky-200 text-sky-800">
                    آیتم ۲
                  </span>
                </div>
              </div>
            </div>
            <div dir="ltr" className="font-mono text-[11px] text-slate-600 tabular-nums">
              {`margin: ${boxMargin}px; padding: ${boxPadding}px; flex-direction: ${flexDir}; justify-content: ${flexJustify};`}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-700 tabular-nums">
                <span>فاصله داخلی (padding)</span>
                <span className="font-mono font-bold text-sky-700">{boxPadding}px</span>
              </div>
              <input
                type="range"
                min={4}
                max={28}
                step={4}
                value={boxPadding}
                onChange={(e) => setBoxPadding(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-700 tabular-nums">
                <span>فاصله بیرونی (margin)</span>
                <span className="font-mono font-bold text-amber-700">{boxMargin}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={4}
                value={boxMargin}
                onChange={(e) => setBoxMargin(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>

            <div className="space-y-1.5 pt-1">
              <div className="text-slate-600 font-medium">جهت Flexbox:</div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" dir="ltr">
                {(['row', 'column'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setFlexDir(dir)}
                    className={`flex-1 py-1.5 rounded-md font-mono text-[11px] font-semibold cursor-pointer ${
                      flexDir === dir ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-slate-600 font-medium">چیدمان محور اصلی:</div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" dir="ltr">
                {(['flex-start', 'center', 'space-between'] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setFlexJustify(j)}
                    className={`flex-1 py-1.5 px-1 rounded-md font-mono text-[10px] font-semibold cursor-pointer truncate ${
                      flexJustify === j ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (modelKey === 'js_array_scope') {
    const rawItems = [25, 55, 80, 95];
    const filtered = rawItems.filter((n) => n >= jsMinScore);
    const mapped = filtered.map((n) => `${n} XP`);

    return (
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>مدل ذهنی JavaScript: پایپ‌لاین تبدیل آرایه و ترتیب اجرا</span>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-[11px]">
            {[
              { id: 0 as const, label: '۱. آرایه ورودی' },
              { id: 1 as const, label: '۲. filter()' },
              { id: 2 as const, label: '۳. map()' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setJsStep(s.id)}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap ${
                  jsStep === s.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-[#0B1120] text-slate-100 rounded-xl border border-slate-800 p-4 font-mono text-xs space-y-2.5" dir="ltr">
            <div className="text-slate-400">const scores = [25, 55, 80, 95];</div>
            <div className={jsStep >= 1 ? 'text-amber-300' : 'text-slate-500'}>
              {`const passed = scores.filter((n) => n >= ${jsMinScore}); // -> ${JSON.stringify(filtered)}`}
            </div>
            <div className={jsStep >= 2 ? 'text-emerald-300 font-semibold' : 'text-slate-500'}>
              {`const labels = passed.map((n) => \`\${n} XP\`); // -> ${JSON.stringify(mapped)}`}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-700 tabular-nums">
                <span>آستانه شرط filter:</span>
                <span className="font-mono font-bold text-amber-700">n &gt;= {jsMinScore}</span>
              </div>
              <input
                type="range"
                min={20}
                max={90}
                step={15}
                value={jsMinScore}
                onChange={(e) => setJsMinScore(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>
            <div className="text-slate-600 leading-6">
              آرایه اصلی <code dir="ltr" className="font-mono text-slate-900">scores</code> دست‌نخورده باقی می‌ماند و خروجی جدید ({mapped.length} عضو) ساخته می‌شود.
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (modelKey === 'react_tree_state') {
    return (
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Layers className="w-4 h-4 text-cyan-700" />
            <span>مدل ذهنی React: درخت کامپوننت، جریان Props و چرخه Re-render</span>
          </div>
          <span className="text-[11px] text-slate-600 tabular-nums">
            تعداد رندر کامپوننت: {reactRenderCount}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-slate-900" dir="ltr">
                &lt;LessonDashboard /&gt;
              </span>
              <span className="font-mono text-cyan-700 tabular-nums" dir="ltr">
                state: xp = {reactXp}
              </span>
            </div>
            <div className="border-r-2 border-cyan-300 pr-3 space-y-2 text-xs">
              <div className="text-slate-500">ارسال Prop به فرزند: <code dir="ltr" className="font-mono text-slate-800">{`score={${reactXp}}`}</code></div>
              <div className="p-2.5 rounded-lg bg-cyan-50/70 border border-cyan-200 flex items-center justify-between">
                <span className="font-mono font-semibold text-cyan-950" dir="ltr">
                  &lt;ScoreBadge score={reactXp} /&gt;
                </span>
                <span className="font-bold text-emerald-700 tabular-nums">{reactXp} XP</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
            <p className="text-slate-600 leading-6">
              با زدن دکمه، تابع <code dir="ltr" className="font-mono text-slate-900">setXp((prev) =&gt; prev + 10)</code> اجرا شده و والد و فرزند با Prop تازه رندر می‌شوند:
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setReactXp((p) => p + 10);
                  setReactRenderCount((c) => c + 1);
                }}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>اجرای setXp (+10)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReactXp(20);
                  setReactRenderCount(1);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ریست</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (modelKey === 'git_pipeline') {
    const stages = [
      {
        title: '۱. Working Dir',
        cmd: '# ویرایش فایل Theme.kt',
        note: 'تغییرات فقط روی دیسک محلی است و هنوز در تاریخچه Git ثبت نشده‌اند.',
      },
      {
        title: '۲. Staging Area',
        cmd: 'git add Theme.kt',
        note: 'فایل برای Commit بعدی انتخاب و آماده بسته‌بندی شده است.',
      },
      {
        title: '۳. Local Commit',
        cmd: 'git commit -m "feat: update theme"',
        note: 'نقطه بازگشت دائمی در شاخه محلی main ثبت شد (شناسه a4c9f10).',
      },
      {
        title: '۴. Remote & Merge',
        cmd: 'git push origin main',
        note: 'کامیت‌های شاخه به مخزن سرور ارسال شده و هم‌تیمی‌ها با git pull دریافت می‌کنند.',
      },
    ];
    const current = stages[gitStage];

    return (
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <GitBranch className="w-4 h-4 text-emerald-700" />
            <span>مدل ذهنی Git: چرخه فایل از ویرایش تا ارسال و ادغام</span>
          </div>
          <span className="text-[11px] text-slate-500">روی هر مرحله کلیک کن</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stages.map((st, idx) => (
            <button
              key={st.title}
              type="button"
              onClick={() => setGitStage(idx as 0 | 1 | 2 | 3)}
              className={`p-2.5 rounded-xl border text-start text-xs font-semibold cursor-pointer transition-colors ${
                gitStage === idx
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                  : idx < gitStage
                    ? 'border-emerald-200 bg-white text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              {st.title}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
          <div dir="ltr" className="font-mono text-xs text-emerald-700 font-semibold">
            $ {current.cmd}
          </div>
          <p className="text-xs text-slate-700 leading-6">{current.note}</p>
        </div>
      </section>
    );
  }

  if (modelKey === 'kotlin_null_compose') {
    const safeOutput = kotlinNullableName ? kotlinNullableName.length : 0;
    const elvisOutput = kotlinNullableName ?? 'مهمان';
    return (
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Layers className="w-4 h-4 text-violet-700" />
            <span>مدل ذهنی Kotlin: جریان ایمن Null Safety و State در Compose</span>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-[11px]">
            <button
              type="button"
              onClick={() => setKotlinNullableName('سارا')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                kotlinNullableName !== null ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              مقدار دارد (&quot;سارا&quot;)
            </button>
            <button
              type="button"
              onClick={() => setKotlinNullableName(null)}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                kotlinNullableName === null ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              خالی است (null)
            </button>
          </div>
        </div>

        <div className="bg-[#0B1120] text-slate-100 rounded-xl border border-slate-800 p-3.5 font-mono text-xs space-y-1.5" dir="ltr">
          <div>{`val name: String? = ${kotlinNullableName === null ? 'null' : `"${kotlinNullableName}"`}`}</div>
          <div className="text-sky-300">{`val len = name?.length ?: 0 // -> ${safeOutput}`}</div>
          <div className="text-emerald-300">{`val greeting = name ?: "مهمان" // -> "${elvisOutput}"`}</div>
        </div>
      </section>
    );
  }

  // html_dom default
  const domNotes: Record<'head' | 'main' | 'footer', string> = {
    head: 'بخش تنظیمات پشت‌صحنه (<meta charset>، viewport، <title> و اتصال CSS) — درون صفحه سفید نمایش داده نمی‌شود.',
    main: 'بخش محتوای اصلی دیدنی داخل <body> شامل تیترها، تصویر با alt و فرم‌های تعاملی.',
    footer: 'بخش پایانی استاندارد صفحه شامل کپی‌رایت، لینک‌های ارتباطی و اطلاعات تکمیلی.',
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
          <Layers className="w-4 h-4 text-emerald-700" />
          <span>مدل ذهنی HTML: درخت سند و جداسازی تنظیمات از بدنه</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs" dir="ltr">
        {(['head', 'main', 'footer'] as const).map((node) => (
          <button
            key={node}
            type="button"
            onClick={() => setDomFocus(node)}
            className={`py-2 px-3 rounded-xl border font-mono font-semibold cursor-pointer ${
              domFocus === node
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            &lt;{node}&gt;
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-700 leading-6 bg-white rounded-xl border border-slate-200 p-3">
        {domNotes[domFocus]}
      </p>
    </section>
  );
};
