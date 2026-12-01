import {
  ArrowLeft,
  BellRing,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  ScrollText,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { trackConcern } from '../lib/api';
import type {
  PublicConcernTrack,
  PublicStatsResponse,
  StudentTabId,
  SurveyTemplate,
  ViewId,
} from '../types/portal';
import { StatusIndicator } from './StatusBadge';
import { UniversityCrest } from './UniversityCrest';

interface HomeViewProps {
  stats: PublicStatsResponse | null;
  activeSurveys: SurveyTemplate[];
  logoUrl: string | null;
  initialTrackNum?: string;
  onClearInitialTrackNum?: () => void;
  onOpenSurvey: (surveyId: string) => void;
  onNavigate: (view: ViewId, studentTab?: StudentTabId) => void;
}

export function HomeView({
  stats,
  activeSurveys,
  logoUrl,
  initialTrackNum,
  onClearInitialTrackNum,
  onOpenSurvey,
  onNavigate,
}: HomeViewProps) {
  const trackSectionRef = useRef<HTMLElement | null>(null);
  const trackInputRef = useRef<HTMLInputElement | null>(null);

  const [trackOpen, setTrackOpen] = useState(false);
  const [tNum, setTNum] = useState('');
  const [tBusy, setTBusy] = useState(false);
  const [tResult, setTResult] = useState<PublicConcernTrack | null>(null);
  const [tErr, setTErr] = useState<string | null>(null);

  const runTrackLookup = async (numToSearch: string) => {
    setTErr(null);
    setTResult(null);
    setTBusy(true);
    try {
      const res = await trackConcern(numToSearch);
      setTResult(res);
    } catch (err) {
      setTErr(
        err instanceof Error ? err.message : 'لم يُعثر على رقم بهذه الصيغة.'
      );
    } finally {
      setTBusy(false);
    }
  };

  useEffect(() => {
    if (initialTrackNum) {
      setTrackOpen(true);
      setTNum(initialTrackNum);
      void runTrackLookup(initialTrackNum);
      setTimeout(() => {
        trackSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
      onClearInitialTrackNum?.();
    }
  }, [initialTrackNum, onClearInitialTrackNum]);

  const handleTrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!tNum.trim()) return;
    void runTrackLookup(tNum);
  };

  const openTracking = () => {
    setTrackOpen(true);
    setTimeout(() => {
      trackSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      trackInputRef.current?.focus();
    }, 80);
  };

  const coreSections: Array<{
    title: string;
    desc: string;
    onClick: () => void;
    actionLabel: string;
    active?: boolean;
    Icon: typeof BookOpen;
  }> = [
    {
      title: 'التعريف بالجودة',
      desc: 'مبادئ وتحديثات نموذج ISO 9001:2026 ودورة التحسين المستمر',
      onClick: () => onNavigate('about'),
      actionLabel: 'فتح القسم',
      Icon: BookOpen,
    },
    {
      title: 'سياسة الجودة',
      desc: 'الالتزامات الرسمية للجامعة بثلاث لغات مع إمكانية التحميل والطباعة',
      onClick: () => onNavigate('policy'),
      actionLabel: 'فتح القسم',
      Icon: ScrollText,
    },
    {
      title: 'فضاء الطلبة',
      desc: 'الاستبيانات، طرح الانشغالات، وصندوق الاقتراحات',
      onClick: () => onNavigate('students'),
      actionLabel: 'دخول الفضاء',
      Icon: GraduationCap,
    },
    {
      title: 'فضاء متابعة الانشغالات',
      desc: 'الاستعلام الفوري عن حالة معالجة انشغالك برقم المتابعة',
      onClick: openTracking,
      actionLabel: 'متابعة الآن',
      active: trackOpen,
      Icon: Search,
    },
  ];

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#091D34] via-[#0F2A4A] to-[#153A63] py-14 text-white sm:py-20">
        {/* Architectural Ambient Glow & Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(196,145,36,0.18),transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(ellipse_at_bottom,rgba(14,124,126,0.22),transparent_70%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
        >
          <defs>
            <pattern
              id="grid-pattern"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="white"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid-pattern)" />
        </svg>

        <div className="relative mx-auto max-w-[1160px] px-4 text-center sm:px-6">
          {/* Circular University Crest Frame */}
          <div className="mb-6 flex justify-center">
            <div className="relative inline-flex items-center justify-center rounded-full p-2 ring-1 ring-white/15">
              <UniversityCrest logoUrl={logoUrl} size="lg" />
            </div>
          </div>

          <p className="mb-3 text-xs font-medium tracking-wide text-[#E7D4A3] sm:text-sm">
            ISO 9001:2026 <span aria-hidden="true">·</span> نظام إدارة الجودة{' '}
            <span aria-hidden="true">·</span> جامعة عمار ثليجي بالأغواط
          </p>

          <h1 className="mx-auto max-w-3xl text-balance font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            معاً من أجل جامعة ذات جودة
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
            الجودة ثقافة، مسؤولية مشتركة، والتزام بالتحسين المستمر في كلية
            التكنولوجيا.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('policy')}
              className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#C49124] px-7 py-2.5 text-sm font-bold text-[#111827] shadow-[0_6px_18px_rgba(196,145,36,0.28)] transition-all duration-150 hover:bg-[#D29E2D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C49124]"
            >
              سياسة الجودة للجامعة
            </button>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-white/35 bg-white/8 px-7 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-all duration-150 hover:border-white/60 hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              فضاء الطلبة
            </button>
          </div>
        </div>
      </section>

      {/* Live Quality Portal Metrics Strip */}
      <section className="border-b border-[#DDE4EE] bg-white shadow-[0_2px_10px_rgba(15,42,74,0.03)]">
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 divide-y divide-[#DDE4EE] px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:divide-x-reverse sm:px-6">
          <div className="flex items-center justify-between py-5 sm:justify-center sm:gap-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-[#546374]">
                الاستبيانات المسجلة
              </span>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#0F2A4A]">
              {stats ? stats.totalSurveys : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between py-5 sm:justify-center sm:gap-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2F8] text-[#0F2A4A]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-[#546374]">
                الانشغالات المعالجة
              </span>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#0F2A4A]">
              {stats ? `${stats.resolvedConcerns} / ${stats.totalConcerns}` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between py-5 sm:justify-center sm:gap-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FDF6E4] text-[#9A6F12]">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-[#546374]">
                مؤشر الرضا العام
              </span>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#0E7C7E]">
              {stats && stats.overallSatisfaction !== null
                ? `${stats.overallSatisfaction}%`
                : '--%'}
            </span>
          </div>
        </div>
      </section>

      {/* Active Survey Notification (shown when admin activates one or more surveys) */}
      {activeSurveys.length > 0 && (
        <section
          aria-label="إشعار الاستبيانات المفعّلة"
          className="mx-auto max-w-[1160px] px-4 pt-8 sm:px-6"
        >
          <div className="rounded-xl border border-[#C49124]/45 bg-gradient-to-l from-[#FFFDF7] via-white to-[#F2FAF9] p-5 shadow-[0_6px_22px_rgba(15,42,74,0.06)] sm:p-6">
            <div className="flex flex-wrap items-start gap-4 border-b border-[#EFE6CE] pb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF6E4] text-[#9A6F12]">
                <BellRing className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#9A6F12]">
                  إشعار هام للطلبة
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-[#0F2A4A] sm:text-xl">
                  {activeSurveys.length === 1
                    ? 'تم تفعيل استبيان جديد للمشاركة'
                    : `تتوفر ${activeSurveys.length} استبيانات مفعّلة للمشاركة`}
                </h2>
                <p className="mt-1 text-sm text-[#546374]">
                  يمكنك الدخول مباشرة إلى الاستبيان المفعّل وتعبئة إجابتك في خطوة واحدة.
                </p>
              </div>
            </div>

            <div
              className={`mt-4 grid grid-cols-1 gap-3 ${
                activeSurveys.length > 1 ? 'sm:grid-cols-2 lg:grid-cols-3' : ''
              }`}
            >
              {activeSurveys.map((survey) => (
                <button
                  key={survey.id}
                  type="button"
                  onClick={() => onOpenSurvey(survey.id)}
                  className="group flex w-full items-center justify-between gap-4 rounded-xl border border-[#DDE4EE] bg-white px-4 py-3.5 text-start shadow-[0_2px_8px_rgba(15,42,74,0.03)] transition-all duration-150 hover:border-[#0E7C7E] hover:bg-[#F7FCFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7C7E]"
                >
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#0F2A4A] sm:text-base">
                      {survey.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#546374] tabular-nums">
                      عدد الفقرات: {survey.items.length}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0E7C7E] px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-[#0B6668]">
                    <span>الدخول للإجابة</span>
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Core Portal Sections */}
      <section className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6">
        <div className="mb-8 border-b border-[#DDE4EE] pb-4">
          <p className="text-xs font-semibold text-[#0E7C7E]">
            كلية التكنولوجيا · جامعة عمار ثليجي بالأغواط
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
            أقسام البوابة
          </h2>
          <p className="mt-1.5 text-sm text-[#546374] sm:text-base">
            اختر أحد الأقسام أو الفضاءات لعرض محتواه.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {coreSections.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.onClick}
                className={`group relative flex flex-col items-start overflow-hidden rounded-xl border p-6 text-start shadow-[0_2px_10px_rgba(15,42,74,0.04)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(15,42,74,0.09)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7C7E] ${
                  item.active
                    ? 'border-[#0E7C7E] bg-[#EAF4F4]/70'
                    : 'border-[#DDE4EE] bg-white hover:border-[#0E7C7E]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 transition-opacity duration-200 ${
                    item.active
                      ? 'bg-[#0E7C7E] opacity-100'
                      : 'bg-gradient-to-l from-[#0E7C7E] to-[#C49124] opacity-0 group-hover:opacity-100'
                  }`}
                />
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors duration-200 ${
                    item.active
                      ? 'bg-[#0E7C7E] text-white'
                      : 'bg-[#EAF4F4] text-[#0E7C7E] group-hover:bg-[#0E7C7E] group-hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#0F2A4A]">
                  {item.title}
                </h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#546374]">
                  {item.desc}
                </p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C7E] transition-transform duration-150 group-hover:-translate-x-1">
                  {item.actionLabel}
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Concern Tracking Space (shown only when clicked) */}
      {trackOpen && (
        <section
          id="track-concern"
          ref={trackSectionRef}
          className="mx-auto max-w-[1160px] px-4 pb-16 sm:px-6"
        >
          <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_6px_22px_rgba(15,42,74,0.06)] sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF2F8] pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F2A4A] sm:text-2xl">
                  فضاء متابعة الانشغالات
                </h2>
                <p className="mt-1 text-sm text-[#546374]">
                  أدخل رقم المتابعة الذي استلمته عند إرسال انشغالك لمعرفة حالته
                  الحالية ورد خلية الجودة.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('students', 'concern')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-[#F4F7FB] px-4 py-2 text-xs font-semibold text-[#0F2A4A] transition-colors hover:bg-[#E8EEF6]"
                >
                  <span>طرح انشغال جديد</span>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setTrackOpen(false)}
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-[#DDE4EE] bg-white px-4 py-2 text-xs font-semibold text-[#546374] transition-colors hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
                >
                  إغلاق
                </button>
              </div>
            </div>

            <form
              onSubmit={handleTrackSubmit}
              className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label
                  htmlFor="homeTrackNum"
                  className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                >
                  رقم المتابعة
                </label>
                <input
                  ref={trackInputRef}
                  id="homeTrackNum"
                  type="text"
                  required
                  dir="ltr"
                  value={tNum}
                  onChange={(e) => setTNum(e.target.value)}
                  placeholder="QC-2026-0001"
                  className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 font-mono text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={tBusy}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0E7C7E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{tBusy ? 'جاري البحث...' : 'بحث عن الحالة'}</span>
              </button>
            </form>

            {tErr && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-[#F0D58A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#6B5200]"
              >
                {tErr}
              </div>
            )}

            {tResult && (
              <div className="mt-6 rounded-xl border border-[#B7D3F5] bg-[#F4F8FE] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE8F8] pb-3">
                  <div>
                    <span className="text-xs text-[#546374]">رقم المتابعة</span>
                    <p className="font-mono text-lg font-bold text-[#0F2A4A]">
                      {tResult.num}
                    </p>
                  </div>
                  <StatusIndicator status={tResult.status} />
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-[#546374]">النوع</dt>
                    <dd className="mt-0.5 font-semibold text-[#0F2A4A]">
                      {tResult.type}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#546374]">القسم</dt>
                    <dd className="mt-0.5 font-semibold text-[#0F2A4A]">
                      {tResult.dept}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#546374]">آخر تحديث</dt>
                    <dd className="mt-0.5 font-mono text-xs tabular-nums text-[#0F2A4A]">
                      {new Date(tResult.updatedAt).toLocaleDateString('ar-DZ')}
                    </dd>
                  </div>
                </dl>

                {tResult.adminNote && (
                  <div className="mt-4 border-t border-[#DCE8F8] pt-3 text-sm">
                    <span className="text-xs font-semibold text-[#0F2A4A]">
                      ملاحظة خلية الجودة:
                    </span>
                    <p className="mt-1 text-[#1B2733]">{tResult.adminNote}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
