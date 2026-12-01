import { ISO_2026_UPDATES, ISO_PRINCIPLES, PDCA_CYCLE } from '../data/portalContent';

export function AboutView() {
  return (
    <section className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      {/* Intro Header */}
      <div className="mb-10 max-w-3xl">
        <p className="text-xs font-semibold text-[#0E7C7E]">
          ISO 9001:2026 <span aria-hidden="true">·</span> نظام إدارة الجودة
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
          التعريف بالجودة وفق نموذج ISO 9001:2026
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#546374] sm:text-base">
          تعتمد بوابة الجودة بكلية التكنولوجيا الإطار المرجعي لإصدار{' '}
          <strong className="font-semibold text-[#0F2A4A]">ISO 9001:2026</strong>
          ، الذي يحافظ على المبادئ السبعة الأساسية لإدارة الجودة ودورة التحسين
          المستمر (PDCA)، ويضيف تركيزاً صريحاً على ثقافة الجودة والسلوك
          الأخلاقي، واعتبارات تغير المناخ، والفصل المنهجي بين المخاطر والفرص،
          وتعزيز المعرفة المؤسسية.
        </p>
      </div>

      {/* 7 Quality Management Principles */}
      <div className="mb-12">
        <div className="mb-5">
          <h2 className="font-display text-xl font-bold text-[#0F2A4A] sm:text-2xl">
            المبادئ السبعة لإدارة الجودة
          </h2>
          <p className="mt-1 text-sm text-[#546374]">
            الركائز الأساسية التي يقوم عليها نظام تسيير الجودة في مواصفة ISO
            9001:2026.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ISO_PRINCIPLES.map((principle) => (
            <article
              key={principle.code}
              className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_10px_rgba(15,42,74,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0E7C7E]/60 hover:shadow-[0_8px_20px_rgba(15,42,74,0.07)]"
            >
              <div className="flex items-baseline justify-between border-b border-[#EEF2F8] pb-3">
                <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                  {principle.title}
                </h3>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#0E7C7E]">
                  {principle.code}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#546374]">
                {principle.desc}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Key Updates in ISO 9001:2026 */}
      <div className="mb-12 border-t border-[#DDE4EE] pt-10">
        <div className="mb-5">
          <h2 className="font-display text-xl font-bold text-[#0F2A4A] sm:text-2xl">
            أبرز مرتكزات وتحديثات ISO 9001:2026
          </h2>
          <p className="mt-1 text-sm text-[#546374]">
            المجالات المحدّثة في إصدار 2026 وتطبيقاتها في الوسط الجامعي
            والمخبري.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ISO_2026_UPDATES.map((item) => (
            <article
              key={item.clause}
              className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_10px_rgba(15,42,74,0.04)] transition-all duration-150 hover:border-[#0E7C7E]/60"
            >
              <p className="font-mono text-xs font-semibold text-[#0E7C7E]">
                {item.clause}
              </p>
              <h3 className="mt-1.5 font-display text-lg font-bold text-[#0F2A4A]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#546374]">
                {item.desc}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* PDCA Cycle */}
      <div className="border-t border-[#DDE4EE] pt-10">
        <div className="mb-5">
          <h2 className="font-display text-xl font-bold text-[#0F2A4A] sm:text-2xl">
            دورة التحسين المستمر (PDCA)
          </h2>
          <p className="mt-1 text-sm text-[#546374]">
            المنهجية الدائرية المعتمدة في ISO 9001:2026 لضبط العمليات وتحسين
            الأداء.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PDCA_CYCLE.map((phase) => (
            <div
              key={phase.step}
              className="rounded-xl border border-[#DDE4EE] bg-white p-5 shadow-[0_2px_10px_rgba(15,42,74,0.04)]"
            >
              <div className="flex items-center justify-between border-b border-[#EEF2F8] pb-3">
                <h3 className="font-display text-base font-bold text-[#0F2A4A]">
                  {phase.title}
                </h3>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2A4A] font-mono text-sm font-bold text-white">
                  {phase.step}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#546374]">
                {phase.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
