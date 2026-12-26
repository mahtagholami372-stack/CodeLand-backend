import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Terminal } from 'lucide-react';
import type { CodeLanguage } from '../shared/codelandTypes';

interface SimulatedConsoleTracerProps {
  language: CodeLanguage;
  exampleCode: string;
  liveSandboxHtml?: string;
  simulatedOutput?: string[];
  capstoneTitleFa?: string;
  capstoneBriefFa?: string;
  capstoneStarterCode?: string;
  capstoneChecklistFa?: string[];
}

export const SimulatedConsoleTracer: React.FC<SimulatedConsoleTracerProps> = ({
  language,
  exampleCode,
  liveSandboxHtml,
  simulatedOutput,
  capstoneTitleFa,
  capstoneBriefFa,
  capstoneStarterCode,
  capstoneChecklistFa,
}) => {
  const isVisualWeb = language === 'html' || language === 'css';
  const defaultCode =
    capstoneStarterCode ||
    liveSandboxHtml ||
    (language === 'html'
      ? exampleCode
      : language === 'css'
        ? `<style>\n${exampleCode}\n</style>\n<div dir="rtl" class="card container box profile-card">\n  <h3>پیش‌نمایش زنده استایل</h3>\n  <p>تغییرات CSS شما بلافاصله اینجا دیده می‌شود.</p>\n</div>`
        : exampleCode);

  const [code, setCode] = useState<string>(defaultCode);
  const [traceLines, setTraceLines] = useState<string[]>(simulatedOutput || []);
  const [traceStep, setTraceStep] = useState<number>(simulatedOutput?.length ?? 0);
  const [reactPreviewCount, setReactPreviewCount] = useState<number>(0);

  useEffect(() => {
    setCode(defaultCode);
    setTraceLines(simulatedOutput || []);
    setTraceStep(simulatedOutput?.length ?? 0);
    setReactPreviewCount(0);
  }, [defaultCode, simulatedOutput]);

  const handleRunSimulation = () => {
    const lines = code
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('//') && !l.startsWith('#'));

    if (language === 'kotlin') {
      const hasNullFallback = code.includes('?:');
      const prints = lines
        .filter((l) => l.includes('println') || l.includes('Text('))
        .map((l) => l.replace(/^.*?(println|Text)\((.*)\).*$/, '$2'));
      setTraceLines([
        '[Kotlin JVM / Compose] Compiled cleanly ✓',
        ...(prints.length > 0 ? prints.map((p) => `> Output: ${p}`) : simulatedOutput || []),
        hasNullFallback
          ? 'Null-safety check: ?: fallback verified ✓'
          : 'Execution finished (0 runtime exceptions) ✓',
      ]);
      setTraceStep(3);
      return;
    }

    if (language === 'javascript') {
      const logs = lines
        .filter((l) => l.includes('console.log'))
        .map((l) => `> ${l}`);
      setTraceLines([
        '[JS Engine] Scope & array pipeline traced ✓',
        ...(logs.length > 0 ? logs : simulatedOutput || []),
      ]);
      setTraceStep(3);
      return;
    }

    if (language === 'bash') {
      const cmds = lines.map((l) => `$ ${l}`);
      setTraceLines([
        ...cmds,
        'Repository state updated cleanly ✓',
      ]);
      setTraceStep(cmds.length + 1);
      return;
    }

    setTraceLines(simulatedOutput && simulatedOutput.length > 0 ? simulatedOutput : ['Executed cleanly ✓']);
    setTraceStep(3);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
      <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
          <Terminal className="w-4 h-4 text-emerald-700" />
          <span>
            {capstoneTitleFa
              ? capstoneTitleFa
              : isVisualWeb
                ? 'آزمایشگاه اجرای زنده HTML / CSS'
                : language === 'jsx'
                  ? 'پیش‌نمایش تعاملی کامپوننت React'
                  : 'کنسول شبیه‌ساز و ردیاب گام‌به‌گام کد'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setCode(defaultCode);
            setTraceLines(simulatedOutput || []);
            setReactPreviewCount(0);
          }}
          className="inline-flex items-center gap-1 text-xs text-sky-700 hover:underline cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>ریست نمونه</span>
        </button>
      </div>

      {capstoneBriefFa && (
        <div className="px-4 py-3 bg-emerald-50/60 border-b border-emerald-100 space-y-2">
          <p className="text-xs text-emerald-950 leading-6">{capstoneBriefFa}</p>
          {capstoneChecklistFa && capstoneChecklistFa.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-emerald-800">
              {capstoneChecklistFa.map((item) => (
                <span key={item} className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <div className="space-y-2 flex flex-col">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>ویرایشگر کد ({language.toUpperCase()}):</span>
            {!isVisualWeb && (
              <button
                type="button"
                onClick={handleRunSimulation}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>اجرای شبیه‌ساز</span>
              </button>
            )}
          </div>
          <textarea
            dir="ltr"
            rows={7}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="ویرایشگر کد آزمایشگاه درس"
            className="w-full flex-1 p-3 rounded-xl border border-slate-800 bg-[#0B1120] text-slate-100 font-mono text-xs leading-6"
          />
        </div>

        <div className="space-y-2 flex flex-col">
          <div className="text-xs text-slate-600">
            {isVisualWeb
              ? 'خروجی زنده مرورگر (ایزوله‌شده):'
              : language === 'jsx'
                ? 'پیش‌نمایش زنده کامپوننت + ردیاب رندر:'
                : 'خروجی کنسول و ردیاب وضعیت:'}
          </div>

          {isVisualWeb ? (
            <iframe
              sandbox=""
              title="Lesson Live Web Output"
              srcDoc={code}
              className="w-full flex-1 min-h-[176px] bg-white rounded-xl border border-slate-200"
            />
          ) : language === 'jsx' ? (
            <div className="flex-1 rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs text-slate-500">پیش‌نمایش کامپوننت تعاملی:</div>
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  تعداد ثبت‌شده در State: {reactPreviewCount}
                </div>
                <button
                  type="button"
                  onClick={() => setReactPreviewCount((c) => c + 1)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
                >
                  تست دکمه کامپوننت (+۱)
                </button>
              </div>
              <div dir="ltr" className="p-3 rounded-lg bg-[#0B1120] text-emerald-300 font-mono text-[11px] space-y-1">
                {(traceLines.length > 0 ? traceLines : ['React component tree ready ✓']).map((ln, idx) => (
                  <div key={idx}>{ln}</div>
                ))}
              </div>
            </div>
          ) : (
            <div
              dir="ltr"
              className="flex-1 min-h-[176px] rounded-xl border border-slate-800 bg-[#020617] p-3.5 font-mono text-xs text-emerald-300 space-y-1.5 overflow-x-auto"
            >
              {(traceLines.length > 0
                ? traceLines.slice(0, Math.max(traceStep, traceLines.length))
                : ['Press "Run" to trace output...']
              ).map((line, i) => (
                <div key={i} className="leading-6">
                  {line}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
