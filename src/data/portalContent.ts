import type { ConcernStatus, PolicyLang } from '../types/portal';

export const LIKERT_SCALE_OPTIONS = [
  { value: 5, label: 'أتفق بشدة' },
  { value: 4, label: 'أتفق' },
  { value: 3, label: 'محايد' },
  { value: 2, label: 'لا أتفق' },
  { value: 1, label: 'لا أتفق بشدة' },
] as const;

export const LIKERT_SURVEY_TYPES = new Set<string>(['الاستبيان المشترك']);

export const SURVEY_DEFINITIONS: Record<string, string[]> = {
  'الاستبيان المشترك': [
    'هل وجدت كل التسهيلات من طرف الإدارة عند الدخول الجامعي',
    'هل تحصلت على الشهادة المدرسية وبطاقة الطالب مباشرة بعد التحاقك بالجامعة',
    'هل التواصل مع الإدارة كان سهلا',
    'تعامل الأساتذة مع الطلبة هل هو في متناولكم',
    'هل تحصلت على إيميلك المهني',
    'هل تصلك المعلومات بسرعة في إيميلك المهني',
    'هل توفر إدارة الكلية فرص التواصل الاجتماعي مع الطلبة',
  ],
  'رضا الطلبة عن التكوين': [
    'جودة التدريس',
    'وضوح الأهداف البيداغوجية',
    'التواصل مع الأساتذة',
    'جودة التقييم والامتحانات',
  ],
  'تقييم المقاييس': [
    'ملاءمة المحتوى لسوق العمل',
    'تنظيم المادة العلمية',
    'التوازن بين النظري والتطبيقي',
  ],
  'تقييم أداء الخدمات الإدارية': [
    'حسن الاستقبال',
    'سرعة المعاملات',
    'وضوح الإجراءات',
  ],
  'تقييم المخابر': [
    'جودة التجهيزات',
    'السلامة وظروف العمل',
    'توفر المواد والصيانة',
  ],
  'تقييم المكتبة': [
    'توفر المراجع',
    'جودة الخدمات',
    'ظروف المطالعة',
  ],
  'تقييم المنصات الرقمية': [
    'سهولة الاستعمال',
    'توفر الخدمة',
    'جودة المحتوى الرقمي',
  ],
  'تقييم التربصات': [
    'جودة التأطير',
    'المتابعة البيداغوجية',
    'الفائدة المهنية',
  ],
  'الرضا العام': [
    'الرضا العام عن الكلية',
    'الاستعداد للتوصية بالكلية',
  ],
};

export const DEPARTMENTS = [
  'الإلكترونيك',
  'الكهروتقني',
  'الهندسة الميكانيكية',
  'هندسة الطرائق',
  'الجذع المشترك',
] as const;

export const ACADEMIC_LEVELS = [
  'ليسانس 1',
  'ليسانس 2',
  'ليسانس 3',
  'ماستر 1',
  'ماستر 2',
  'دكتوراه',
] as const;

export const CONCERN_TYPES = [
  'مشكل بيداغوجي',
  'مشكل إداري',
  'المخابر والتجهيزات',
  'المكتبة',
  'المنصات الرقمية',
  'التربصات',
  'أخرى',
] as const;

export const CONCERN_STATUSES: ConcernStatus[] = [
  'مستلم',
  'محوَّل',
  'قيد الدراسة',
  'معالَج',
];

export const SUGGESTION_AREAS = [
  'التكوين والبيداغوجيا',
  'الخدمات الإدارية',
  'المخابر',
  'الخدمات الرقمية',
  'أخرى',
] as const;

export const ISO_PRINCIPLES = [
  {
    code: '01',
    title: 'التركيز على المستفيد',
    desc: 'تلبية حاجات الطلبة والشركاء وتجاوز توقعاتهم مع ضمان التواصل الفعّال واستمرارية الخدمات.',
  },
  {
    code: '02',
    title: 'القيادة وثقافة الجودة',
    desc: 'توحيد الرؤية والتوجهات وترسيخ ثقافة الجودة والسلوك الأخلاقي على كافة المستويات.',
  },
  {
    code: '03',
    title: 'مشاركة الأفراد',
    desc: 'إشراك الطلبة والأساتذة والموظفين وتمكينهم مع الوعي بمسؤولياتهم الأخلاقية وجودة الأداء.',
  },
  {
    code: '04',
    title: 'منهج العمليات',
    desc: 'تسيير الأنشطة البيداغوجية والإدارية والمخبرية كعمليات مترابطة لتحقيق نتائج متسقة.',
  },
  {
    code: '05',
    title: 'التحسين المستمر',
    desc: 'السعي المنهجي الدائم نحو تطوير التكوين والخدمات ومعالجة الانشغالات بفاعلية.',
  },
  {
    code: '06',
    title: 'القرار المبني على الأدلة',
    desc: 'الاعتماد على البيانات والمؤشرات ونتائج الاستبيانات والتدقيق الداخلي في اتخاذ القرار.',
  },
  {
    code: '07',
    title: 'إدارة العلاقات',
    desc: 'تعزيز التعاون المسؤول والمرن مع الأطراف المعنية والمحيط الاقتصادي والاجتماعي.',
  },
] as const;

export const ISO_2026_UPDATES = [
  {
    clause: 'البند 5.1.1 و 7.3',
    title: 'ثقافة الجودة والسلوك الأخلاقي',
    desc: 'تُلزم مواصفة ISO 9001:2026 القيادة بترسيخ ثقافة الجودة والنزاهة والسلوك الأخلاقي، مع وعي كل فاعل بدوره في ذلك.',
  },
  {
    clause: 'البند 4.1 و 4.2',
    title: 'السياق التنظيمي وتغير المناخ',
    desc: 'دمج اعتبارات تغير المناخ والاستدامة ضمن تحليل سياق المؤسسة، وتحديد متطلبات الأطراف المعنية التي يتبناها النظام.',
  },
  {
    clause: 'البند 6.1 و 6.3',
    title: 'الفصل بين المخاطر والفرص وإدارة التغيير',
    desc: 'تخصيص معالجة مستقلة وخطط عملية للفرص التطويرية، وتأطير التغييرات البيداغوجية والإدارية بالتواصل والمتابعة.',
  },
  {
    clause: 'البند 7.1.4 و 7.1.6',
    title: 'المعرفة المؤسسية وبيئة العمل',
    desc: 'ربط بيئة العمل بالثقافة الأخلاقية، وتوسيع إدارة المعرفة المؤسسية لضمان حفظ الخبرات وتناقلها عبر الأقسام والمخابر.',
  },
  {
    clause: 'البند 8 و 9 و 10',
    title: 'مرونة العمليات ومراجعة الأداء',
    desc: 'تعزيز خطط الطوارئ واستمرارية الخدمات الرقمية، وتوجيه التدقيق الداخلي ومراجعة الإدارة نحو مؤشرات التحسين المستمر.',
  },
] as const;

export const PDCA_CYCLE = [
  {
    step: 'P',
    title: 'خطّط (Plan)',
    desc: 'تحديد أهداف الجودة، تحليل السياق والمخاطر والفرص في الكلية.',
  },
  {
    step: 'D',
    title: 'نفّذ (Do)',
    desc: 'تطبيق البرامج البيداغوجية وتقديم الخدمات الإدارية والمخبرية وفق المعايير.',
  },
  {
    step: 'C',
    title: 'تحقّق (Check)',
    desc: 'قياس الرضا عبر الاستبيانات ومتابعة مؤشرات الأداء والتدقيق الداخلي.',
  },
  {
    step: 'A',
    title: 'حسّن (Act)',
    desc: 'اتخاذ الإجراءات التصحيحية وتعميم الممارسات الناجحة للارتقاء المستمر.',
  },
] as const;

export interface PolicyLocaleData {
  dir: 'rtl' | 'ltr';
  name: string;
  title: string;
  sub: string;
  heading: string;
  items: string[];
  dlLabel: string;
  dlAllLabel: string;
  printLabel: string;
  note: string;
}

export const QUALITY_POLICY: Record<PolicyLang, PolicyLocaleData> = {
  ar: {
    dir: 'rtl',
    name: 'العربية',
    title: 'سياسة الجودة للجامعة',
    sub: 'الوثيقة الرسمية الممضاة من طرف مدير الجامعة.',
    heading: 'التزامات الجامعة',
    items: [
      'تحسين جودة التكوين والبحث العلمي والخدمات باستمرار.',
      'الاستماع إلى الطلبة وإشراكهم في التقييم والتطوير.',
      'التقيد بالمتطلبات القانونية والتنظيمية المعمول بها.',
      'توفير الموارد والتجهيزات اللازمة لبيئة تعليمية آمنة.',
      'قياس الأداء ونشر نتائج التحسين بشفافية.',
    ],
    dlLabel: 'تحميل (العربية)',
    dlAllLabel: 'تحميل بالثلاث لغات',
    printLabel: 'طباعة / PDF',
    note: '* النص أعلاه صياغة توضيحية، يُستبدل بنص الوثيقة الرسمية المعتمدة الممضاة.',
  },
  fr: {
    dir: 'ltr',
    name: 'Français',
    title: "Politique qualité de l'université",
    sub: "Document officiel signé par le Directeur de l'université.",
    heading: "Engagements de l'université",
    items: [
      'Améliorer en continu la qualité de la formation, de la recherche scientifique et des services.',
      "Écouter les étudiants et les associer à l'évaluation et au développement.",
      'Respecter les exigences légales et réglementaires en vigueur.',
      "Mettre à disposition les ressources et équipements nécessaires à un environnement d'enseignement sûr.",
      'Mesurer la performance et publier les résultats des améliorations en toute transparence.',
    ],
    dlLabel: 'Télécharger (Français)',
    dlAllLabel: 'Télécharger les 3 langues',
    printLabel: 'Imprimer / PDF',
    note: '* Texte à titre indicatif, à remplacer par le document officiel signé.',
  },
  en: {
    dir: 'ltr',
    name: 'English',
    title: 'University Quality Policy',
    sub: 'Official document signed by the Director of the University.',
    heading: "The University's Commitments",
    items: [
      'Continuously improve the quality of training, scientific research and services.',
      'Listen to students and involve them in evaluation and development.',
      'Comply with applicable legal and regulatory requirements.',
      'Provide the resources and equipment needed for a safe learning environment.',
      'Measure performance and publish improvement results transparently.',
    ],
    dlLabel: 'Download (English)',
    dlAllLabel: 'Download all 3 languages',
    printLabel: 'Print / PDF',
    note: '* Illustrative wording, to be replaced by the official signed document.',
  },
};

export const PROCESSING_STEPS = [
  'الطالب يرسل الانشغال عبر البوابة.',
  'يُسجَّل الانشغال آلياً ويُمنح رقم متابعة فريد.',
  'يُحوَّل إلى القسم أو المصلحة المختصة.',
  'تتم دراسته واتخاذ الإجراءات التصحيحية اللازمة.',
  'تُحدَّث الحالة في البوابة ويطلع الطالب على النتيجة.',
] as const;

export const FAQS = [
  {
    q: 'كيف أتابع انشغالي؟',
    a: 'استعمل رقم المتابعة الذي يُمنح لك فور الإرسال (مثل QC-2026-0001) مباشرة في «فضاء متابعة الانشغالات» بالواجهة الرئيسية.',
  },
  {
    q: 'هل تُحفظ خصوصية بياناتي عند إرسال الانشغال؟',
    a: 'نعم، تُحمى البيانات الشخصية ورقم بطاقة الطالب وفق ميثاق الجودة ولا تُنشر الشكاوى الفردية للعموم، ويقتصر الاطلاع عليها على مسؤولي خلية الجودة.',
  },
  {
    q: 'من يطّلع على الاستبيانات؟',
    a: 'مسؤولو خلية الجودة يطّلعون على النتائج المجمّعة والمؤشرات لتحسين جودة التكوين والخدمات.',
  },
  {
    q: 'كم تستغرق معالجة الانشغال؟',
    a: 'يُحوَّل الانشغال مباشرة إلى الجهة المختصة وتُحدَّث حالته مرحلياً (مستلم، محوَّل، قيد الدراسة، معالَج).',
  },
] as const;

export const GOVERNANCE_ROLES = [
  {
    role: 'مدير الجامعة',
    scope: 'الاطلاع على سياسة الجودة والتقارير المجمعة ومؤشرات الأداء.',
  },
  {
    role: 'عميد الكلية',
    scope: 'متابعة مؤشرات الكلية ومستويات الرضا عبر الأقسام.',
  },
  {
    role: 'مسؤولو الجودة',
    scope: 'إدارة الاستبيانات، فرز الانشغالات، ومتابعة خطط التحسين.',
  },
  {
    role: 'رؤساء الأقسام',
    scope: 'معالجة الانشغالات المرتبطة بأقسامهم وتحديث حالاتها.',
  },
  {
    role: 'الطلبة',
    scope: 'المشاركة في الاستبيانات وإرسال الانشغالات والاقتراحات.',
  },
] as const;
