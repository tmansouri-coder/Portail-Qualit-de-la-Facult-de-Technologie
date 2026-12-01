import { Eye, Star, X } from 'lucide-react';
import { useEffect } from 'react';
import { LIKERT_SCALE_OPTIONS } from '../data/portalContent';
import type { SurveyEntry, SurveyTemplate } from '../types/portal';

interface SurveyPreviewModalProps {
  survey: SurveyEntry | null;
  template?: SurveyTemplate | null;
  onClose: () => void;
}

const LIKERT_LABEL_BY_VALUE: Record<number, string> = Object.fromEntries(
  LIKERT_SCALE_OPTIONS.map((opt) => [opt.value, opt.label])
);

export function SurveyPreviewModal({
  survey,
  template,
  onClose,
}: SurveyPreviewModalProps) {
  useEffect(() => {
    if (!survey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [survey, onClose]);

  if (!survey) return null;

  const isLikert =
    template?.mode === 'likert' ||
    (!template && survey.type === 'الاستبيان المشترك');
  const percent = Math.round((survey.avg / 5) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="survey-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091D34]/65 px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#DDE4EE] bg-white shadow-[0_20px_50px_rgba(10,31,56,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F8] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
              <Eye className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#0E7C7E]">
                معاينة استبيان مرسل
              </p>
              <h2
                id="survey-preview-title"
                className="font-display text-lg font-bold text-[#0F2A4A]"
              >
                {survey.type}
              </h2>
            </div>
          </div>

          <button
            type="button"
            aria-label="إغلاق المعاينة"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#546374] transition-colors hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Student & Submission Details */}
          <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#DDE4EE] bg-[#F4F7FB] p-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <dt className="text-xs text-[#546374]">القسم</dt>
              <dd className="mt-0.5 font-semibold text-[#0F2A4A]">
                {survey.dept}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#546374]">المستوى</dt>
              <dd className="mt-0.5 font-semibold text-[#0F2A4A]">
                {survey.lvl}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#546374]">التخصص</dt>
              <dd className="mt-0.5 font-semibold text-[#0F2A4A]">
                {survey.spec || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#546374]">بطاقة الطالب</dt>
              <dd className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F2A4A]">
                {survey.studentCardId || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#546374]">نسبة الرضا</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0E7C7E]">
                {percent}% ({survey.avg.toFixed(1)}/5)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#546374]">التاريخ</dt>
              <dd className="mt-0.5 font-mono text-xs tabular-nums text-[#546374]">
                {new Date(survey.date).toLocaleDateString('ar-DZ')}
              </dd>
            </div>
          </dl>

          {/* Items & Answers Table */}
          <div className="overflow-hidden rounded-xl border border-[#DDE4EE]">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DDE4EE] bg-[#F4F7FB] text-xs font-bold text-[#0F2A4A]">
                  <th className="w-12 px-3 py-3 text-center">الرقم</th>
                  <th className="px-4 py-3 text-start">المعيار / الفقرة</th>
                  <th className="w-44 px-4 py-3 text-start">الإجابة المسجلة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F8]">
                {survey.scores.map((score, idx) => {
                  const questionLabel =
                    template?.items[idx] ?? `الفقرة رقم ${idx + 1}`;
                  const likertText = LIKERT_LABEL_BY_VALUE[score];
                  return (
                    <tr key={idx} className="bg-white">
                      <td className="px-3 py-3 text-center font-mono text-xs font-bold tabular-nums text-[#0E7C7E]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0F2A4A]">
                        {questionLabel}
                      </td>
                      <td className="px-4 py-3">
                        {isLikert && likertText ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1B2733]">
                              {likertText}
                            </span>
                            <span className="font-mono text-xs tabular-nums text-[#546374]">
                              ({score}/5)
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <div
                              className="flex items-center gap-0.5"
                              aria-hidden="true"
                            >
                              {[1, 2, 3, 4, 5].map((starVal) => (
                                <Star
                                  key={starVal}
                                  className={`h-4 w-4 ${
                                    starVal <= score
                                      ? 'fill-[#C49124] text-[#C49124]'
                                      : 'text-[#CBD5E1]'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="font-mono text-xs font-semibold tabular-nums text-[#0F2A4A]">
                              {score}/5
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Student Note */}
          {survey.note && (
            <div className="rounded-xl border border-[#DDE4EE] bg-[#FAFBFD] p-4">
              <p className="text-xs font-semibold text-[#0F2A4A]">
                ملاحظات إضافية من الطالب
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1B2733]">
                {survey.note}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#EEF2F8] bg-[#FAFBFD] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0F2A4A] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#173A63]"
          >
            إغلاق المعاينة
          </button>
        </div>
      </div>
    </div>
  );
}
