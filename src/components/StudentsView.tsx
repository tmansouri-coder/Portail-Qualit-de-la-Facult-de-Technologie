import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Eye,
  Lightbulb,
  MessageSquarePlus,
  Star,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ACADEMIC_LEVELS,
  CONCERN_TYPES,
  DEPARTMENTS,
  LIKERT_SCALE_OPTIONS,
  PROCESSING_STEPS,
  SUGGESTION_AREAS,
} from '../data/portalContent';
import {
  fetchActiveSurveys,
  submitConcern,
  submitSuggestion,
  submitSurvey,
} from '../lib/api';
import type {
  StudentTabId,
  SurveyEntry,
  SurveyTemplate,
} from '../types/portal';
import { SurveyPreviewModal } from './SurveyPreviewModal';

interface StudentsViewProps {
  activeTab: StudentTabId | null;
  initialSurveyId?: string | null;
  prefetchedSurveys?: SurveyTemplate[];
  syncVersion?: number;
  onConsumeInitialSurveyId?: () => void;
  onTabChange: (tab: StudentTabId | null) => void;
  onTrackFromHome: (num: string) => void;
  onDataChanged: () => void;
}

function readDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeDraft(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function removeDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function StudentsView({
  activeTab,
  initialSurveyId,
  prefetchedSurveys,
  syncVersion = 0,
  onConsumeInitialSurveyId,
  onTabChange,
  onTrackFromHome,
  onDataChanged,
}: StudentsViewProps) {
  // Active surveys controlled by Admin
  const [activeSurveys, setActiveSurveys] = useState<SurveyTemplate[]>(
    () => prefetchedSurveys ?? []
  );
  const [loadingSurveys, setLoadingSurveys] = useState(false);
  const [surveysErr, setSurveysErr] = useState<string | null>(null);
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(
    () => (activeTab === 'survey' && initialSurveyId ? initialSurveyId : null)
  );

  // Survey form state
  const [svDept, setSvDept] = useState<string>(DEPARTMENTS[0]);
  const [svLvl, setSvLvl] = useState<string>(ACADEMIC_LEVELS[0]);
  const [svSpec, setSvSpec] = useState('');
  const [studentCardId, setStudentCardId] = useState('');
  const [svScores, setSvScores] = useState<Record<number, number>>({});
  const [svNote, setSvNote] = useState('');
  const [svBusy, setSvBusy] = useState(false);
  const [svMsg, setSvMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<{
    entry: SurveyEntry;
    template: SurveyTemplate;
  } | null>(null);
  const [previewLastOpen, setPreviewLastOpen] = useState(false);

  // Concern state (initialized from saved draft if present)
  const [cType, setCType] = useState<string>(
    () => readDraft<{ type?: string }>('qp_draft_concern')?.type ?? CONCERN_TYPES[0]
  );
  const [cDept, setCDept] = useState<string>(
    () => readDraft<{ dept?: string }>('qp_draft_concern')?.dept ?? DEPARTMENTS[0]
  );
  const [cStudentCardId, setCStudentCardId] = useState<string>(
    () => readDraft<{ card?: string }>('qp_draft_concern')?.card ?? ''
  );
  const [cText, setCText] = useState<string>(
    () => readDraft<{ text?: string }>('qp_draft_concern')?.text ?? ''
  );
  const [cBusy, setCBusy] = useState(false);
  const [cCreatedNum, setCCreatedNum] = useState<string | null>(null);
  const [cErr, setCErr] = useState<string | null>(null);
  const [copiedNum, setCopiedNum] = useState(false);

  // Suggestion state (initialized from saved draft if present)
  const [sgArea, setSgArea] = useState<string>(
    () => readDraft<{ area?: string }>('qp_draft_suggest')?.area ?? SUGGESTION_AREAS[0]
  );
  const [sgText, setSgText] = useState<string>(
    () => readDraft<{ text?: string }>('qp_draft_suggest')?.text ?? ''
  );
  const [sgBusy, setSgBusy] = useState(false);
  const [sgMsg, setSgMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadActiveSurveys = useCallback(async () => {
    setLoadingSurveys(true);
    setSurveysErr(null);
    try {
      const res = await fetchActiveSurveys();
      setActiveSurveys(res.surveys);
      setSelectedSurveyId((prev) =>
        prev && res.surveys.some((s) => s.id === prev) ? prev : null
      );
    } catch (err) {
      setSurveysErr(
        err instanceof Error
          ? err.message
          : 'تعذر تحميل قائمة الاستبيانات المفعّلة.'
      );
    } finally {
      setLoadingSurveys(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'survey') {
      if (initialSurveyId) {
        setSelectedSurveyId(initialSurveyId);
        onConsumeInitialSurveyId?.();
      }
      void loadActiveSurveys();
    } else {
      setSelectedSurveyId(null);
    }
  }, [
    activeTab,
    initialSurveyId,
    onConsumeInitialSurveyId,
    loadActiveSurveys,
    syncVersion,
  ]);

  // Load saved survey draft when selecting a survey
  useEffect(() => {
    setSvMsg(null);
    setLastSubmitted(null);
    setPreviewLastOpen(false);
    if (!selectedSurveyId) {
      setSvScores({});
      return;
    }
    const draft = readDraft<{
      dept?: string;
      lvl?: string;
      spec?: string;
      card?: string;
      scores?: Record<number, number>;
      note?: string;
    }>(`qp_draft_survey_${selectedSurveyId}`);
    if (draft) {
      if (draft.dept) setSvDept(draft.dept);
      if (draft.lvl) setSvLvl(draft.lvl);
      setSvSpec(draft.spec ?? '');
      setStudentCardId(draft.card ?? '');
      setSvScores(draft.scores ?? {});
      setSvNote(draft.note ?? '');
    } else {
      setSvScores({});
    }
  }, [selectedSurveyId]);

  // Auto-save survey draft
  useEffect(() => {
    if (!selectedSurveyId) return;
    const hasContent =
      svSpec.trim() ||
      studentCardId.trim() ||
      svNote.trim() ||
      Object.keys(svScores).length > 0;
    if (!hasContent) return;
    writeDraft(`qp_draft_survey_${selectedSurveyId}`, {
      dept: svDept,
      lvl: svLvl,
      spec: svSpec,
      card: studentCardId,
      scores: svScores,
      note: svNote,
    });
  }, [selectedSurveyId, svDept, svLvl, svSpec, studentCardId, svScores, svNote]);

  // Auto-save concern draft
  useEffect(() => {
    if (!cStudentCardId.trim() && !cText.trim()) {
      removeDraft('qp_draft_concern');
      return;
    }
    writeDraft('qp_draft_concern', {
      type: cType,
      dept: cDept,
      card: cStudentCardId,
      text: cText,
    });
  }, [cType, cDept, cStudentCardId, cText]);

  // Auto-save suggestion draft
  useEffect(() => {
    if (!sgText.trim()) {
      removeDraft('qp_draft_suggest');
      return;
    }
    writeDraft('qp_draft_suggest', { area: sgArea, text: sgText });
  }, [sgArea, sgText]);

  const selectedSurvey =
    activeSurveys.find((s) => s.id === selectedSurveyId) ?? null;
  const questions = selectedSurvey ? selectedSurvey.items : [];

  const handleSurveySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSurvey) return;
    setSvMsg(null);

    if (!svSpec.trim() || !studentCardId.trim()) {
      setSvMsg({
        type: 'err',
        text: 'يرجى إدخال التخصص ورقم بطاقة الطالب.',
      });
      return;
    }

    const scores = questions.map((_, idx) => svScores[idx] ?? 0);
    if (scores.some((s) => s < 1 || s > 5)) {
      setSvMsg({
        type: 'err',
        text: 'يرجى الإجابة عن جميع فقرات الاستبيان.',
      });
      return;
    }

    setSvBusy(true);
    try {
      const res = await submitSurvey({
        surveyId: selectedSurvey.id,
        type: selectedSurvey.title,
        dept: svDept,
        lvl: svLvl,
        spec: svSpec.trim(),
        studentCardId: studentCardId.trim(),
        scores,
        note: svNote,
      });
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      setLastSubmitted({
        entry: {
          id: res.id,
          type: selectedSurvey.title,
          dept: svDept,
          lvl: svLvl,
          spec: svSpec.trim(),
          studentCardId: studentCardId.trim(),
          scores,
          avg,
          note: svNote.trim(),
          date: new Date().toISOString(),
        },
        template: selectedSurvey,
      });
      removeDraft(`qp_draft_survey_${selectedSurvey.id}`);
      setSvMsg({
        type: 'ok',
        text: 'شكراً لمشاركتكم، تم تسجيل إجابتك في الاستبيان بنجاح.',
      });
      setSvScores({});
      setSvSpec('');
      setStudentCardId('');
      setSvNote('');
      onDataChanged();
    } catch (err) {
      setSvMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر إرسال الاستبيان.',
      });
    } finally {
      setSvBusy(false);
    }
  };

  const handleConcernSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCErr(null);
    setCCreatedNum(null);
    if (!cStudentCardId.trim()) {
      setCErr('يرجى إدخال رقم بطاقة الطالب.');
      return;
    }
    setCBusy(true);
    try {
      const res = await submitConcern({
        type: cType,
        dept: cDept,
        studentCardId: cStudentCardId.trim(),
        text: cText,
      });
      removeDraft('qp_draft_concern');
      setCCreatedNum(res.num);
      setCText('');
      setCStudentCardId('');
      onDataChanged();
    } catch (err) {
      setCErr(err instanceof Error ? err.message : 'تعذر تسجيل الانشغال.');
    } finally {
      setCBusy(false);
    }
  };

  const handleCopyNum = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedNum(true);
      setTimeout(() => setCopiedNum(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleSuggestionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSgMsg(null);
    setSgBusy(true);
    try {
      await submitSuggestion({
        area: sgArea,
        text: sgText,
        from: 'طالب',
      });
      removeDraft('qp_draft_suggest');
      setSgMsg({
        type: 'ok',
        text: 'شكراً لك، تم تسجيل اقتراحك وإحالته إلى خلية الجودة.',
      });
      setSgText('');
      onDataChanged();
    } catch (err) {
      setSgMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تسجيل الاقتراح.',
      });
    } finally {
      setSgBusy(false);
    }
  };

  const tabs: Array<{
    id: StudentTabId;
    title: string;
    desc: string;
    Icon: typeof ClipboardList;
  }> = [
    {
      id: 'survey',
      title: 'فضاء الاستبيانات',
      desc: 'تقييم جودة الخدمات والتكوين.',
      Icon: ClipboardList,
    },
    {
      id: 'concern',
      title: 'فضاء طرح الانشغالات',
      desc: 'إرسال مشكل أو انشغال للإدارة.',
      Icon: MessageSquarePlus,
    },
    {
      id: 'suggest',
      title: 'فضاء صندوق الاقتراحات',
      desc: 'اقتراح أفكار لتطوير الكلية.',
      Icon: Lightbulb,
    },
  ];

  return (
    <section className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#0E7C7E]">Espace Étudiants</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
          فضاء الطلبة
        </h1>
        <p className="mt-1.5 text-sm text-[#546374] sm:text-base">
          رأيكم يساهم مباشرة في تطوير جودة التكوين والخدمات الجامعية.
        </p>
      </div>

      {/* 3 Workspace Selector Cards */}
      <div
        role="tablist"
        aria-label="أقسام فضاء الطلبة"
        className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {tabs.map((item) => {
          const active = activeTab === item.id;
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(active ? null : item.id)}
              className={`flex flex-col items-start rounded-xl border p-5 text-start transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7C7E] ${
                active
                  ? 'border-[#0E7C7E] bg-[#EAF4F4]/60'
                  : 'border-[#DDE4EE] bg-white hover:border-[#0E7C7E]/60'
              }`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  active
                    ? 'bg-[#0E7C7E] text-white'
                    : 'bg-[#EAF4F4] text-[#0E7C7E]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-[#0F2A4A]">
                {item.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#546374]">
                {item.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Surveys */}
      {activeTab === 'survey' && (
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F8] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
                {selectedSurvey ? selectedSurvey.title : 'فضاء الاستبيانات'}
              </h2>
              <p className="mt-0.5 text-xs text-[#546374]">
                {selectedSurvey
                  ? 'أدخل القسم والمستوى والتخصص ورقم بطاقة الطالب ثم أجب عن المعايير.'
                  : 'اختر أحد الاستبيانات المفعّلة أدناه للمشاركة.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {selectedSurvey && (
                <button
                  type="button"
                  onClick={() => setSelectedSurveyId(null)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-[#F4F7FB] px-3.5 py-1.5 text-xs font-semibold text-[#0F2A4A] hover:bg-[#E8EEF6]"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>كل الاستبيانات</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedSurveyId(null);
                  onTabChange(null);
                }}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#DDE4EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#546374] hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
              >
                إغلاق
              </button>
            </div>
          </div>

          {surveysErr && (
            <div className="mt-5 rounded-lg border border-[#F5B7B1] bg-[#FDEDEC] px-4 py-3 text-sm text-[#78281F]">
              {surveysErr}
            </div>
          )}

          {/* Step A: Survey Cards Grid (only enabled surveys) */}
          {!selectedSurvey && (
            <div className="mt-6">
              {loadingSurveys ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-28 animate-pulse rounded-xl bg-[#F4F7FB]"
                    />
                  ))}
                </div>
              ) : activeSurveys.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#DDE4EE] px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-[#0F2A4A]">
                    لا توجد استبيانات مفعّلة حالياً.
                  </p>
                  <p className="mt-1 text-xs text-[#546374]">
                    تظهر الاستبيانات هنا فور تفعيلها من طرف مسؤول الجودة في لوحة
                    التحكم.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {activeSurveys.map((survey) => (
                    <button
                      key={survey.id}
                      type="button"
                      onClick={() => setSelectedSurveyId(survey.id)}
                      className="group flex flex-col items-start rounded-xl border border-[#DDE4EE] bg-[#FAFBFD] p-5 text-start transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0E7C7E] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7C7E]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
                        <ClipboardList className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-[#0F2A4A] group-hover:text-[#0E7C7E]">
                        {survey.title}
                      </h3>
                      <p className="mt-1 font-mono text-xs tabular-nums text-[#546374]">
                        {survey.items.length} معايير للتقييم
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step B: Selected Survey Form */}
          {selectedSurvey && (
            <form onSubmit={handleSurveySubmit} className="mt-6 space-y-5">
              {/* 1. القسم -> 2. المستوى -> 3. التخصص -> 4. رقم بطاقة الطالب */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="svDept"
                    className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                  >
                    1. القسم
                  </label>
                  <select
                    id="svDept"
                    required
                    value={svDept}
                    onChange={(e) => setSvDept(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="svLvl"
                    className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                  >
                    2. المستوى
                  </label>
                  <select
                    id="svLvl"
                    required
                    value={svLvl}
                    onChange={(e) => setSvLvl(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                  >
                    {ACADEMIC_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="svSpec"
                    className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                  >
                    3. التخصص
                  </label>
                  <input
                    id="svSpec"
                    type="text"
                    required
                    value={svSpec}
                    onChange={(e) => setSvSpec(e.target.value)}
                    placeholder="أدخل اسم التخصص"
                    className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="svCardId"
                    className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                  >
                    4. رقم بطاقة الطالب
                  </label>
                  <input
                    id="svCardId"
                    type="text"
                    required
                    dir="ltr"
                    value={studentCardId}
                    onChange={(e) => setStudentCardId(e.target.value)}
                    placeholder="مثال: 20243105421"
                    className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 font-mono text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                  />
                </div>
              </div>

              {/* 5. أسئلة الاستبيان */}
              {selectedSurvey.mode === 'likert' ? (
                <div>
                  {/* Desktop Likert Table */}
                  <div className="hidden overflow-x-auto rounded-xl border border-[#DDE4EE] md:block">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[#DDE4EE] bg-[#F4F7FB] text-xs font-bold text-[#0F2A4A]">
                          <th className="w-14 px-3 py-3 text-center">الرقم</th>
                          <th className="px-4 py-3 text-start">
                            المعيار / الفقرة
                          </th>
                          {LIKERT_SCALE_OPTIONS.map((opt) => (
                            <th
                              key={opt.value}
                              className="w-24 px-2 py-3 text-center whitespace-nowrap"
                            >
                              {opt.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DDE4EE]">
                        {questions.map((question, qIdx) => {
                          const selectedVal = svScores[qIdx] ?? 0;
                          return (
                            <tr
                              key={`${selectedSurvey.id}-row-${qIdx}`}
                              className="transition-colors hover:bg-[#FAFBFD]"
                            >
                              <td className="px-3 py-3.5 text-center font-mono text-xs font-bold tabular-nums text-[#0E7C7E]">
                                {qIdx + 1}
                              </td>
                              <td className="px-4 py-3.5 font-medium text-[#0F2A4A]">
                                {question}
                              </td>
                              {LIKERT_SCALE_OPTIONS.map((opt) => {
                                const checked = selectedVal === opt.value;
                                return (
                                  <td
                                    key={opt.value}
                                    className="px-2 py-3.5 text-center"
                                  >
                                    <button
                                      type="button"
                                      role="radio"
                                      aria-checked={checked}
                                      aria-label={`${question} — ${opt.label}`}
                                      onClick={() =>
                                        setSvScores((prev) => ({
                                          ...prev,
                                          [qIdx]: opt.value,
                                        }))
                                      }
                                      className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7C7E] ${
                                        checked
                                          ? 'border-[#0E7C7E] bg-[#0E7C7E] text-white'
                                          : 'border-[#CBD5E1] bg-white hover:border-[#0E7C7E]'
                                      }`}
                                    >
                                      {checked && (
                                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                                      )}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Likert List */}
                  <div className="space-y-4 md:hidden">
                    {questions.map((question, qIdx) => {
                      const selectedVal = svScores[qIdx] ?? 0;
                      return (
                        <div
                          key={`${selectedSurvey.id}-mob-${qIdx}`}
                          className="rounded-xl border border-[#DDE4EE] bg-[#FAFBFD] p-4"
                        >
                          <p className="text-sm font-semibold text-[#0F2A4A]">
                            <span className="me-1.5 font-mono text-[#0E7C7E]">
                              {qIdx + 1}.
                            </span>
                            {question}
                          </p>
                          <div
                            role="radiogroup"
                            aria-label={question}
                            className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
                          >
                            {LIKERT_SCALE_OPTIONS.map((opt) => {
                              const checked = selectedVal === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={checked}
                                  onClick={() =>
                                    setSvScores((prev) => ({
                                      ...prev,
                                      [qIdx]: opt.value,
                                    }))
                                  }
                                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    checked
                                      ? 'border-[#0E7C7E] bg-[#0E7C7E] text-white'
                                      : 'border-[#DDE4EE] bg-white text-[#1B2733]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-dashed divide-[#DDE4EE] border-y border-[#DDE4EE]">
                  {questions.map((question, qIdx) => {
                    const selectedVal = svScores[qIdx] ?? 0;
                    return (
                      <div
                        key={`${selectedSurvey.id}-star-${qIdx}`}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <span className="text-sm font-semibold text-[#0F2A4A]">
                          {question}
                        </span>
                        <div
                          role="radiogroup"
                          aria-label={question}
                          className="flex items-center gap-1"
                        >
                          {[1, 2, 3, 4, 5].map((starVal) => {
                            const active = starVal <= selectedVal;
                            return (
                              <button
                                key={starVal}
                                type="button"
                                role="radio"
                                aria-checked={selectedVal === starVal}
                                aria-label={`${starVal} من 5`}
                                onClick={() =>
                                  setSvScores((prev) => ({
                                    ...prev,
                                    [qIdx]: starVal,
                                  }))
                                }
                                className="inline-flex h-10 w-10 items-center justify-center rounded-md transition-transform duration-100 hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#0E7C7E]"
                              >
                                <Star
                                  className={`h-6 w-6 ${
                                    active
                                      ? 'fill-[#C49124] text-[#C49124]'
                                      : 'text-[#CBD5E1]'
                                  }`}
                                />
                              </button>
                            );
                          })}
                          <span className="ms-2 w-8 text-end font-mono text-xs tabular-nums text-[#546374]">
                            {selectedVal > 0 ? `${selectedVal}/5` : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div>
                <label
                  htmlFor="svNote"
                  className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                >
                  ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  id="svNote"
                  rows={3}
                  value={svNote}
                  onChange={(e) => setSvNote(e.target.value)}
                  placeholder="أضف أي تفاصيل تساعد خلية الجودة في التقييم..."
                  className="w-full rounded-lg border border-[#DDE4EE] bg-white p-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={svBusy}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0E7C7E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
              >
                {svBusy ? 'جاري الإرسال...' : 'إرسال الاستبيان'}
              </button>

              {svMsg && (
                <div
                  role="status"
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
                    svMsg.type === 'ok'
                      ? 'border-[#9FD6B3] bg-[#E8F7EE] text-[#14532D]'
                      : 'border-[#F5B7B1] bg-[#FDEDEC] text-[#78281F]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {svMsg.type === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{svMsg.text}</span>
                  </div>
                  {svMsg.type === 'ok' && lastSubmitted && (
                    <button
                      type="button"
                      onClick={() => setPreviewLastOpen(true)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#14532D]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#F4FBF6]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>معاينة الاستبيان المرسل</span>
                    </button>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      )}

      {/* Tab 2: Concerns */}
      {activeTab === 'concern' && (
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F8] pb-4">
            <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
              نموذج إرسال انشغال
            </h2>
            <button
              type="button"
              onClick={() => onTabChange(null)}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-[#DDE4EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#546374] hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
            >
              إغلاق
            </button>
          </div>
          <form onSubmit={handleConcernSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cType"
                  className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                >
                  نوع الانشغال
                </label>
                <select
                  id="cType"
                  value={cType}
                  onChange={(e) => setCType(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                >
                  {CONCERN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="cDept"
                  className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                >
                  القسم
                </label>
                <select
                  id="cDept"
                  value={cDept}
                  onChange={(e) => setCDept(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="cCardId"
                className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
              >
                رقم بطاقة الطالب
              </label>
              <input
                id="cCardId"
                type="text"
                required
                dir="ltr"
                value={cStudentCardId}
                onChange={(e) => setCStudentCardId(e.target.value)}
                placeholder="مثال: 20243105421"
                className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 font-mono text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cText"
                className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
              >
                تفاصيل الانشغال
              </label>
              <textarea
                id="cText"
                required
                rows={4}
                value={cText}
                onChange={(e) => setCText(e.target.value)}
                placeholder="اشرح المشكل أو الانشغال بوضوح..."
                className="w-full rounded-lg border border-[#DDE4EE] bg-white p-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-[#F0D58A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#6B5200]">
              تُحمى البيانات الشخصية وفق ميثاق الجودة ولا تُنشر الشكاوى الفردية
              للعموم.
            </div>

            <button
              type="submit"
              disabled={cBusy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0E7C7E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
            >
              {cBusy ? 'جاري التسجيل...' : 'إرسال الانشغال'}
            </button>

            {cErr && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-[#F5B7B1] bg-[#FDEDEC] px-4 py-3 text-sm text-[#78281F]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{cErr}</span>
              </div>
            )}

            {cCreatedNum && (
              <div
                role="status"
                className="rounded-lg border border-[#9FD6B3] bg-[#E8F7EE] p-4 text-sm text-[#14532D]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      تم تسجيل انشغالك بنجاح. رقم المتابعة الخاص بك:
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold tracking-wide text-[#0F2A4A]">
                      {cCreatedNum}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyNum(cCreatedNum)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#9FD6B3] bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F4FBF7]"
                    >
                      {copiedNum ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedNum ? 'تم النسخ' : 'نسخ الرقم'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrackFromHome(cCreatedNum)}
                      className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0F2A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173A63]"
                    >
                      متابعة في الرئيسية
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>

          <div className="mt-10 border-t border-[#DDE4EE] pt-8">
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              آلية المعالجة
            </h3>
            <ol className="mt-4 space-y-3">
              {PROCESSING_STEPS.map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-3 rounded-lg border border-[#EEF2F8] bg-[#FAFBFD] px-4 py-3 text-sm text-[#1B2733]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0E7C7E] font-mono text-xs font-bold tabular-nums text-white">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Tab 3: Suggestions */}
      {activeTab === 'suggest' && (
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F8] pb-4">
            <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
              صندوق الاقتراحات
            </h2>
            <button
              type="button"
              onClick={() => onTabChange(null)}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-[#DDE4EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#546374] hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
            >
              إغلاق
            </button>
          </div>
          <form onSubmit={handleSuggestionSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="sgArea"
                className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
              >
                المجال
              </label>
              <select
                id="sgArea"
                value={sgArea}
                onChange={(e) => setSgArea(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
              >
                {SUGGESTION_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="sgText"
                className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
              >
                اقتراحك
              </label>
              <textarea
                id="sgText"
                required
                rows={4}
                value={sgText}
                onChange={(e) => setSgText(e.target.value)}
                placeholder="شاركنا فكرتك لتحسين التكوين أو الخدمات..."
                className="w-full rounded-lg border border-[#DDE4EE] bg-white p-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={sgBusy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0E7C7E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
            >
              {sgBusy ? 'جاري الإرسال...' : 'إرسال الاقتراح'}
            </button>

            {sgMsg && (
              <div
                role="status"
                className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
                  sgMsg.type === 'ok'
                    ? 'border-[#9FD6B3] bg-[#E8F7EE] text-[#14532D]'
                    : 'border-[#F5B7B1] bg-[#FDEDEC] text-[#78281F]'
                }`}
              >
                {sgMsg.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{sgMsg.text}</span>
              </div>
            )}
          </form>
        </div>
      )}
      <SurveyPreviewModal
        survey={previewLastOpen && lastSubmitted ? lastSubmitted.entry : null}
        template={lastSubmitted?.template ?? null}
        onClose={() => setPreviewLastOpen(false)}
      />
    </section>
  );
}
