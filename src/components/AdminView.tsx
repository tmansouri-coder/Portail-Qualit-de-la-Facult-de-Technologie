import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  CONCERN_STATUSES,
  GOVERNANCE_ROLES,
} from '../data/portalContent';
import {
  adminLogin,
  adminLogout,
  deletePolicyDocument,
  deleteUniversityLogo,
  downloadPortalBackup,
  fetchAdminDashboard,
  getStoredAdminToken,
  restorePortalBackup,
  setStoredAdminToken,
  syncAndSavePortal,
  updateConcernStatus,
  updateSurveyActivation,
  updateSurveyTemplate,
  uploadPolicyDocument,
  uploadUniversityLogo,
} from '../lib/api';
import type {
  AdminDashboardResponse,
  ConcernStatus,
  PolicyLang,
  PortalMeta,
  SurveyEntry,
  SurveyInputMode,
  SurveyTemplate,
} from '../types/portal';
import { StatusIndicator } from './StatusBadge';
import { SurveyPreviewModal } from './SurveyPreviewModal';
import { UniversityCrest } from './UniversityCrest';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_POLICY_BYTES = 5 * 1024 * 1024;

const POLICY_DOC_LANGS: Array<{ code: PolicyLang; label: string }> = [
  { code: 'ar', label: 'العربية' },
  { code: 'fr', label: 'الفرنسية · Français' },
  { code: 'en', label: 'الإنجليزية · English' },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة الملف.'));
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
    reader.readAsDataURL(file);
  });
}

interface AdminViewProps {
  syncVersion?: number;
  onDataChanged: () => void;
  onMetaChanged: (meta: PortalMeta) => void;
  onLoggedOut?: () => void;
}

export function AdminView({
  syncVersion = 0,
  onDataChanged,
  onMetaChanged,
  onLoggedOut,
}: AdminViewProps) {
  const [token, setToken] = useState<string | null>(() => getStoredAdminToken());
  const [password, setPassword] = useState('');
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | ConcernStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [surveyTypeFilter, setSurveyTypeFilter] = useState<string>('all');
  const [surveySearch, setSurveySearch] = useState('');
  const [previewSurvey, setPreviewSurvey] = useState<SurveyEntry | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNum, setSavingNum] = useState<string | null>(null);
  const [savingSurveys, setSavingSurveys] = useState(false);

  const [editingSurveyId, setEditingSurveyId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMode, setEditMode] = useState<SurveyInputMode>('stars');
  const [editItems, setEditItems] = useState<string[]>([]);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateMsg, setTemplateMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const policyInputRefs = useRef<Record<PolicyLang, HTMLInputElement | null>>({
    ar: null,
    fr: null,
    en: null,
  });
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoMsg, setLogoMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [policyBusyLang, setPolicyBusyLang] = useState<PolicyLang | null>(null);
  const [policyMsg, setPolicyMsg] = useState<{
    lang: PolicyLang;
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const loadDashboard = useCallback(
    async (authToken: string, silent = false) => {
      if (!silent) {
        setLoading(true);
        setLoadErr(null);
      }
      try {
        const res = await fetchAdminDashboard(authToken);
        setData(res);
        onMetaChanged(res.meta);
        setNoteDrafts((prev) => {
          const next: Record<string, string> = {};
          for (const c of res.concerns) {
            next[c.num] = silent && c.num in prev ? prev[c.num] : (c.adminNote ?? '');
          }
          return next;
        });
      } catch (err) {
        if (!silent) {
          const message =
            err instanceof Error ? err.message : 'تعذر تحميل لوحة القيادة.';
          setLoadErr(message);
          if (message.includes('غير مصرح') || message.includes('الجلسة')) {
            setStoredAdminToken(null);
            setToken(null);
          }
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [onMetaChanged]
  );

  useEffect(() => {
    if (token) {
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  useEffect(() => {
    if (token && syncVersion > 0) {
      void loadDashboard(token, true);
    }
  }, [token, syncVersion, loadDashboard]);

  const handleSyncAndSave = async () => {
    if (!token) return;
    setSyncMsg(null);
    setSyncBusy(true);
    try {
      const res = await syncAndSavePortal(token);
      await loadDashboard(token, true);
      onDataChanged();
      onMetaChanged(res.meta);
      setSyncMsg({
        type: 'ok',
        text: `تم الحفظ والمزامنة مع جميع الأجهزة (${new Date(
          res.savedAt
        ).toLocaleTimeString('ar-DZ')}).`,
      });
    } catch (err) {
      setSyncMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر الحفظ والمزامنة.',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleDownloadBackup = async () => {
    if (!token) return;
    setSyncMsg(null);
    setSyncBusy(true);
    try {
      await downloadPortalBackup(token);
      setSyncMsg({
        type: 'ok',
        text: 'تم تنزيل ملف النسخة الاحتياطية الكاملة بنجاح.',
      });
    } catch (err) {
      setSyncMsg({
        type: 'err',
        text:
          err instanceof Error ? err.message : 'تعذر تصدير النسخة الاحتياطية.',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleRestoreFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    setSyncMsg(null);
    setSyncBusy(true);
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as unknown;
      const res = await restorePortalBackup(token, parsed);
      setData(res.dashboard);
      onMetaChanged(res.dashboard.meta);
      const restoredNotes: Record<string, string> = {};
      for (const c of res.dashboard.concerns) {
        restoredNotes[c.num] = c.adminNote ?? '';
      }
      setNoteDrafts(restoredNotes);
      onDataChanged();
      setSyncMsg({
        type: 'ok',
        text: 'تمت استعادة البيانات وحفظها ومزامنتها في البوابة.',
      });
    } catch (err) {
      setSyncMsg({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'تعذر قراءة ملف النسخة الاحتياطية أو استعادته.',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    setLoginBusy(true);
    try {
      const res = await adminLogin(password);
      setStoredAdminToken(res.token);
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setLoginErr(
        err instanceof Error ? err.message : 'كلمة المرور غير صحيحة.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await adminLogout(token);
    }
    setStoredAdminToken(null);
    setToken(null);
    setData(null);
    onLoggedOut?.();
  };

  const handleLogoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    setLogoMsg(null);
    if (file.size > MAX_LOGO_BYTES) {
      setLogoMsg({
        type: 'err',
        text: 'حجم صورة الشعار يجب ألا يتجاوز 2 ميغابايت.',
      });
      return;
    }
    setLogoBusy(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await uploadUniversityLogo(token, dataUrl);
      setData((prev) => (prev ? { ...prev, meta: res.meta } : prev));
      onMetaChanged(res.meta);
      setLogoMsg({
        type: 'ok',
        text: 'تم استيراد شعار الجامعة وتحديثه في البوابة.',
      });
    } catch (err) {
      setLogoMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر استيراد الشعار.',
      });
    } finally {
      setLogoBusy(false);
    }
  };

  const handleDeleteLogo = async () => {
    if (!token) return;
    setLogoMsg(null);
    setLogoBusy(true);
    try {
      const res = await deleteUniversityLogo(token);
      setData((prev) => (prev ? { ...prev, meta: res.meta } : prev));
      onMetaChanged(res.meta);
      setLogoMsg({
        type: 'ok',
        text: 'تمت إزالة الشعار المخصص واستعادة الشعار الافتراضي.',
      });
    } catch (err) {
      setLogoMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر حذف الشعار.',
      });
    } finally {
      setLogoBusy(false);
    }
  };

  const handlePolicyFileChange = async (
    lang: PolicyLang,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    setPolicyMsg(null);
    if (file.size > MAX_POLICY_BYTES) {
      setPolicyMsg({
        lang,
        type: 'err',
        text: 'حجم وثيقة سياسة الجودة يجب ألا يتجاوز 5 ميغابايت.',
      });
      return;
    }
    setPolicyBusyLang(lang);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await uploadPolicyDocument(token, lang, dataUrl, file.name);
      setData((prev) => (prev ? { ...prev, meta: res.meta } : prev));
      onMetaChanged(res.meta);
      setPolicyMsg({
        lang,
        type: 'ok',
        text: 'تم استيراد الوثيقة ونشرها في صفحة سياسة الجودة.',
      });
    } catch (err) {
      setPolicyMsg({
        lang,
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر استيراد الوثيقة.',
      });
    } finally {
      setPolicyBusyLang(null);
    }
  };

  const handleDeletePolicyDoc = async (lang: PolicyLang) => {
    if (!token) return;
    setPolicyMsg(null);
    setPolicyBusyLang(lang);
    try {
      const res = await deletePolicyDocument(token, lang);
      setData((prev) => (prev ? { ...prev, meta: res.meta } : prev));
      onMetaChanged(res.meta);
      setPolicyMsg({
        lang,
        type: 'ok',
        text: 'تم حذف الوثيقة المستوردة.',
      });
    } catch (err) {
      setPolicyMsg({
        lang,
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر حذف الوثيقة.',
      });
    } finally {
      setPolicyBusyLang(null);
    }
  };

  const handleConcernUpdate = async (
    num: string,
    nextStatus: ConcernStatus,
    adminNote?: string
  ) => {
    if (!token) return;
    setSavingNum(num);
    try {
      await updateConcernStatus(token, num, nextStatus, adminNote);
      await loadDashboard(token);
      onDataChanged();
    } finally {
      setSavingNum(null);
    }
  };

  const handleToggleSurvey = async (surveyId: string) => {
    if (!token || !data) return;
    const nextIds = data.surveyTemplates
      .filter((t) => (t.id === surveyId ? !t.enabled : t.enabled))
      .map((t) => t.id);
    setSavingSurveys(true);
    try {
      const res = await updateSurveyActivation(token, nextIds);
      setData((prev) =>
        prev
          ? {
              ...prev,
              enabledSurveys: res.enabledSurveys,
              surveyTemplates: res.surveyTemplates,
            }
          : prev
      );
      onDataChanged();
    } finally {
      setSavingSurveys(false);
    }
  };

  const handleSetAllSurveys = async (enableAll: boolean) => {
    if (!token || !data) return;
    setSavingSurveys(true);
    try {
      const res = await updateSurveyActivation(
        token,
        enableAll ? data.surveyTemplates.map((t) => t.id) : []
      );
      setData((prev) =>
        prev
          ? {
              ...prev,
              enabledSurveys: res.enabledSurveys,
              surveyTemplates: res.surveyTemplates,
            }
          : prev
      );
      onDataChanged();
    } finally {
      setSavingSurveys(false);
    }
  };

  const startEditingSurvey = (tpl: SurveyTemplate) => {
    setTemplateMsg(null);
    setEditingSurveyId(tpl.id);
    setEditTitle(tpl.title);
    setEditMode(tpl.mode);
    setEditItems([...tpl.items]);
  };

  const cancelEditingSurvey = () => {
    setEditingSurveyId(null);
    setTemplateMsg(null);
  };

  const handleEditItemChange = (idx: number, val: string) => {
    setEditItems((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleAddEditItem = () => {
    if (editItems.length >= 30) return;
    setEditItems((prev) => [...prev, '']);
  };

  const handleRemoveEditItem = (idx: number) => {
    if (editItems.length <= 1) return;
    setEditItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveSurveyTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingSurveyId) return;
    setTemplateMsg(null);

    const cleanedTitle = editTitle.trim();
    const cleanedItems = editItems.map((q) => q.trim()).filter(Boolean);
    if (!cleanedTitle) {
      setTemplateMsg({ type: 'err', text: 'يرجى إدخال اسم الاستبيان.' });
      return;
    }
    if (cleanedItems.length === 0) {
      setTemplateMsg({
        type: 'err',
        text: 'يجب أن يحتوي الاستبيان على عنصر واحد على الأقل.',
      });
      return;
    }

    setSavingTemplate(true);
    try {
      const res = await updateSurveyTemplate(token, editingSurveyId, {
        title: cleanedTitle,
        items: cleanedItems,
        mode: editMode,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              surveyTemplates: res.surveyTemplates,
              enabledSurveys: res.enabledSurveys,
              stats: res.stats,
              surveys: res.surveys,
            }
          : prev
      );
      setEditingSurveyId(null);
      setTemplateMsg({
        type: 'ok',
        text: 'تم حفظ تغييرات الاستبيان بنجاح.',
      });
      onDataChanged();
    } catch (err) {
      setTemplateMsg({
        type: 'err',
        text:
          err instanceof Error ? err.message : 'تعذر حفظ تغييرات الاستبيان.',
      });
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      [
        'الاستبيان',
        'القسم',
        'المستوى',
        'التخصص',
        'رقم بطاقة الطالب',
        'المتوسط /5',
        'التاريخ',
      ],
      ...data.surveys.map((s) => [
        s.type,
        s.dept,
        s.lvl,
        s.spec,
        s.studentCardId ?? '',
        s.avg.toFixed(2),
        s.date,
      ]),
    ];
    const csv =
      '\ufeff' +
      rows
        .map((r) =>
          r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        )
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'surveys.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredConcerns = useMemo(() => {
    if (!data) return [];
    return data.concerns.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.num.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.dept.toLowerCase().includes(q) ||
          c.text.toLowerCase().includes(q) ||
          (c.studentCardId ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, statusFilter, searchQuery]);

  const filteredSurveys = useMemo(() => {
    if (!data) return [];
    return data.surveys.filter((s) => {
      if (surveyTypeFilter !== 'all' && s.type !== surveyTypeFilter) return false;
      if (surveySearch.trim()) {
        const q = surveySearch.trim().toLowerCase();
        return (
          s.type.toLowerCase().includes(q) ||
          s.dept.toLowerCase().includes(q) ||
          s.lvl.toLowerCase().includes(q) ||
          s.spec.toLowerCase().includes(q) ||
          (s.studentCardId ?? '').toLowerCase().includes(q) ||
          (s.note ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, surveyTypeFilter, surveySearch]);

  const previewTemplate = useMemo(() => {
    if (!previewSurvey || !data) return null;
    return (
      data.surveyTemplates.find((t) => t.title === previewSurvey.type) ?? null
    );
  }, [previewSurvey, data]);

  if (!token) {
    return (
      <section className="mx-auto max-w-[1160px] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-md rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_6px_22px_rgba(15,42,74,0.06)] sm:p-8">
          <div className="flex items-center gap-3 border-b border-[#EEF2F8] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#0F2A4A]">
                دخول لوحة الجودة
              </h1>
              <p className="text-xs text-[#546374]">فضاء مسؤولي خلية الجودة</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="adminPw"
                className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
              >
                الرقم السري
              </label>
              <input
                id="adminPw"
                type="password"
                required
                autoFocus
                dir="ltr"
                placeholder="أدخل الرقم السري..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] placeholder:text-right focus:border-[#0E7C7E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0E7C7E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
            >
              {loginBusy ? 'جاري التحقق...' : 'دخول'}
            </button>

            {loginErr && (
              <p role="alert" className="text-sm font-medium text-[#C0392B]">
                {loginErr}
              </p>
            )}
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E7C7E]">
            Tableau de bord – Qualité
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2A4A] sm:text-3xl">
            لوحة قيادة الجودة
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || data.surveys.length === 0}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#DDE4EE] bg-white px-4 py-2 text-sm font-semibold text-[#0F2A4A] transition-colors hover:bg-[#F4F7FB] disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>تصدير الاستبيانات CSV</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#DDE4EE] bg-white px-4 py-2 text-sm font-semibold text-[#0F2A4A] transition-colors hover:bg-[#F4F7FB]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {loadErr && (
        <div className="mb-6 rounded-lg border border-[#F5B7B1] bg-[#FDEDEC] px-4 py-3 text-sm text-[#78281F]">
          {loadErr}
        </div>
      )}

      {/* Sync & Save Bar */}
      <div className="mb-6 rounded-xl border border-[#DDE4EE] bg-white p-5 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F2A4A]">
              المزامنة والحفظ
            </h2>
            <p className="mt-0.5 text-xs text-[#546374]">
              تتم مزامنة التغييرات تلقائياً مع جميع المتصفحات المفتوحة، ويمكنك
              الحفظ الفوري أو تصدير واستعادة نسخة احتياطية كاملة.
              {data?.lastSavedAt ? (
                <span className="ms-2 font-mono font-semibold tabular-nums text-[#0F2A4A]">
                  · آخر حفظ:{' '}
                  {new Date(data.lastSavedAt).toLocaleString('ar-DZ')}
                </span>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncBusy}
              onClick={() => void handleSyncAndSave()}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#0E7C7E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>حفظ ومزامنة الآن</span>
            </button>

            <button
              type="button"
              disabled={syncBusy}
              onClick={() => void handleDownloadBackup()}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDE4EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2A4A] transition-colors hover:bg-[#F4F7FB] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>حفظ نسخة احتياطية</span>
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleRestoreFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={syncBusy}
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDE4EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2A4A] transition-colors hover:bg-[#F4F7FB] disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>استعادة نسخة محفوظة</span>
            </button>
          </div>
        </div>

        {syncMsg && (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-4 py-2.5 text-xs font-medium ${
              syncMsg.type === 'ok'
                ? 'border-[#9FD6B3] bg-[#E8F7EE] text-[#14532D]'
                : 'border-[#F5B7B1] bg-[#FDEDEC] text-[#78281F]'
            }`}
          >
            {syncMsg.text}
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-5 text-center shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0F2A4A]">
            {loading ? '—' : data?.stats.totalSurveys ?? 0}
          </div>
          <div className="mt-1 text-sm text-[#546374]">عدد الاستبيانات</div>
        </div>
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-5 text-center shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0F2A4A]">
            {loading ? '—' : data?.stats.totalConcerns ?? 0}
          </div>
          <div className="mt-1 text-sm text-[#546374]">الانشغالات المستلمة</div>
        </div>
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-5 text-center shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0F2A4A]">
            {loading ? '—' : data?.stats.resolvedConcerns ?? 0}
          </div>
          <div className="mt-1 text-sm text-[#546374]">الانشغالات المعالجة</div>
        </div>
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-5 text-center shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
          <div className="font-mono text-3xl font-bold tabular-nums text-[#0E7C7E]">
            {loading
              ? '—'
              : data?.stats.overallSatisfaction !== null &&
                  data?.stats.overallSatisfaction !== undefined
                ? `${data.stats.overallSatisfaction}%`
                : '--%'}
          </div>
          <div className="mt-1 text-sm text-[#546374]">نسبة الرضا العام</div>
        </div>
      </div>

      {/* Branding (Circular Logo) & Admin-Only Quality Policy Document Import */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* University Logo Circle Import */}
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
          <div className="border-b border-[#EEF2F8] pb-4">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              دائرة شعار الجامعة
            </h2>
            <p className="mt-0.5 text-xs text-[#546374]">
              استيراد شعار جامعة عمار ثليجي ليظهر داخل الدائرة الرسمية في أعلى
              البوابة وصفحة السياسة.
            </p>
          </div>

          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <UniversityCrest
              logoUrl={data?.meta.logoUrl ?? null}
              size="lg"
            />
            <div className="flex-1 space-y-3 text-center sm:text-start">
              <p className="text-xs leading-relaxed text-[#546374]">
                الصيغ المدعومة: PNG، JPG، WEBP، SVG (الحد الأقصى 2 ميغابايت).
              </p>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => void handleLogoFileChange(e)}
                className="hidden"
              />
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  disabled={logoBusy}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0E7C7E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>{logoBusy ? 'جاري الرفع...' : 'استيراد شعار الجامعة'}</span>
                </button>
                {data?.meta.logoUrl && (
                  <button
                    type="button"
                    disabled={logoBusy}
                    onClick={() => void handleDeleteLogo()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DDE4EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#546374] transition-colors hover:bg-[#F4F7FB] hover:text-[#C0392B] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إزالة</span>
                  </button>
                )}
              </div>
              {logoMsg && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    logoMsg.type === 'ok' ? 'text-[#17692F]' : 'text-[#C0392B]'
                  }`}
                >
                  {logoMsg.text}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Admin-only Quality Policy Documents Import (3 Languages) */}
        <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
          <div className="border-b border-[#EEF2F8] pb-4">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              استيراد وثائق سياسة الجودة (3 لغات)
            </h2>
            <p className="mt-0.5 text-xs text-[#546374]">
              حصري لمسؤول الموقع فقط: استيراد الوثيقة الرسمية لكل لغة (PDF أو
              صورة، بحد أقصى 5 ميغابايت لكل ملف).
            </p>
          </div>

          <div className="mt-3 divide-y divide-[#EEF2F8]">
            {POLICY_DOC_LANGS.map(({ code, label }) => {
              const doc = data?.meta.policyDocuments[code] ?? null;
              const isBusy = policyBusyLang === code;
              const msg =
                policyMsg && policyMsg.lang === code ? policyMsg : null;

              return (
                <div key={code} className="py-3.5 first:pt-2 last:pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F2A4A]">
                          {label}
                        </p>
                        {doc ? (
                          <p className="mt-0.5 truncate text-xs text-[#546374]">
                            {doc.originalName} ·{' '}
                            <span className="font-mono tabular-nums">
                              {new Date(doc.updatedAt).toLocaleDateString(
                                'ar-DZ'
                              )}
                            </span>
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-[#546374]">
                            لم يتم استيراد الوثيقة بعد
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <input
                        ref={(el) => {
                          policyInputRefs.current[code] = el;
                        }}
                        type="file"
                        accept="application/pdf,image/png,image/jpeg,image/webp"
                        onChange={(e) => void handlePolicyFileChange(code, e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={policyBusyLang !== null}
                        onClick={() => policyInputRefs.current[code]?.click()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F2A4A] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#173A63] disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isBusy
                            ? 'جاري الرفع...'
                            : doc
                              ? 'استبدال'
                              : 'استيراد'}
                        </span>
                      </button>

                      {doc && (
                        <button
                          type="button"
                          disabled={policyBusyLang !== null}
                          onClick={() => void handleDeletePolicyDoc(code)}
                          aria-label={`حذف وثيقة ${label}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#DDE4EE] bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#546374] transition-colors hover:bg-[#F4F7FB] hover:text-[#C0392B] disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {msg && (
                    <p
                      role="status"
                      className={`mt-2 text-xs font-medium ${
                        msg.type === 'ok' ? 'text-[#17692F]' : 'text-[#C0392B]'
                      }`}
                    >
                      {msg.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Survey Activation & Customization Control */}
      <div className="mb-6 rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F8] pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              إدارة وتعديل وتفعيل الاستبيانات للطلبة
            </h2>
            <p className="mt-0.5 text-xs text-[#546374]">
              يمكنك تفعيل الاستبيانات أو تعديل اسم أي استبيان وعناصره ثم حفظ
              التغييرات.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={savingSurveys}
              onClick={() => void handleSetAllSurveys(true)}
              className="min-h-[36px] rounded-lg border border-[#DDE4EE] bg-[#F4F7FB] px-3 py-1.5 text-xs font-semibold text-[#0F2A4A] hover:bg-[#E8EEF6] disabled:opacity-50"
            >
              تفعيل الكل
            </button>
            <button
              type="button"
              disabled={savingSurveys}
              onClick={() => void handleSetAllSurveys(false)}
              className="min-h-[36px] rounded-lg border border-[#DDE4EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#546374] hover:bg-[#F4F7FB] disabled:opacity-50"
            >
              إيقاف الكل
            </button>
          </div>
        </div>

        {templateMsg && !editingSurveyId && (
          <div
            role="status"
            className={`mb-4 rounded-lg border px-4 py-2.5 text-xs font-medium ${
              templateMsg.type === 'ok'
                ? 'border-[#9FD6B3] bg-[#E8F7EE] text-[#14532D]'
                : 'border-[#F5B7B1] bg-[#FDEDEC] text-[#78281F]'
            }`}
          >
            {templateMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(data?.surveyTemplates ?? []).map((tpl) => {
            const enabled = tpl.enabled;
            const isEditing = editingSurveyId === tpl.id;
            return (
              <div
                key={tpl.id}
                className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 ${
                  isEditing
                    ? 'border-[#C49124] bg-[#FDF9EE]'
                    : enabled
                      ? 'border-[#0E7C7E] bg-[#EAF4F4]/40'
                      : 'border-[#DDE4EE] bg-[#FAFBFD]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0F2A4A]">
                    {tpl.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium">
                    {enabled ? (
                      <span className="inline-flex items-center gap-1 text-[#17692F]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        مفعّل للطلبة
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#546374]">
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        غير مفعّل
                      </span>
                    )}
                    <span className="text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-[#546374]">
                      {tpl.items.length} عناصر
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      isEditing ? cancelEditingSurvey() : startEditingSurvey(tpl)
                    }
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      isEditing
                        ? 'border-[#C49124] bg-white text-[#9A6F12]'
                        : 'border-[#DDE4EE] bg-white text-[#0F2A4A] hover:bg-[#F4F7FB]'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEditing ? 'إغلاق' : 'تعديل'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={savingSurveys}
                    onClick={() => void handleToggleSurvey(tpl.id)}
                    className={`min-h-[36px] shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      enabled
                        ? 'border border-[#DDE4EE] bg-white text-[#546374] hover:bg-[#F4F7FB] hover:text-[#0F2A4A]'
                        : 'bg-[#0E7C7E] text-white hover:bg-[#0B6668]'
                    }`}
                  >
                    {enabled ? 'إيقاف' : 'تفعيل'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Inline Survey Editor */}
        {editingSurveyId && (
          <form
            onSubmit={(e) => void handleSaveSurveyTemplate(e)}
            className="mt-6 border-t border-[#DDE4EE] pt-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2A4A]">
                  تعديل اسم الاستبيان وعناصره
                </h3>
                <p className="mt-0.5 text-xs text-[#546374]">
                  عدّل عنوان الاستبيان أو نص العناصر الحالية ثم اضغط «حفظ
                  التغييرات».
                </p>
              </div>
              <button
                type="button"
                onClick={cancelEditingSurvey}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#DDE4EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#546374] hover:bg-[#F4F7FB]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إلغاء</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="editSurveyTitle"
                  className="mb-1.5 block text-xs font-semibold text-[#0F2A4A]"
                >
                  اسم الاستبيان
                </label>
                <input
                  id="editSurveyTitle"
                  type="text"
                  required
                  maxLength={120}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm font-semibold text-[#0F2A4A] focus:border-[#0E7C7E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="editSurveyMode"
                  className="mb-1.5 block text-xs font-semibold text-[#0F2A4A]"
                >
                  نمط التقييم
                </label>
                <select
                  id="editSurveyMode"
                  value={editMode}
                  onChange={(e) =>
                    setEditMode(e.target.value as SurveyInputMode)
                  }
                  className="min-h-[42px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#0F2A4A] focus:border-[#0E7C7E] focus:outline-none"
                >
                  <option value="likert">مقياس ليكرت (أتفق بشدة .. لا أتفق بشدة)</option>
                  <option value="stars">تقييم بالنجوم (1 إلى 5)</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F2A4A]">
                  عناصر / فقرات الاستبيان ({editItems.length})
                </span>
                <button
                  type="button"
                  disabled={editItems.length >= 30}
                  onClick={handleAddEditItem}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#DDE4EE] bg-[#F4F7FB] px-3 py-1 text-xs font-semibold text-[#0F2A4A] hover:bg-[#E8EEF6] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>إضافة عنصر</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {editItems.map((itemText, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-7 shrink-0 text-center font-mono text-xs font-bold tabular-nums text-[#0E7C7E]">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={250}
                      aria-label={`عنصر رقم ${idx + 1}`}
                      value={itemText}
                      onChange={(e) =>
                        handleEditItemChange(idx, e.target.value)
                      }
                      placeholder="اكتب نص المعيار أو السؤال..."
                      className="min-h-[40px] flex-1 rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={editItems.length <= 1}
                      onClick={() => handleRemoveEditItem(idx)}
                      aria-label={`حذف العنصر ${idx + 1}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DDE4EE] bg-white text-[#546374] transition-colors hover:bg-[#FDEDEC] hover:text-[#C0392B] disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {templateMsg && (
              <div
                role="status"
                className={`mt-4 rounded-lg border px-4 py-2.5 text-xs font-medium ${
                  templateMsg.type === 'ok'
                    ? 'border-[#9FD6B3] bg-[#E8F7EE] text-[#14532D]'
                    : 'border-[#F5B7B1] bg-[#FDEDEC] text-[#78281F]'
                }`}
              >
                {templateMsg.text}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={savingTemplate}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0E7C7E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>
                  {savingTemplate ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </span>
              </button>
              <button
                type="button"
                onClick={cancelEditingSurvey}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-[#DDE4EE] bg-white px-4 py-2 text-sm font-semibold text-[#546374] hover:bg-[#F4F7FB]"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Satisfaction Breakdown */}
      <div className="mb-6 rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
          الرضا حسب الاستبيان
        </h2>
        {data && data.stats.breakdown.length > 0 ? (
          <div className="mt-5 space-y-3.5">
            {data.stats.breakdown.map((row) => (
              <div
                key={row.type}
                className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="w-full shrink-0 text-sm font-medium text-[#1B2733] sm:w-56">
                  {row.type}{' '}
                  <span className="font-mono text-xs tabular-nums text-[#546374]">
                    ({row.count})
                  </span>
                </div>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#E9EEF5]">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#0E7C7E] to-[#C49124]"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
                <div className="w-12 text-end font-mono text-sm font-bold tabular-nums text-[#0F2A4A]">
                  {row.percent}%
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#546374]">
            لا توجد استبيانات مسجلة بعد.
          </p>
        )}
      </div>

      {/* Submitted Surveys Preview Table */}
      <div className="mb-6 rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              الاستبيانات المرسلة ({data ? data.surveys.length : 0})
            </h2>
            <p className="mt-0.5 text-xs text-[#546374]">
              اضغط «معاينة» لعرض جميع إجابات الطالب وتفاصيل الاستبيان المرسل.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#546374]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={surveySearch}
                onChange={(e) => setSurveySearch(e.target.value)}
                placeholder="بحث ببطاقة الطالب أو التخصص..."
                className="min-h-[38px] rounded-lg border border-[#DDE4EE] bg-white pe-3 ps-9 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
              />
            </div>

            <select
              aria-label="تصفية حسب نوع الاستبيان"
              value={surveyTypeFilter}
              onChange={(e) => setSurveyTypeFilter(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#DDE4EE] bg-white px-3 text-xs font-semibold text-[#0F2A4A] focus:border-[#0E7C7E] focus:outline-none"
            >
              <option value="all">كل الاستبيانات</option>
              {data?.surveyTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.title}>
                  {tpl.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DDE4EE] bg-[#F4F7FB] text-xs font-semibold text-[#0F2A4A]">
                <th className="px-3 py-3 text-start">الاستبيان</th>
                <th className="px-3 py-3 text-start">القسم</th>
                <th className="px-3 py-3 text-start">المستوى والتخصص</th>
                <th className="px-3 py-3 text-start">بطاقة الطالب</th>
                <th className="px-3 py-3 text-start">نسبة الرضا</th>
                <th className="px-3 py-3 text-start">التاريخ</th>
                <th className="px-3 py-3 text-start">المعاينة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F8]">
              {filteredSurveys.length > 0 ? (
                filteredSurveys.map((survey) => {
                  const pct = Math.round((survey.avg / 5) * 100);
                  return (
                    <tr key={survey.id} className="hover:bg-[#FAFBFD]">
                      <td className="px-3 py-3 font-semibold text-[#0F2A4A]">
                        {survey.type}
                      </td>
                      <td className="px-3 py-3 text-[#546374]">{survey.dept}</td>
                      <td className="px-3 py-3 text-[#1B2733]">
                        <span>{survey.lvl}</span>
                        {survey.spec ? (
                          <span className="text-[#546374]"> · {survey.spec}</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs font-bold tabular-nums text-[#0F2A4A]">
                        {survey.studentCardId || '—'}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs font-bold tabular-nums text-[#0E7C7E]">
                        {pct}% ({survey.avg.toFixed(1)}/5)
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-[#546374]">
                        {new Date(survey.date).toLocaleDateString('ar-DZ')}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setPreviewSurvey(survey)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDE4EE] bg-white px-3 py-1 text-xs font-semibold text-[#0F2A4A] transition-colors hover:border-[#0E7C7E] hover:bg-[#EAF4F4] hover:text-[#0E7C7E]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>معاينة</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-[#546374]"
                  >
                    لا توجد استبيانات مرسلة مطابقة للبحث.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Concerns Table */}
      <div className="mb-6 rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
            إدارة الانشغالات
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#546374]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم المتابعة أو النص..."
                className="min-h-[38px] rounded-lg border border-[#DDE4EE] bg-white pe-3 ps-9 text-sm text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#EEF2F8] p-1">
              {(['all', ...CONCERN_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                    statusFilter === status
                      ? 'bg-white text-[#0F2A4A] shadow-xs'
                      : 'text-[#546374] hover:text-[#0F2A4A]'
                  }`}
                >
                  {status === 'all' ? 'الكل' : status}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DDE4EE] bg-[#F4F7FB] text-start text-xs font-semibold text-[#0F2A4A]">
                <th className="px-3 py-3 text-start">الرقم</th>
                <th className="px-3 py-3 text-start">النوع</th>
                <th className="px-3 py-3 text-start">القسم</th>
                <th className="px-3 py-3 text-start">التاريخ</th>
                <th className="px-3 py-3 text-start">الحالة</th>
                <th className="px-3 py-3 text-start">تحديث الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE4EE]">
              {filteredConcerns.length > 0 ? (
                filteredConcerns.map((concern) => (
                  <tr key={concern.num} className="align-top">
                    <td colSpan={6} className="p-0">
                      <div className="grid grid-cols-1 gap-2 px-3 py-3 md:grid-cols-6 md:items-center">
                        <div className="font-mono text-xs font-bold tabular-nums text-[#0F2A4A]">
                          {concern.num}
                        </div>
                        <div className="font-medium text-[#1B2733]">
                          {concern.type}
                        </div>
                        <div className="text-[#546374]">{concern.dept}</div>
                        <div className="font-mono text-xs tabular-nums text-[#546374]">
                          {new Date(concern.date).toLocaleDateString('ar-DZ')}
                        </div>
                        <div>
                          <StatusIndicator status={concern.status} />
                        </div>
                        <div>
                          <select
                            aria-label={`تحديث حالة ${concern.num}`}
                            disabled={savingNum === concern.num}
                            value={concern.status}
                            onChange={(e) =>
                              void handleConcernUpdate(
                                concern.num,
                                e.target.value as ConcernStatus,
                                noteDrafts[concern.num]
                              )
                            }
                            className="min-h-[36px] w-full rounded-md border border-[#DDE4EE] bg-white px-2 text-xs font-medium text-[#0F2A4A] focus:border-[#0E7C7E] focus:outline-none"
                          >
                            {CONCERN_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="border-t border-[#F1F5F9] bg-[#FAFBFD] px-3 py-2.5 text-xs text-[#546374]">
                        <p className="text-[#1B2733]">
                          {concern.text}
                          {concern.studentCardId ? (
                            <span className="ms-2 font-mono font-semibold text-[#0F2A4A]">
                              · بطاقة الطالب: {concern.studentCardId}
                            </span>
                          ) : null}
                          {concern.name ? (
                            <span className="ms-2 font-semibold text-[#0F2A4A]">
                              ({concern.name})
                            </span>
                          ) : null}
                        </p>
                        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={noteDrafts[concern.num] ?? ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [concern.num]: e.target.value,
                              }))
                            }
                            placeholder="إضافة رد أو ملاحظة للطالب تظهر عند التتبع..."
                            className="min-h-[34px] flex-1 rounded-md border border-[#DDE4EE] bg-white px-2.5 text-xs text-[#1B2733] focus:border-[#0E7C7E] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingNum === concern.num}
                            onClick={() =>
                              void handleConcernUpdate(
                                concern.num,
                                concern.status,
                                noteDrafts[concern.num]
                              )
                            }
                            className="min-h-[34px] shrink-0 rounded-md bg-[#0F2A4A] px-3 text-xs font-semibold text-white hover:bg-[#173A63] disabled:opacity-60"
                          >
                            حفظ الرد
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-[#546374]"
                  >
                    لا توجد انشغالات مطابقة للعرض.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Suggestions Table */}
      <div className="mb-6 rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <h2 className="mb-4 font-display text-lg font-bold text-[#0F2A4A]">
          الاقتراحات الواردة
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DDE4EE] bg-[#F4F7FB] text-xs font-semibold text-[#0F2A4A]">
                <th className="px-3 py-3 text-start">المجال</th>
                <th className="px-3 py-3 text-start">المصدر</th>
                <th className="px-3 py-3 text-start">النص</th>
                <th className="px-3 py-3 text-start">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE4EE]">
              {data && data.suggestions.length > 0 ? (
                data.suggestions.map((sug) => (
                  <tr key={sug.id}>
                    <td className="px-3 py-3 font-medium text-[#0F2A4A]">
                      {sug.area}
                    </td>
                    <td className="px-3 py-3 text-[#546374]">{sug.from}</td>
                    <td className="px-3 py-3 text-[#1B2733]">{sug.text}</td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-[#546374]">
                      {new Date(sug.date).toLocaleDateString('ar-DZ')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-sm text-[#546374]"
                  >
                    لا توجد اقتراحات مسجلة بعد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Governance Roles */}
      <div className="rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_2px_8px_rgba(15,42,74,0.03)]">
        <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
          الصلاحيات المقترحة
        </h2>
        <dl className="mt-4 divide-y divide-[#EEF2F8]">
          {GOVERNANCE_ROLES.map((item) => (
            <div
              key={item.role}
              className="grid grid-cols-1 gap-1 py-3 text-sm sm:grid-cols-4 sm:gap-4"
            >
              <dt className="font-semibold text-[#0F2A4A]">{item.role}</dt>
              <dd className="text-[#546374] sm:col-span-3">{item.scope}</dd>
            </div>
          ))}
        </dl>
      </div>

      <SurveyPreviewModal
        survey={previewSurvey}
        template={previewTemplate}
        onClose={() => setPreviewSurvey(null)}
      />
    </section>
  );
}
