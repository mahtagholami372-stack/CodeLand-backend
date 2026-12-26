import React, { useState } from 'react';
import { BookOpen, HelpCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import type {
  AppLanguage,
  CodeLanguage,
  CurriculumBundle,
  DailyTipRecord,
  LevelRecord,
  QuizQuestion,
} from '../shared/codelandTypes';
import { codelandApi } from '../api/codelandClient';
import { CodeBlock } from './CodeBlock';

interface CurriculumStudioProps {
  curriculum: CurriculumBundle;
  lang: AppLanguage;
  onRefresh: () => Promise<void>;
}

const EMPTY_QUESTION = (idx: number): QuizQuestion => ({
  id: `q_new_${idx + 1}`,
  questionFa: '',
  optionsFa: ['', '', '', ''],
  correctIndex: 0,
  explanationFa: '',
  hintFa: '',
});

export const CurriculumStudio: React.FC<CurriculumStudioProps> = ({
  curriculum,
  lang,
  onRefresh,
}) => {
  const [selectedRegionId, setSelectedRegionId] = useState<string>(
    curriculum.regions[0]?.id || 'html_island'
  );
  const activeRegion =
    curriculum.regions.find((r) => r.id === selectedRegionId) || curriculum.regions[0];

  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    activeRegion?.levels[0]?.id || ''
  );
  const activeLevel =
    activeRegion?.levels.find((l) => l.id === selectedLevelId) || activeRegion?.levels[0];

  const [modalMode, setModalMode] = useState<'create-level' | 'edit-level' | 'create-tip' | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Level editor form state
  const [formTitleFa, setFormTitleFa] = useState('');
  const [formTitleEn, setFormTitleEn] = useState('');
  const [formXp, setFormXp] = useState(60);
  const [formSummaryFa, setFormSummaryFa] = useState('');
  const [formBodyFa, setFormBodyFa] = useState('');
  const [formTakeawayFa, setFormTakeawayFa] = useState('');
  const [formCodeLang, setFormCodeLang] = useState<CodeLanguage>('html');
  const [formCodeSnippet, setFormCodeSnippet] = useState('');
  const [formQuestions, setFormQuestions] = useState<QuizQuestion[]>([
    EMPTY_QUESTION(0),
    EMPTY_QUESTION(1),
    EMPTY_QUESTION(2),
    EMPTY_QUESTION(3),
    EMPTY_QUESTION(4),
  ]);

  // Daily tip form state
  const [tipTitleFa, setTipTitleFa] = useState('');
  const [tipBodyFa, setTipBodyFa] = useState('');
  const [tipLang, setTipLang] = useState<CodeLanguage>('html');
  const [tipCode, setTipCode] = useState('');
  const [tipCaptionFa, setTipCaptionFa] = useState('');

  const openCreateLevel = () => {
    setErrorMsg(null);
    setFormTitleFa('');
    setFormTitleEn('');
    setFormXp(65);
    setFormSummaryFa('');
    setFormBodyFa('');
    setFormTakeawayFa('');
    setFormCodeLang(activeRegion?.id === 'kotlin_valley' ? 'kotlin' : activeRegion?.id === 'css_plains' ? 'css' : 'html');
    setFormCodeSnippet('<section>\n  <h2>مرحله جدید</h2>\n</section>');
    setFormQuestions([
      EMPTY_QUESTION(0),
      EMPTY_QUESTION(1),
      EMPTY_QUESTION(2),
      EMPTY_QUESTION(3),
      EMPTY_QUESTION(4),
    ]);
    setModalMode('create-level');
  };

  const openEditLevel = (lvl: LevelRecord) => {
    setErrorMsg(null);
    setFormTitleFa(lvl.titleFa);
    setFormTitleEn(lvl.titleEn);
    setFormXp(lvl.xpReward);
    setFormSummaryFa(lvl.lesson.summaryFa);
    setFormBodyFa(lvl.lesson.bodyFa);
    setFormTakeawayFa(lvl.lesson.keyTakeawayFa);
    setFormCodeLang(lvl.lesson.codeLanguage);
    setFormCodeSnippet(lvl.lesson.codeSnippet);
    setFormQuestions(structuredClone(lvl.questions));
    setModalMode('edit-level');
  };

  const openCreateTip = () => {
    setErrorMsg(null);
    setTipTitleFa('');
    setTipBodyFa('');
    setTipLang('html');
    setTipCode('<meta name="viewport" content="width=device-width, initial-scale=1.0" />');
    setTipCaptionFa('');
    setModalMode('create-tip');
  };

  const handleRegionSelect = (regionId: string) => {
    setSelectedRegionId(regionId);
    const reg = curriculum.regions.find((r) => r.id === regionId);
    setSelectedLevelId(reg?.levels[0]?.id || '');
  };

  const handleSaveLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRegion) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload: Partial<LevelRecord> = {
        regionId: activeRegion.id,
        titleFa: formTitleFa,
        titleEn: formTitleEn || formTitleFa,
        xpReward: Number(formXp) || 60,
        lesson: {
          titleFa: formTitleFa,
          titleEn: formTitleEn || formTitleFa,
          summaryFa: formSummaryFa,
          bodyFa: formBodyFa,
          keyTakeawayFa: formTakeawayFa,
          codeLanguage: formCodeLang,
          codeSnippet: formCodeSnippet,
        },
        questions: formQuestions.filter((q) => q.questionFa.trim().length > 0),
      };

      if (modalMode === 'edit-level' && activeLevel) {
        await codelandApi.updateLevel(activeLevel.id, payload);
      } else {
        const res = await codelandApi.createLevel(payload);
        setSelectedLevelId(res.level.id);
      }
      await onRefresh();
      setModalMode(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLevel = async (lvl: LevelRecord) => {
    setErrorMsg(null);
    try {
      await codelandApi.deleteLevel(lvl.id);
      await onRefresh();
      const remaining = activeRegion?.levels.filter((l) => l.id !== lvl.id) || [];
      setSelectedLevelId(remaining[0]?.id || '');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSaveTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const tipPayload: Partial<DailyTipRecord> = {
        titleFa: tipTitleFa,
        tipFa: tipBodyFa,
        codeLanguage: tipLang,
        codeSnippet: tipCode,
        shareCaptionFa: tipCaptionFa,
      };
      await codelandApi.createDailyTip(tipPayload);
      await onRefresh();
      setModalMode(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save tip');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Region selector strip */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'fa' ? 'سرزمین‌های نقشه کد' : 'World Map Regions'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'fa'
                ? 'ترتیب بازشدن سرزمین‌ها، محتوای آفلاین و ساختار درس‌های هر منطقه را مدیریت کنید.'
                : 'Manage unlock order, offline JSON curriculum, and 5-question quizzes per region.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCreateTip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'افزودن نکته روز' : 'Add Daily Tip'}</span>
            </button>
            <button
              type="button"
              onClick={openCreateLevel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'افزودن مرحله جدید' : 'Add Level'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {curriculum.regions.map((region) => {
            const isSelected = region.id === activeRegion?.id;
            const totalQuestions = region.levels.reduce((acc, l) => acc + l.questions.length, 0);
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => handleRegionSelect(region.id)}
                className={`text-start p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 border-sky-500 dark:border-sky-500'
                    : 'bg-white/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                    {lang === 'fa' ? region.titleFa : region.titleEn}
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: region.accentHex }}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mb-2.5">
                  {region.subtitleFa}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{lang === 'fa' ? `مرحله ${region.orderIndex}` : `Order ${region.orderIndex}`}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {region.levels.length} {lang === 'fa' ? 'درس' : 'levels'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {totalQuestions} {lang === 'fa' ? 'سوال' : 'questions'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={region.isPremium ? 'text-amber-600 dark:text-amber-400 font-medium' : ''}>
                    {region.isPremium
                      ? lang === 'fa'
                        ? 'ویژه (IAP)'
                        : 'Premium'
                      : lang === 'fa'
                        ? 'رایگان'
                        : 'Free'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {errorMsg && (
        <div className="p-3 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Active Region Levels & Detail Workspace */}
      {activeRegion && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Levels list */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'fa' ? `مراحل ${activeRegion.titleFa}` : `${activeRegion.titleEn} Levels`}
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {activeRegion.levels.length}
              </span>
            </div>

            {activeRegion.levels.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {lang === 'fa'
                    ? 'هنوز درسی برای این سرزمین ثبت نشده است.'
                    : 'No levels added to this region yet.'}
                </p>
                <button
                  type="button"
                  onClick={openCreateLevel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'fa' ? 'ساخت اولین درس' : 'Create First Level'}</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activeRegion.levels.map((lvl) => {
                  const isCurrent = lvl.id === activeLevel?.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setSelectedLevelId(lvl.id)}
                      className={`w-full text-start px-4 py-3.5 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-sky-50/70 dark:bg-sky-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {lvl.orderIndex}. {lvl.titleFa}
                        </span>
                        <span className="font-mono text-xs text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                          +{lvl.xpReward} XP
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="font-mono">{lvl.lesson.codeLanguage}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lvl.questions.length} {lang === 'fa' ? 'سوال' : 'questions'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lvl.estimatedMinutes} {lang === 'fa' ? 'دقیقه' : 'min'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Lesson + 5-Question Quiz Inspector */}
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
            {activeLevel ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                      <span className="font-mono">{activeLevel.id}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{activeLevel.titleEn}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {activeLevel.titleFa}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditLevel(activeLevel)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{lang === 'fa' ? 'ویرایش درس' : 'Edit'}</span>
                    </button>
                    {activeRegion.levels.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLevel(activeLevel)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'fa' ? 'حذف' : 'Delete'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Lesson body */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <BookOpen className="w-4 h-4 text-sky-500" />
                    <span>{activeLevel.lesson.titleFa}</span>
                  </div>
                  <p className="text-sm leading-7 text-slate-700 dark:text-slate-300">
                    {activeLevel.lesson.bodyFa}
                  </p>
                  {activeLevel.lesson.keyTakeawayFa && (
                    <p className="text-xs leading-6 text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5">
                      <strong className="text-slate-900 dark:text-slate-200">
                        {lang === 'fa' ? 'نکته کلیدی: ' : 'Key takeaway: '}
                      </strong>
                      {activeLevel.lesson.keyTakeawayFa}
                    </p>
                  )}
                  <CodeBlock
                    code={activeLevel.lesson.codeSnippet}
                    language={activeLevel.lesson.codeLanguage}
                    label={activeLevel.titleEn}
                  />
                </div>

                {/* Questions list */}
                <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <HelpCircle className="w-4 h-4 text-emerald-500" />
                      <span>
                        {lang === 'fa'
                          ? `آزمون چندگزینه‌ای (${activeLevel.questions.length} سوال)`
                          : `Quiz (${activeLevel.questions.length} Questions)`}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {activeLevel.questions.map((q, qIdx) => (
                      <div key={q.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {qIdx + 1}. {q.questionFa}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.optionsFa.map((opt, optIdx) => {
                            const isCorrect = optIdx === q.correctIndex;
                            return (
                              <div
                                key={optIdx}
                                className={`px-3 py-2 rounded-lg border text-xs leading-5 ${
                                  isCorrect
                                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-medium'
                                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <span className="font-mono opacity-60 mx-1">{optIdx + 1})</span>
                                {opt}
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {lang === 'fa' ? 'توضیح پاسخ: ' : 'Explanation: '}
                          {q.explanationFa}
                          {q.hintFa ? ` · ${lang === 'fa' ? 'راهنما (تبلیغ جایزه‌دار): ' : 'Hint: '}${q.hintFa}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {lang === 'fa' ? 'یک مرحله را انتخاب کنید.' : 'Select a level to inspect.'}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Modal for Create / Edit Level or Daily Tip */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {modalMode === 'create-tip'
                  ? lang === 'fa'
                    ? 'افزودن نکته کد روز جدید'
                    : 'New Daily Coding Tip'
                  : modalMode === 'edit-level'
                    ? lang === 'fa'
                      ? 'ویرایش درس و سوالات'
                      : 'Edit Level & Quiz'
                    : lang === 'fa'
                      ? `افزودن مرحله جدید به ${activeRegion?.titleFa}`
                      : `Add Level to ${activeRegion?.titleEn}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'create-tip' ? (
              <form onSubmit={handleSaveTip} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'fa' ? 'عنوان نکته' : 'Tip Title (Persian)'}
                  </label>
                  <input
                    required
                    value={tipTitleFa}
                    onChange={(e) => setTipTitleFa(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'fa' ? 'توضیح کوتاه' : 'Tip Explanation'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={tipBodyFa}
                    onChange={(e) => setTipBodyFa(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {lang === 'fa' ? 'زبان کد' : 'Code Language'}
                    </label>
                    <select
                      value={tipLang}
                      onChange={(e) => setTipLang(e.target.value as CodeLanguage)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    >
                      <option value="html">html</option>
                      <option value="css">css</option>
                      <option value="javascript">javascript</option>
                      <option value="kotlin">kotlin</option>
                      <option value="bash">bash</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {lang === 'fa' ? 'کپشن اشتراک‌گذاری اینستاگرام' : 'Share Caption'}
                    </label>
                    <input
                      value={tipCaptionFa}
                      onChange={(e) => setTipCaptionFa(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'fa' ? 'تکه کد (LTR)' : 'Code Snippet'}
                  </label>
                  <textarea
                    required
                    dir="ltr"
                    rows={4}
                    value={tipCode}
                    onChange={(e) => setTipCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                  >
                    {lang === 'fa' ? 'انصراف' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                  >
                    {saving ? '...' : lang === 'fa' ? 'ذخیره نکته' : 'Save Tip'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSaveLevel} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {lang === 'fa' ? 'عنوان فارسی مرحله' : 'Persian Title'}
                    </label>
                    <input
                      required
                      value={formTitleFa}
                      onChange={(e) => setFormTitleFa(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {lang === 'fa' ? 'عنوان انگلیسی' : 'English Title'}
                    </label>
                    <input
                      dir="ltr"
                      value={formTitleEn}
                      onChange={(e) => setFormTitleEn(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">XP</label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={formXp}
                      onChange={(e) => setFormXp(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    {lang === 'fa' ? 'متن آموزشی درس' : 'Lesson Body (Persian)'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={formBodyFa}
                    onChange={(e) => setFormBodyFa(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {lang === 'fa' ? 'خلاصه یک‌خطی' : 'Summary'}
                    </label>
                    <input
                      value={formSummaryFa}
                      onChange={(e) => setFormSummaryFa(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {lang === 'fa' ? 'نکته طلایی' : 'Key Takeaway'}
                    </label>
                    <input
                      value={formTakeawayFa}
                      onChange={(e) => setFormTakeawayFa(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium">
                      {lang === 'fa' ? 'نمونه کد (LTR)' : 'Code Snippet'}
                    </label>
                    <select
                      value={formCodeLang}
                      onChange={(e) => setFormCodeLang(e.target.value as CodeLanguage)}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                    >
                      <option value="html">html</option>
                      <option value="css">css</option>
                      <option value="javascript">javascript</option>
                      <option value="kotlin">kotlin</option>
                      <option value="bash">bash</option>
                    </select>
                  </div>
                  <textarea
                    required
                    dir="ltr"
                    rows={5}
                    value={formCodeSnippet}
                    onChange={(e) => setFormCodeSnippet(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 font-mono text-xs"
                  />
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {lang === 'fa' ? 'سوالات آزمون (حداقل ۱ و حداکثر ۵ سوال)' : 'Quiz Questions'}
                  </p>
                  {formQuestions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <input
                        placeholder={`${lang === 'fa' ? 'متن سوال' : 'Question'} ${qIdx + 1}`}
                        value={q.questionFa}
                        onChange={(e) => {
                          const next = [...formQuestions];
                          next[qIdx] = { ...next[qIdx], questionFa: e.target.value };
                          setFormQuestions(next);
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.optionsFa.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              name={`correct_${qIdx}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() => {
                                const next = [...formQuestions];
                                next[qIdx] = {
                                  ...next[qIdx],
                                  correctIndex: optIdx as 0 | 1 | 2 | 3,
                                };
                                setFormQuestions(next);
                              }}
                            />
                            <input
                              placeholder={`${lang === 'fa' ? 'گزینه' : 'Option'} ${optIdx + 1}`}
                              value={opt}
                              onChange={(e) => {
                                const next = [...formQuestions];
                                const opts = [...next[qIdx].optionsFa] as [string, string, string, string];
                                opts[optIdx] = e.target.value;
                                next[qIdx] = { ...next[qIdx], optionsFa: opts };
                                setFormQuestions(next);
                              }}
                              className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                  >
                    {lang === 'fa' ? 'انصراف' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                  >
                    {saving ? '...' : lang === 'fa' ? 'ذخیره تغییرات' : 'Save Level'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
