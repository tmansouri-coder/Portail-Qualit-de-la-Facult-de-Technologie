import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

type ConcernStatus = 'مستلم' | 'محوَّل' | 'قيد الدراسة' | 'معالَج';

interface SurveyEntry {
  id: string;
  type: string;
  dept: string;
  lvl: string;
  spec: string;
  studentCardId: string;
  scores: number[];
  avg: number;
  note: string;
  date: string;
}

interface ConcernEntry {
  num: string;
  type: string;
  dept: string;
  studentCardId: string;
  text: string;
  name?: string;
  status: ConcernStatus;
  adminNote?: string;
  date: string;
  updatedAt: string;
}

interface SuggestionEntry {
  id: string;
  area: string;
  text: string;
  from: string;
  date: string;
}

interface StoredLogo {
  fileName: string;
  mimeType: string;
  updatedAt: string;
}

interface StoredPolicyDoc {
  fileName: string;
  originalName: string;
  mimeType: string;
  updatedAt: string;
}

const POLICY_LANGS = ['ar', 'fr', 'en'] as const;
type PolicyLang = (typeof POLICY_LANGS)[number];
const VALID_POLICY_LANGS = new Set<string>(POLICY_LANGS);

type SurveyInputMode = 'likert' | 'stars';

interface SurveyTemplate {
  id: string;
  title: string;
  items: string[];
  mode: SurveyInputMode;
  enabled: boolean;
}

interface PortalDatabase {
  enabledSurveys: string[];
  surveyTemplates: SurveyTemplate[];
  surveys: SurveyEntry[];
  concerns: ConcernEntry[];
  suggestions: SuggestionEntry[];
  logo?: StoredLogo | null;
  policyDocuments?: Partial<Record<PolicyLang, StoredPolicyDoc | null>>;
}

const DEFAULT_SURVEY_TEMPLATES: Array<Omit<SurveyTemplate, 'enabled'>> = [
  {
    id: 'shared-common',
    title: 'الاستبيان المشترك',
    mode: 'likert',
    items: [
      'هل وجدت كل التسهيلات من طرف الإدارة عند الدخول الجامعي',
      'هل تحصلت على الشهادة المدرسية وبطاقة الطالب مباشرة بعد التحاقك بالجامعة',
      'هل التواصل مع الإدارة كان سهلا',
      'تعامل الأساتذة مع الطلبة هل هو في متناولكم',
      'هل تحصلت على إيميلك المهني',
      'هل تصلك المعلومات بسرعة في إيميلك المهني',
      'هل توفر إدارة الكلية فرص التواصل الاجتماعي مع الطلبة',
    ],
  },
  {
    id: 'training-satisfaction',
    title: 'رضا الطلبة عن التكوين',
    mode: 'stars',
    items: [
      'جودة التدريس',
      'وضوح الأهداف البيداغوجية',
      'التواصل مع الأساتذة',
      'جودة التقييم والامتحانات',
    ],
  },
  {
    id: 'courses-evaluation',
    title: 'تقييم المقاييس',
    mode: 'stars',
    items: [
      'ملاءمة المحتوى لسوق العمل',
      'تنظيم المادة العلمية',
      'التوازن بين النظري والتطبيقي',
    ],
  },
  {
    id: 'admin-services',
    title: 'تقييم أداء الخدمات الإدارية',
    mode: 'stars',
    items: ['حسن الاستقبال', 'سرعة المعاملات', 'وضوح الإجراءات'],
  },
  {
    id: 'labs-evaluation',
    title: 'تقييم المخابر',
    mode: 'stars',
    items: [
      'جودة التجهيزات',
      'السلامة وظروف العمل',
      'توفر المواد والصيانة',
    ],
  },
  {
    id: 'library-evaluation',
    title: 'تقييم المكتبة',
    mode: 'stars',
    items: ['توفر المراجع', 'جودة الخدمات', 'ظروف المطالعة'],
  },
  {
    id: 'digital-platforms',
    title: 'تقييم المنصات الرقمية',
    mode: 'stars',
    items: ['سهولة الاستعمال', 'توفر الخدمة', 'جودة المحتوى الرقمي'],
  },
  {
    id: 'internships-evaluation',
    title: 'تقييم التربصات',
    mode: 'stars',
    items: ['جودة التأطير', 'المتابعة البيداغوجية', 'الفائدة المهنية'],
  },
  {
    id: 'overall-satisfaction',
    title: 'الرضا العام',
    mode: 'stars',
    items: ['الرضا العام عن الكلية', 'الاستعداد للتوصية بالكلية'],
  },
];

function createDefaultTemplates(enabledTitles: string[] = []): SurveyTemplate[] {
  const enabledSet = new Set(enabledTitles);
  return DEFAULT_SURVEY_TEMPLATES.map((tpl) => ({
    ...tpl,
    items: [...tpl.items],
    enabled: enabledSet.has(tpl.title),
  }));
}

function normalizeTemplates(
  rawTemplates: unknown,
  legacyEnabledTitles: string[]
): SurveyTemplate[] {
  if (!Array.isArray(rawTemplates) || rawTemplates.length === 0) {
    return createDefaultTemplates(legacyEnabledTitles);
  }
  const normalized: SurveyTemplate[] = [];
  const seenIds = new Set<string>();
  for (const item of rawTemplates) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<SurveyTemplate>;
    const id = cleanText(obj.id, 60);
    const title = cleanText(obj.title, 120);
    const mode: SurveyInputMode = obj.mode === 'likert' ? 'likert' : 'stars';
    const items = Array.isArray(obj.items)
      ? obj.items
          .map((q) => cleanText(q, 250))
          .filter((q) => q.length > 0)
      : [];
    if (!id || !title || items.length === 0 || seenIds.has(id)) continue;
    seenIds.add(id);
    normalized.push({
      id,
      title,
      items,
      mode,
      enabled: Boolean(obj.enabled),
    });
  }
  return normalized.length > 0
    ? normalized
    : createDefaultTemplates(legacyEnabledTitles);
}

const VALID_STATUSES = new Set<ConcernStatus>([
  'مستلم',
  'محوَّل',
  'قيد الدراسة',
  'معالَج',
]);

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'portal-db.json');
const DB_BACKUP_PATH = path.join(DATA_DIR, 'portal-db.backup.json');

type SyncScope =
  | 'connected'
  | 'all'
  | 'stats'
  | 'surveys'
  | 'templates'
  | 'concerns'
  | 'suggestions'
  | 'meta';

const syncClients = new Set<Response>();
let lastSavedAt = new Date().toISOString();

function broadcastSync(scope: SyncScope): void {
  const payload = JSON.stringify({ scope, savedAt: lastSavedAt });
  for (const client of syncClients) {
    try {
      client.write(`event: sync\ndata: ${payload}\n\n`);
    } catch {
      syncClients.delete(client);
    }
  }
}

function parseDbObject(raw: string): PortalDatabase {
  const parsed = JSON.parse(raw) as Partial<PortalDatabase> & {
    policyDocument?: StoredPolicyDoc | null;
  };
  const docs: Partial<Record<PolicyLang, StoredPolicyDoc | null>> = {
    ar: parsed.policyDocuments?.ar ?? parsed.policyDocument ?? null,
    fr: parsed.policyDocuments?.fr ?? null,
    en: parsed.policyDocuments?.en ?? null,
  };
  const legacyEnabled = Array.isArray(parsed.enabledSurveys)
    ? parsed.enabledSurveys.filter((s): s is string => typeof s === 'string')
    : [];
  const surveyTemplates = normalizeTemplates(
    parsed.surveyTemplates,
    legacyEnabled
  );
  const enabledSurveys = surveyTemplates
    .filter((t) => t.enabled)
    .map((t) => t.title);
  return {
    enabledSurveys,
    surveyTemplates,
    surveys: Array.isArray(parsed.surveys) ? parsed.surveys : [],
    concerns: Array.isArray(parsed.concerns) ? parsed.concerns : [],
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    logo: parsed.logo ?? null,
    policyDocuments: docs,
  };
}

function ensureDb(): PortalDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    if (fs.existsSync(DB_BACKUP_PATH)) {
      try {
        const backupRaw = fs.readFileSync(DB_BACKUP_PATH, 'utf8');
        const recovered = parseDbObject(backupRaw);
        fs.writeFileSync(DB_PATH, JSON.stringify(recovered, null, 2), 'utf8');
        lastSavedAt = fs.statSync(DB_BACKUP_PATH).mtime.toISOString();
        return recovered;
      } catch {
        // fall through to fresh DB
      }
    }
    const empty: PortalDatabase = {
      enabledSurveys: [],
      surveyTemplates: createDefaultTemplates([]),
      surveys: [],
      concerns: [],
      suggestions: [],
      logo: null,
      policyDocuments: { ar: null, fr: null, en: null },
    };
    const serialized = JSON.stringify(empty, null, 2);
    fs.writeFileSync(DB_PATH, serialized, 'utf8');
    fs.writeFileSync(DB_BACKUP_PATH, serialized, 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const db = parseDbObject(raw);
    lastSavedAt = fs.statSync(DB_PATH).mtime.toISOString();
    return db;
  } catch {
    if (fs.existsSync(DB_BACKUP_PATH)) {
      try {
        const backupRaw = fs.readFileSync(DB_BACKUP_PATH, 'utf8');
        const recovered = parseDbObject(backupRaw);
        fs.writeFileSync(DB_PATH, JSON.stringify(recovered, null, 2), 'utf8');
        lastSavedAt = new Date().toISOString();
        return recovered;
      } catch {
        // fall through
      }
    }
    return {
      enabledSurveys: [],
      surveyTemplates: createDefaultTemplates([]),
      surveys: [],
      concerns: [],
      suggestions: [],
      logo: null,
      policyDocuments: { ar: null, fr: null, en: null },
    };
  }
}

function buildPublicMeta(db: PortalDatabase) {
  const logoExists =
    db.logo && fs.existsSync(path.join(UPLOADS_DIR, db.logo.fileName));

  const policyDocuments = {
    ar: null as null | {
      url: string;
      originalName: string;
      mimeType: string;
      updatedAt: string;
    },
    fr: null as null | {
      url: string;
      originalName: string;
      mimeType: string;
      updatedAt: string;
    },
    en: null as null | {
      url: string;
      originalName: string;
      mimeType: string;
      updatedAt: string;
    },
  };

  for (const lang of POLICY_LANGS) {
    const doc = db.policyDocuments?.[lang];
    if (doc && fs.existsSync(path.join(UPLOADS_DIR, doc.fileName))) {
      policyDocuments[lang] = {
        url: `/api/policy/document/${lang}?v=${encodeURIComponent(doc.updatedAt)}`,
        originalName: doc.originalName,
        mimeType: doc.mimeType,
        updatedAt: doc.updatedAt,
      };
    }
  }

  return {
    logoUrl:
      logoExists && db.logo
        ? `/api/branding/logo?v=${encodeURIComponent(db.logo.updatedAt)}`
        : null,
    policyDocuments,
  };
}

function parseDataUrl(
  dataUrl: unknown,
  allowedMimes: Record<string, string>,
  maxBytes: number
): { mimeType: string; ext: string; buffer: Buffer } | { error: string } {
  if (typeof dataUrl !== 'string') {
    return { error: 'بيانات الملف غير صالحة.' };
  }
  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    return { error: 'صيغة الملف غير مدعومة.' };
  }
  const mimeType = match[1].toLowerCase();
  const ext = allowedMimes[mimeType];
  if (!ext) {
    return { error: 'نوع الملف غير مسموح به.' };
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    return {
      error: `حجم الملف يتجاوز الحد المسموح (${Math.round(
        maxBytes / (1024 * 1024)
      )} ميغابايت).`,
    };
  }
  return { mimeType, ext, buffer };
}

function saveDb(db: PortalDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const serialized = JSON.stringify(db, null, 2);
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, serialized, 'utf8');
  fs.renameSync(tmpPath, DB_PATH);

  const backupTmpPath = `${DB_BACKUP_PATH}.tmp`;
  fs.writeFileSync(backupTmpPath, serialized, 'utf8');
  fs.renameSync(backupTmpPath, DB_BACKUP_PATH);

  lastSavedAt = new Date().toISOString();
}

function computeStats(db: PortalDatabase) {
  const byType = new Map<string, number[]>();
  for (const s of db.surveys) {
    const arr = byType.get(s.type) ?? [];
    arr.push(s.avg);
    byType.set(s.type, arr);
  }

  const breakdown = Array.from(byType.entries()).map(([type, values]) => {
    const avgOutOf5 = values.reduce((acc, v) => acc + v, 0) / values.length;
    return {
      type,
      percent: Math.round((avgOutOf5 / 5) * 100),
      count: values.length,
    };
  });

  const overallSatisfaction = db.surveys.length
    ? Math.round(
        (db.surveys.reduce((acc, s) => acc + s.avg, 0) /
          db.surveys.length /
          5) *
          100
      )
    : null;

  const resolvedConcerns = db.concerns.filter(
    (c) => c.status === 'معالَج'
  ).length;

  return {
    totalSurveys: db.surveys.length,
    totalConcerns: db.concerns.length,
    resolvedConcerns,
    overallSatisfaction,
    breakdown,
  };
}

const adminSessions = new Map<string, number>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return null;
  }
  return auth.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول أولاً.' });
    return;
  }
  const expiresAt = adminSessions.get(token);
  if (!expiresAt || Date.now() > expiresAt) {
    adminSessions.delete(token);
    res.status(401).json({ error: 'انتهت الجلسة. يرجى إعادة تسجيل الدخول.' });
    return;
  }
  next();
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, savedAt: lastSavedAt });
  });

  app.get('/api/sync/stream', (req, res) => {
    ensureDb();
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    syncClients.add(res);
    const initial = JSON.stringify({ scope: 'connected', savedAt: lastSavedAt });
    res.write(`event: sync\ndata: ${initial}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        syncClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      syncClients.delete(res);
    });
  });

  app.get('/api/portal-meta', (_req, res) => {
    const db = ensureDb();
    res.json(buildPublicMeta(db));
  });

  app.get('/api/branding/logo', (_req, res) => {
    const db = ensureDb();
    if (!db.logo) {
      res.status(404).end();
      return;
    }
    const filePath = path.join(UPLOADS_DIR, db.logo.fileName);
    if (!fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', db.logo.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(filePath);
  });

  app.get('/api/policy/document/:lang', (req, res) => {
    const rawLang = cleanText(req.params.lang, 10).toLowerCase();
    if (!VALID_POLICY_LANGS.has(rawLang)) {
      res.status(400).json({ error: 'لغة الوثيقة غير صالحة.' });
      return;
    }
    const lang = rawLang as PolicyLang;
    const db = ensureDb();
    const doc = db.policyDocuments?.[lang];
    if (!doc) {
      res.status(404).json({ error: 'لا توجد وثيقة مرفوعة لهذه اللغة حالياً.' });
      return;
    }
    const filePath = path.join(UPLOADS_DIR, doc.fileName);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'لا توجد وثيقة مرفوعة لهذه اللغة حالياً.' });
      return;
    }
    const isDownload = req.query.download === '1';
    const safeName = encodeURIComponent(
      doc.originalName || `quality-policy-${lang}`
    );
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${isDownload ? 'attachment' : 'inline'}; filename*=UTF-8''${safeName}`
    );
    res.sendFile(filePath);
  });

  app.get('/api/stats', (_req, res) => {
    const db = ensureDb();
    res.json(computeStats(db));
  });

  app.get('/api/surveys/active', (_req, res) => {
    const db = ensureDb();
    const activeSurveys = db.surveyTemplates.filter((t) => t.enabled);
    res.json({
      surveys: activeSurveys,
      enabledSurveys: activeSurveys.map((t) => t.title),
    });
  });

  app.post('/api/surveys', (req, res) => {
    const surveyId = cleanText(req.body?.surveyId, 60);
    const type = cleanText(req.body?.type, 120);
    const dept = cleanText(req.body?.dept, 100);
    const lvl = cleanText(req.body?.lvl, 80);
    const spec = cleanText(req.body?.spec, 120);
    const studentCardId = cleanText(req.body?.studentCardId, 60);
    const note = cleanText(req.body?.note, 1000);
    const rawScores = req.body?.scores;

    const db = ensureDb();
    const template = db.surveyTemplates.find(
      (t) => (surveyId && t.id === surveyId) || t.title === type
    );
    if (!template) {
      res.status(400).json({ error: 'نوع الاستبيان غير صالح.' });
      return;
    }

    if (!template.enabled) {
      res.status(403).json({
        error: 'هذا الاستبيان غير مفعّل حالياً من طرف مسؤول الجودة.',
      });
      return;
    }

    if (!dept || !lvl || !spec || !studentCardId) {
      res.status(400).json({
        error: 'يرجى إدخال القسم والمستوى والتخصص ورقم بطاقة الطالب.',
      });
      return;
    }
    if (
      !Array.isArray(rawScores) ||
      rawScores.length !== template.items.length
    ) {
      res.status(400).json({ error: 'يرجى تقييم جميع معايير الاستبيان.' });
      return;
    }

    const scores = rawScores.map((n) => Number(n));
    if (scores.some((n) => !Number.isInteger(n) || n < 1 || n > 5)) {
      res.status(400).json({ error: 'يجب أن تكون التقييمات بين 1 و 5.' });
      return;
    }

    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const entry: SurveyEntry = {
      id: crypto.randomUUID(),
      type: template.title,
      dept,
      lvl,
      spec,
      studentCardId,
      scores,
      avg,
      note,
      date: new Date().toISOString(),
    };

    db.surveys.push(entry);
    saveDb(db);
    broadcastSync('surveys');
    res.status(201).json({ ok: true, id: entry.id });
  });

  app.post('/api/concerns', (req, res) => {
    const type = cleanText(req.body?.type, 100);
    const dept = cleanText(req.body?.dept, 100);
    const studentCardId = cleanText(req.body?.studentCardId, 60);
    const text = cleanText(req.body?.text, 2500);

    if (!type || !dept || !studentCardId || text.length < 5) {
      res.status(400).json({
        error:
          'يرجى تحديد نوع الانشغال والقسم ورقم بطاقة الطالب وكتابة تفاصيل واضحة لا تقل عن 5 أحرف.',
      });
      return;
    }

    const db = ensureDb();
    const year = new Date().getFullYear();
    const seq = String(db.concerns.length + 1).padStart(4, '0');
    const num = `QC-${year}-${seq}`;
    const now = new Date().toISOString();

    const entry: ConcernEntry = {
      num,
      type,
      dept,
      studentCardId,
      text,
      status: 'مستلم',
      date: now,
      updatedAt: now,
    };

    db.concerns.push(entry);
    saveDb(db);
    broadcastSync('concerns');
    res.status(201).json({ ok: true, num: entry.num, status: entry.status });
  });

  app.get('/api/concerns/track/:num', (req, res) => {
    const queryNum = cleanText(req.params.num, 40).toLowerCase();
    if (!queryNum) {
      res.status(400).json({ error: 'يرجى إدخال رقم المتابعة.' });
      return;
    }
    const db = ensureDb();
    const found = db.concerns.find((c) => c.num.toLowerCase() === queryNum);
    if (!found) {
      res.status(404).json({ error: 'لم يُعثر على انشغال بهذا الرقم.' });
      return;
    }
    res.json({
      num: found.num,
      type: found.type,
      dept: found.dept,
      status: found.status,
      adminNote: found.adminNote ?? '',
      date: found.date,
      updatedAt: found.updatedAt,
    });
  });

  app.post('/api/suggestions', (req, res) => {
    const area = cleanText(req.body?.area, 120);
    const text = cleanText(req.body?.text, 2000);
    const from = cleanText(req.body?.from, 80) || 'طالب';

    if (!area || text.length < 4) {
      res.status(400).json({ error: 'يرجى إدخال نص الاقتراح والمجال.' });
      return;
    }

    const db = ensureDb();
    const entry: SuggestionEntry = {
      id: crypto.randomUUID(),
      area,
      text,
      from,
      date: new Date().toISOString(),
    };
    db.suggestions.push(entry);
    saveDb(db);
    broadcastSync('suggestions');
    res.status(201).json({ ok: true, id: entry.id });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedPassword = process.env.ADMIN_PASSWORD || 'quality';

    if (password !== expectedPassword) {
      res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, Date.now() + SESSION_TTL_MS);
    res.json({ ok: true, token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      adminSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const db = ensureDb();
    res.json({
      stats: computeStats(db),
      enabledSurveys: db.enabledSurveys,
      surveyTemplates: db.surveyTemplates,
      surveys: [...db.surveys].reverse(),
      concerns: [...db.concerns].reverse(),
      suggestions: [...db.suggestions].reverse(),
      meta: buildPublicMeta(db),
      lastSavedAt,
    });
  });

  app.put('/api/admin/logo', requireAdmin, (req, res) => {
    const parsed = parseDataUrl(
      req.body?.dataUrl,
      {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/webp': 'webp',
        'image/svg+xml': 'svg',
      },
      2 * 1024 * 1024
    );
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const db = ensureDb();
    if (db.logo) {
      const oldPath = path.join(UPLOADS_DIR, db.logo.fileName);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    const fileName = `university-logo.${parsed.ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, fileName), parsed.buffer);
    db.logo = {
      fileName,
      mimeType: parsed.mimeType,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    broadcastSync('meta');
    res.json({ ok: true, meta: buildPublicMeta(db) });
  });

  app.delete('/api/admin/logo', requireAdmin, (_req, res) => {
    const db = ensureDb();
    if (db.logo) {
      const oldPath = path.join(UPLOADS_DIR, db.logo.fileName);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    db.logo = null;
    saveDb(db);
    broadcastSync('meta');
    res.json({ ok: true, meta: buildPublicMeta(db) });
  });

  app.put('/api/admin/policy-document/:lang', requireAdmin, (req, res) => {
    const rawLang = cleanText(req.params.lang, 10).toLowerCase();
    if (!VALID_POLICY_LANGS.has(rawLang)) {
      res.status(400).json({ error: 'لغة الوثيقة غير صالحة.' });
      return;
    }
    const lang = rawLang as PolicyLang;

    const parsed = parseDataUrl(
      req.body?.dataUrl,
      {
        'application/pdf': 'pdf',
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/webp': 'webp',
      },
      5 * 1024 * 1024
    );
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const originalName =
      cleanText(req.body?.originalName, 140) ||
      `quality-policy-${lang}.${parsed.ext}`;
    const db = ensureDb();
    db.policyDocuments = db.policyDocuments ?? { ar: null, fr: null, en: null };

    const existing = db.policyDocuments[lang];
    if (existing) {
      const oldPath = path.join(UPLOADS_DIR, existing.fileName);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const fileName = `quality-policy-${lang}.${parsed.ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, fileName), parsed.buffer);
    db.policyDocuments[lang] = {
      fileName,
      originalName,
      mimeType: parsed.mimeType,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    broadcastSync('meta');
    res.json({ ok: true, meta: buildPublicMeta(db) });
  });

  app.delete('/api/admin/policy-document/:lang', requireAdmin, (req, res) => {
    const rawLang = cleanText(req.params.lang, 10).toLowerCase();
    if (!VALID_POLICY_LANGS.has(rawLang)) {
      res.status(400).json({ error: 'لغة الوثيقة غير صالحة.' });
      return;
    }
    const lang = rawLang as PolicyLang;

    const db = ensureDb();
    db.policyDocuments = db.policyDocuments ?? { ar: null, fr: null, en: null };
    const existing = db.policyDocuments[lang];
    if (existing) {
      const oldPath = path.join(UPLOADS_DIR, existing.fileName);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    db.policyDocuments[lang] = null;
    saveDb(db);
    broadcastSync('meta');
    res.json({ ok: true, meta: buildPublicMeta(db) });
  });

  app.put('/api/admin/surveys/activation', requireAdmin, (req, res) => {
    const rawIds = req.body?.enabledIds;
    const rawTitles = req.body?.enabledSurveys;
    if (!Array.isArray(rawIds) && !Array.isArray(rawTitles)) {
      res.status(400).json({ error: 'قائمة الاستبيانات غير صالحة.' });
      return;
    }
    const db = ensureDb();
    if (Array.isArray(rawIds)) {
      const idSet = new Set(
        rawIds.filter((item): item is string => typeof item === 'string')
      );
      db.surveyTemplates = db.surveyTemplates.map((tpl) => ({
        ...tpl,
        enabled: idSet.has(tpl.id),
      }));
    } else if (Array.isArray(rawTitles)) {
      const titleSet = new Set(
        rawTitles.filter((item): item is string => typeof item === 'string')
      );
      db.surveyTemplates = db.surveyTemplates.map((tpl) => ({
        ...tpl,
        enabled: titleSet.has(tpl.title),
      }));
    }
    db.enabledSurveys = db.surveyTemplates
      .filter((t) => t.enabled)
      .map((t) => t.title);
    saveDb(db);
    broadcastSync('templates');
    res.json({
      ok: true,
      enabledSurveys: db.enabledSurveys,
      surveyTemplates: db.surveyTemplates,
    });
  });

  app.put('/api/admin/surveys/templates/:id', requireAdmin, (req, res) => {
    const targetId = cleanText(req.params.id, 60);
    const title = cleanText(req.body?.title, 120);
    const rawMode = req.body?.mode;
    const rawItems = req.body?.items;

    if (!title) {
      res.status(400).json({ error: 'يرجى إدخال اسم الاستبيان.' });
      return;
    }
    if (!Array.isArray(rawItems)) {
      res.status(400).json({ error: 'قائمة عناصر الاستبيان غير صالحة.' });
      return;
    }
    const items = rawItems
      .map((q) => cleanText(q, 250))
      .filter((q) => q.length > 0);
    if (items.length === 0 || items.length > 30) {
      res.status(400).json({
        error: 'يجب أن يحتوي الاستبيان على عنصر واحد على الأقل (وحتى 30 عنصراً).',
      });
      return;
    }

    const db = ensureDb();
    const idx = db.surveyTemplates.findIndex((t) => t.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'الاستبيان غير موجود.' });
      return;
    }

    const duplicateTitle = db.surveyTemplates.some(
      (t, i) => i !== idx && t.title === title
    );
    if (duplicateTitle) {
      res.status(400).json({ error: 'يوجد استبيان آخر بنفس الاسم.' });
      return;
    }

    const existing = db.surveyTemplates[idx];
    const mode: SurveyInputMode =
      rawMode === 'likert' || rawMode === 'stars' ? rawMode : existing.mode;
    const oldTitle = existing.title;

    db.surveyTemplates[idx] = {
      ...existing,
      title,
      items,
      mode,
    };

    if (oldTitle !== title) {
      db.surveys = db.surveys.map((s) =>
        s.type === oldTitle ? { ...s, type: title } : s
      );
    }

    db.enabledSurveys = db.surveyTemplates
      .filter((t) => t.enabled)
      .map((t) => t.title);

    saveDb(db);
    broadcastSync('templates');
    res.json({
      ok: true,
      surveyTemplates: db.surveyTemplates,
      enabledSurveys: db.enabledSurveys,
      stats: computeStats(db),
      surveys: [...db.surveys].reverse(),
    });
  });

  app.patch('/api/admin/concerns/:num', requireAdmin, (req, res) => {
    const targetNum = cleanText(req.params.num, 40).toLowerCase();
    const status = req.body?.status as ConcernStatus;
    const adminNote =
      typeof req.body?.adminNote === 'string'
        ? req.body.adminNote.trim().slice(0, 800)
        : undefined;

    if (!VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'حالة المعالجة غير صالحة.' });
      return;
    }

    const db = ensureDb();
    const idx = db.concerns.findIndex((c) => c.num.toLowerCase() === targetNum);
    if (idx === -1) {
      res.status(404).json({ error: 'الانشغال غير موجود.' });
      return;
    }

    db.concerns[idx] = {
      ...db.concerns[idx],
      status,
      ...(adminNote !== undefined ? { adminNote } : {}),
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    broadcastSync('concerns');
    res.json({ ok: true, concern: db.concerns[idx] });
  });

  app.post('/api/admin/sync-save', requireAdmin, (_req, res) => {
    const db = ensureDb();
    saveDb(db);
    broadcastSync('all');
    res.json({
      ok: true,
      savedAt: lastSavedAt,
      stats: computeStats(db),
      meta: buildPublicMeta(db),
    });
  });

  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    const db = ensureDb();
    let logoDataUrl: string | null = null;
    if (db.logo) {
      const logoPath = path.join(UPLOADS_DIR, db.logo.fileName);
      if (fs.existsSync(logoPath)) {
        const b64 = fs.readFileSync(logoPath).toString('base64');
        logoDataUrl = `data:${db.logo.mimeType};base64,${b64}`;
      }
    }
    const policyDataUrls: Partial<
      Record<PolicyLang, { originalName: string; dataUrl: string }>
    > = {};
    for (const lang of POLICY_LANGS) {
      const doc = db.policyDocuments?.[lang];
      if (doc) {
        const docPath = path.join(UPLOADS_DIR, doc.fileName);
        if (fs.existsSync(docPath)) {
          const b64 = fs.readFileSync(docPath).toString('base64');
          policyDataUrls[lang] = {
            originalName: doc.originalName,
            dataUrl: `data:${doc.mimeType};base64,${b64}`,
          };
        }
      }
    }

    const backupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      db,
      assets: {
        logoDataUrl,
        policyDataUrls,
      },
    };

    const dateTag = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="quality-portal-backup-${dateTag}.json"`
    );
    res.send(JSON.stringify(backupPayload, null, 2));
  });

  app.post('/api/admin/restore', requireAdmin, (req, res) => {
    const rawBackup = req.body;
    if (
      !rawBackup ||
      typeof rawBackup !== 'object' ||
      !rawBackup.db ||
      typeof rawBackup.db !== 'object'
    ) {
      res.status(400).json({ error: 'ملف النسخة الاحتياطية غير صالح.' });
      return;
    }

    const parsedDb = parseDbObject(JSON.stringify(rawBackup.db));
    const currentDb = ensureDb();

    // Restore embedded logo if present in backup
    const logoDataUrl = rawBackup.assets?.logoDataUrl;
    if (typeof logoDataUrl === 'string' && logoDataUrl.length > 0) {
      const parsedLogo = parseDataUrl(
        logoDataUrl,
        {
          'image/png': 'png',
          'image/jpeg': 'jpg',
          'image/webp': 'webp',
          'image/svg+xml': 'svg',
        },
        2 * 1024 * 1024
      );
      if (!('error' in parsedLogo)) {
        if (currentDb.logo) {
          const oldPath = path.join(UPLOADS_DIR, currentDb.logo.fileName);
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        }
        const fileName = `university-logo.${parsedLogo.ext}`;
        fs.writeFileSync(path.join(UPLOADS_DIR, fileName), parsedLogo.buffer);
        parsedDb.logo = {
          fileName,
          mimeType: parsedLogo.mimeType,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    // Restore embedded policy documents if present
    const rawPolicyAssets = rawBackup.assets?.policyDataUrls;
    if (rawPolicyAssets && typeof rawPolicyAssets === 'object') {
      parsedDb.policyDocuments = parsedDb.policyDocuments ?? {
        ar: null,
        fr: null,
        en: null,
      };
      for (const lang of POLICY_LANGS) {
        const asset = rawPolicyAssets[lang];
        if (asset && typeof asset.dataUrl === 'string') {
          const parsedDoc = parseDataUrl(
            asset.dataUrl,
            {
              'application/pdf': 'pdf',
              'image/png': 'png',
              'image/jpeg': 'jpg',
              'image/webp': 'webp',
            },
            5 * 1024 * 1024
          );
          if (!('error' in parsedDoc)) {
            const fileName = `quality-policy-${lang}.${parsedDoc.ext}`;
            fs.writeFileSync(
              path.join(UPLOADS_DIR, fileName),
              parsedDoc.buffer
            );
            parsedDb.policyDocuments[lang] = {
              fileName,
              originalName:
                cleanText(asset.originalName, 140) ||
                `quality-policy-${lang}.${parsedDoc.ext}`,
              mimeType: parsedDoc.mimeType,
              updatedAt: new Date().toISOString(),
            };
          }
        }
      }
    }

    saveDb(parsedDb);
    broadcastSync('all');
    res.json({
      ok: true,
      savedAt: lastSavedAt,
      dashboard: {
        stats: computeStats(parsedDb),
        enabledSurveys: parsedDb.enabledSurveys,
        surveyTemplates: parsedDb.surveyTemplates,
        surveys: [...parsedDb.surveys].reverse(),
        concerns: [...parsedDb.concerns].reverse(),
        suggestions: [...parsedDb.suggestions].reverse(),
        meta: buildPublicMeta(parsedDb),
        lastSavedAt,
      },
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    app.use(express.static(path.resolve(process.cwd(), 'public')));
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Quality Portal server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
