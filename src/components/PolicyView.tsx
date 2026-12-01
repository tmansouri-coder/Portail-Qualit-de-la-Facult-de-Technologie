import { Download, FileText, Printer } from 'lucide-react';
import { useState } from 'react';
import { QUALITY_POLICY } from '../data/portalContent';
import type { PolicyLang, PortalMeta } from '../types/portal';
import { UniversityCrest } from './UniversityCrest';

interface PolicyViewProps {
  meta: PortalMeta;
}

const DOC_SECTION_LABELS: Record<
  PolicyLang,
  {
    heading: string;
    updatedLabel: string;
    downloadLabel: string;
    otherAvailableLabel: string;
  }
> = {
  ar: {
    heading: 'الوثيقة الرسمية المعتمدة لسياسة الجودة (العربية)',
    updatedLabel: 'آخر تحديث',
    downloadLabel: 'تحميل الوثيقة الرسمية',
    otherAvailableLabel: 'تتوفر وثائق رسمية مستوردة باللغات التالية:',
  },
  fr: {
    heading: 'Document officiel de la politique qualité (Français)',
    updatedLabel: 'Dernière mise à jour',
    downloadLabel: 'Télécharger le document officiel',
    otherAvailableLabel:
      'Des documents officiels importés sont disponibles dans les langues suivantes :',
  },
  en: {
    heading: 'Official Quality Policy Document (English)',
    updatedLabel: 'Last updated',
    downloadLabel: 'Download Official Document',
    otherAvailableLabel:
      'Official imported documents are available in the following languages:',
  },
};

function buildPolicySectionHtml(lang: PolicyLang): string {
  const data = QUALITY_POLICY[lang];
  const align = data.dir === 'rtl' ? 'right' : 'left';
  return `<div dir="${data.dir}" lang="${lang}" style="text-align:${align};font-family:Arial,Tahoma,sans-serif">
    <h1>${data.title}</h1>
    <p><i>${data.sub}</i></p>
    <h2>${data.heading}</h2>
    <ol>${data.items.map((item) => `<li>${item}</li>`).join('')}</ol>
  </div>`;
}

function downloadWordDoc(htmlBody: string, filename: string): void {
  const doc =
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">' +
    '<head><meta charset="utf-8"><title>Quality Policy</title></head>' +
    `<body>${htmlBody}</body></html>`;
  const blob = new Blob(['\ufeff' + doc], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function PolicyView({ meta }: PolicyViewProps) {
  const [lang, setLang] = useState<PolicyLang>('ar');
  const current = QUALITY_POLICY[lang];
  const docLabels = DOC_SECTION_LABELS[lang];

  const policyDoc = meta.policyDocuments[lang];
  const policyDownloadUrl = policyDoc
    ? `${policyDoc.url}${policyDoc.url.includes('?') ? '&' : '?'}download=1`
    : null;

  const availableOtherLangs = (['ar', 'fr', 'en'] as PolicyLang[]).filter(
    (code) => code !== lang && Boolean(meta.policyDocuments[code])
  );

  return (
    <section className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      {/* Interactive Language Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <div
          role="tablist"
          aria-label="لغة وثيقة سياسة الجودة"
          className="inline-flex rounded-lg border border-[#DDE4EE] bg-[#E8EEF6] p-1"
        >
          {(['ar', 'fr', 'en'] as PolicyLang[]).map((code) => {
            const active = lang === code;
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLang(code)}
                className={`min-h-[40px] rounded-md px-5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? 'bg-[#0F2A4A] text-white shadow-xs'
                    : 'text-[#0F2A4A] hover:bg-white/60'
                }`}
              >
                {QUALITY_POLICY[code].name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Policy Document Surface */}
      <article
        dir={current.dir}
        lang={lang}
        className={`print-only-card rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_4px_18px_rgba(15,42,74,0.05)] sm:p-10 ${
          current.dir === 'rtl' ? 'text-right' : 'text-left'
        }`}
      >
        <div className="flex flex-wrap items-center gap-5 border-b border-[#DDE4EE] pb-6">
          <UniversityCrest logoUrl={meta.logoUrl} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-wide text-[#0E7C7E]">
              ISO 9001:2026 · جامعة عمار ثليجي بالأغواط · كلية التكنولوجيا
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
              {current.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#546374] sm:text-base">
              {current.sub}
            </p>
          </div>
        </div>

        <div className="mt-6 max-w-3xl">
          <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
            {current.heading}
          </h2>
          <ol className="mt-4 list-decimal space-y-3 ps-5 text-sm leading-relaxed text-[#1B2733] sm:text-base">
            {current.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-[#EEF2F8] pt-6 no-print">
          <button
            type="button"
            onClick={() =>
              downloadWordDoc(
                buildPolicySectionHtml(lang),
                `quality-policy-${lang}.doc`
              )
            }
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E7C7E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{current.dlLabel}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadWordDoc(
                (['ar', 'fr', 'en'] as PolicyLang[])
                  .map(buildPolicySectionHtml)
                  .join('<br style="page-break-before:always">'),
                'quality-policy-ar-fr-en.doc'
              )
            }
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#DDE4EE] bg-[#F4F7FB] px-5 py-2 text-sm font-semibold text-[#0F2A4A] transition-colors hover:bg-[#E8EEF6]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{current.dlAllLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#DDE4EE] bg-white px-5 py-2 text-sm font-semibold text-[#0F2A4A] transition-colors hover:bg-[#F4F7FB]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{current.printLabel}</span>
          </button>
        </div>

        <p className="mt-5 text-xs text-[#546374]">{current.note}</p>
      </article>

      {/* Official Imported Quality Policy Document for the Active Language */}
      {policyDoc ? (
        <div
          dir={current.dir}
          lang={lang}
          className="mt-8 rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_4px_18px_rgba(15,42,74,0.05)] sm:p-8 no-print"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF2F8] pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
                  {docLabels.heading}
                </h2>
                <p className="mt-0.5 text-xs text-[#546374]">
                  {policyDoc.originalName} · {docLabels.updatedLabel}:{' '}
                  <span className="font-mono tabular-nums">
                    {new Date(policyDoc.updatedAt).toLocaleDateString(
                      lang === 'ar'
                        ? 'ar-DZ'
                        : lang === 'fr'
                          ? 'fr-FR'
                          : 'en-GB'
                    )}
                  </span>
                </p>
              </div>
            </div>

            {policyDownloadUrl && (
              <a
                href={policyDownloadUrl}
                download={policyDoc.originalName}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F2A4A] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#173A63]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{docLabels.downloadLabel}</span>
              </a>
            )}
          </div>

          <div className="mt-6 overflow-hidden rounded-lg border border-[#DDE4EE] bg-[#F8FAFC]">
            {policyDoc.mimeType === 'application/pdf' ? (
              <iframe
                src={policyDoc.url}
                title={policyDoc.originalName}
                className="h-[580px] w-full border-0"
              />
            ) : (
              <div className="flex justify-center p-4">
                <img
                  src={policyDoc.url}
                  alt={policyDoc.originalName}
                  className="max-h-[720px] w-auto rounded-lg object-contain shadow-xs"
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        availableOtherLangs.length > 0 && (
          <div
            dir={current.dir}
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE4EE] bg-white px-5 py-4 text-sm text-[#546374] shadow-[0_2px_10px_rgba(15,42,74,0.03)] no-print"
          >
            <span>{docLabels.otherAvailableLabel}</span>
            <div className="flex flex-wrap items-center gap-2">
              {availableOtherLangs.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className="min-h-[36px] rounded-lg border border-[#DDE4EE] bg-[#F4F7FB] px-3.5 py-1.5 text-xs font-semibold text-[#0F2A4A] transition-colors hover:border-[#0E7C7E] hover:bg-[#EAF4F4]"
                >
                  {QUALITY_POLICY[code].name}
                </button>
              ))}
            </div>
          </div>
        )
      )}
    </section>
  );
}
