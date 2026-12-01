import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { FAQS } from '../data/portalContent';

export function FaqView() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
          الأسئلة الشائعة
        </h1>
        <p className="mt-2 text-sm text-[#546374] sm:text-base">
          إجابات واضحة عن آليات المشاركة في الاستبيانات ومتابعة الانشغالات.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className={`rounded-xl border bg-white shadow-[0_2px_10px_rgba(15,42,74,0.04)] transition-colors ${
                isOpen ? 'border-[#0E7C7E]/60' : 'border-[#DDE4EE]'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-4 text-start font-display text-base font-bold text-[#0F2A4A] transition-colors hover:text-[#0E7C7E]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#546374] transition-transform duration-150 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#EEF2F8] px-6 py-4 text-sm leading-relaxed text-[#546374]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
