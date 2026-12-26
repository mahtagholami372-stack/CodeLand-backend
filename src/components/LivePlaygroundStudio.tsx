import React, { useState } from 'react';
import { Code2, RotateCcw, Terminal, X } from 'lucide-react';
import sandboxArtImg from '../assets/images/feature_live_sandbox_1796115888688.jpg';

interface PlaygroundPreset {
  id: string;
  labelFa: string;
  code: string;
}

const PRESETS: PlaygroundPreset[] = [
  {
    id: 'card',
    labelFa: 'کارت معرفی فارسی',
    code: `<div dir="rtl" style="font-family:sans-serif; padding:20px; background:#f8fafc;">
  <div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:18px; max-width:320px;">
    <h2 style="margin:0 0 8px; color:#0f172a;">سلام! من در سرزمین کد هستم</h2>
    <p style="margin:0 0 14px; color:#475569; font-size:14px;">این کارت را با HTML و CSS ساختم.</p>
    <button style="background:#059669; color:#fff; border:none; padding:8px 16px; border-radius:10px; font-weight:bold;">ادامه مسیر</button>
  </div>
</div>`,
  },
  {
    id: 'grid',
    labelFa: 'چینش ۳ ستونه CSS Grid',
    code: `<div dir="rtl" style="font-family:sans-serif; padding:16px; display:grid; grid-template-columns:repeat(3,1fr); gap:10px;">
  <div style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:10px; padding:14px; text-align:center;">HTML</div>
  <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:10px; padding:14px; text-align:center;">CSS</div>
  <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:14px; text-align:center;">JS</div>
</div>`,
  },
  {
    id: 'hero',
    labelFa: 'بنر خوش‌آمدگویی',
    code: `<section dir="rtl" style="font-family:sans-serif; background:#0f172a; color:#f8fafc; padding:24px; border-radius:14px;">
  <h1 style="margin:0 0 8px; color:#34d399; font-size:22px;">اولین صفحه وب من</h1>
  <p style="margin:0; color:#cbd5e1; font-size:14px;">تغییر رنگ، اندازه و متن را همین الان آزمایش کن!</p>
</section>`,
  },
];

interface LivePlaygroundStudioProps {
  onClose?: () => void;
}

export const LivePlaygroundStudio: React.FC<LivePlaygroundStudioProps> = ({ onClose }) => {
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);
  const [code, setCode] = useState<string>(PRESETS[0].code);
  const [imgFailed, setImgFailed] = useState(false);

  const selectPreset = (preset: PlaygroundPreset) => {
    setActivePresetId(preset.id);
    setCode(preset.code);
  };

  return (
    <section
      id="live-playground-studio"
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
    >
      <div className="px-6 py-5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {!imgFailed ? (
            <img
              src={sandboxArtImg}
              alt="تصویر آزمایشگاه اجرای زنده کد سرزمین کد"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0 hidden sm:block"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 hidden sm:flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5 text-sky-700" />
            </div>
          )}
          <div>
            <h2 className="font-['Lalezar',sans-serif] text-2xl text-slate-900">
              آزمایشگاه آزاد اجرای زنده کد
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              کد HTML و CSS را ویرایش کن و نتیجه واقعی آن را در لحظه ببین.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  activePresetId === p.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.labelFa}
              </button>
            ))}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن آزمایشگاه آزاد"
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>بستن</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Terminal className="w-3.5 h-3.5 text-emerald-700" />
              ویرایشگر کد
            </span>
            <button
              type="button"
              onClick={() => {
                const current = PRESETS.find((p) => p.id === activePresetId) || PRESETS[0];
                setCode(current.code);
              }}
              className="inline-flex items-center gap-1 text-sky-700 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>بازگردانی الگو</span>
            </button>
          </div>
          <textarea
            dir="ltr"
            rows={8}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="ویرایشگر زنده HTML و CSS"
            className="w-full p-3.5 rounded-xl border border-slate-800 bg-[#0B1120] text-slate-100 font-mono text-xs leading-6"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            خروجی زنده مرورگر (ایزوله‌شده)
          </div>
          <iframe
            sandbox=""
            title="Live Playground Output"
            srcDoc={code}
            className="w-full h-56 bg-white rounded-xl border border-slate-200"
          />
        </div>
      </div>
    </section>
  );
};
