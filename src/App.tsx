import { ArrowRight, Lock, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AboutView } from './components/AboutView';
import { AdminView } from './components/AdminView';
import { FaqView } from './components/FaqView';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { PolicyView } from './components/PolicyView';
import { ResultsView } from './components/ResultsView';
import { StudentsView } from './components/StudentsView';
import { UniversityCrest } from './components/UniversityCrest';
import {
  adminLogin,
  fetchActiveSurveys,
  fetchPortalMeta,
  fetchPublicStats,
  getStoredAdminToken,
  setStoredAdminToken,
  subscribePortalSync,
} from './lib/api';
import type {
  PortalMeta,
  PublicStatsResponse,
  StudentTabId,
  SurveyTemplate,
  ViewId,
} from './types/portal';

const VALID_VIEWS = new Set<ViewId>([
  'home',
  'about',
  'policy',
  'students',
  'results',
  'faq',
  'admin',
]);

function readHashView(): ViewId {
  const hash = window.location.hash.replace('#', '') as ViewId;
  return VALID_VIEWS.has(hash) ? hash : 'home';
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewId>(() => readHashView());
  const [studentTab, setStudentTab] = useState<StudentTabId | null>(null);
  const [historyStack, setHistoryStack] = useState<ViewId[]>([]);
  const [stats, setStats] = useState<PublicStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [portalMeta, setPortalMeta] = useState<PortalMeta>({
    logoUrl: null,
    policyDocuments: { ar: null, fr: null, en: null },
  });
  const [initialTrackNum, setInitialTrackNum] = useState<string>('');
  const [activeSurveys, setActiveSurveys] = useState<SurveyTemplate[]>([]);
  const [initialSurveyId, setInitialSurveyId] = useState<string | null>(null);
  const [syncVersion, setSyncVersion] = useState(0);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [adminCodeErr, setAdminCodeErr] = useState<string | null>(null);
  const [adminCodeBusy, setAdminCodeBusy] = useState(false);

  const refreshStats = useCallback(async () => {
    try {
      const data = await fetchPublicStats();
      setStats(data);
    } catch {
      // keep previous stats if network hiccups
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const refreshMeta = useCallback(async () => {
    try {
      const meta = await fetchPortalMeta();
      setPortalMeta(meta);
    } catch {
      // keep previous meta if network hiccups
    }
  }, []);

  const refreshActiveSurveys = useCallback(async () => {
    try {
      const res = await fetchActiveSurveys();
      setActiveSurveys(res.surveys);
    } catch {
      // keep previous active surveys if network hiccups
    }
  }, []);

  const handleDataChanged = useCallback(() => {
    void refreshStats();
    void refreshActiveSurveys();
  }, [refreshStats, refreshActiveSurveys]);

  useEffect(() => {
    void refreshStats();
    void refreshMeta();
    void refreshActiveSurveys();
  }, [refreshStats, refreshMeta, refreshActiveSurveys]);

  useEffect(() => {
    return subscribePortalSync((ev) => {
      if (ev.scope === 'all') {
        void refreshStats();
        void refreshMeta();
        void refreshActiveSurveys();
      } else if (ev.scope === 'surveys') {
        void refreshStats();
      } else if (ev.scope === 'templates') {
        void refreshActiveSurveys();
        void refreshStats();
      } else if (ev.scope === 'concerns' || ev.scope === 'suggestions') {
        void refreshStats();
      } else if (ev.scope === 'meta') {
        void refreshMeta();
      }
      setSyncVersion((v) => v + 1);
    });
  }, [refreshActiveSurveys, refreshMeta, refreshStats]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentView(readHashView());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (view: ViewId, nextStudentTab?: StudentTabId) => {
      if (nextStudentTab) {
        setStudentTab(nextStudentTab);
      } else if (view === 'students') {
        setStudentTab(null);
      }
      if (view !== currentView) {
        setHistoryStack((prev) => [...prev, currentView]);
        try {
          window.history.pushState({ view }, '', `#${view}`);
        } catch {
          // ignore sandbox history restriction
        }
        setCurrentView(view);
      }
      if (view === 'results' || view === 'home') {
        void refreshStats();
      }
      if (view === 'policy' || view === 'home') {
        void refreshMeta();
      }
      if (view === 'home') {
        void refreshActiveSurveys();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentView, refreshActiveSurveys, refreshMeta, refreshStats]
  );

  const handleBack = () => {
    if (historyStack.length > 0) {
      const prevView = historyStack[historyStack.length - 1];
      setHistoryStack((prev) => prev.slice(0, -1));
      setCurrentView(prevView);
      try {
        window.history.replaceState({ view: prevView }, '', `#${prevView}`);
      } catch {
        // ignore
      }
    } else {
      navigate('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackFromHome = useCallback(
    (num: string) => {
      setInitialTrackNum(num);
      navigate('home');
    },
    [navigate]
  );

  const handleOpenSurvey = useCallback(
    (surveyId: string) => {
      setInitialSurveyId(surveyId);
      navigate('students', 'survey');
    },
    [navigate]
  );

  const handleTriggerAdmin = useCallback(() => {
    if (getStoredAdminToken()) {
      navigate('admin');
      return;
    }
    setAdminCode('');
    setAdminCodeErr(null);
    setAdminModalOpen(true);
  }, [navigate]);

  useEffect(() => {
    if (!adminModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdminModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adminModalOpen]);

  const handleAdminModalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAdminCodeErr(null);
    setAdminCodeBusy(true);
    try {
      const res = await adminLogin(adminCode);
      setStoredAdminToken(res.token);
      setAdminModalOpen(false);
      setAdminCode('');
      navigate('admin');
    } catch (err) {
      setAdminCodeErr(
        err instanceof Error ? err.message : 'الرقم السري غير صحيح.'
      );
    } finally {
      setAdminCodeBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#1B2733]">
      <Navbar
        currentView={currentView}
        logoUrl={portalMeta.logoUrl}
        onNavigate={(v) => navigate(v)}
        onTriggerAdmin={handleTriggerAdmin}
      />

      {currentView !== 'home' && (
        <div className="border-b border-[#DDE4EE] bg-white/90 backdrop-blur-xs no-print">
          <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[44px] items-center gap-2 py-2 text-sm font-semibold text-[#0F2A4A] transition-colors hover:text-[#0E7C7E]"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#EAF4F4] text-[#0E7C7E]">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>رجوع</span>
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            stats={stats}
            activeSurveys={activeSurveys}
            logoUrl={portalMeta.logoUrl}
            initialTrackNum={initialTrackNum}
            onClearInitialTrackNum={() => setInitialTrackNum('')}
            onOpenSurvey={handleOpenSurvey}
            onNavigate={navigate}
          />
        )}
        {currentView === 'about' && <AboutView />}
        {currentView === 'policy' && <PolicyView meta={portalMeta} />}
        {currentView === 'students' && (
          <StudentsView
            activeTab={studentTab}
            initialSurveyId={initialSurveyId}
            prefetchedSurveys={activeSurveys}
            syncVersion={syncVersion}
            onConsumeInitialSurveyId={() => setInitialSurveyId(null)}
            onTabChange={setStudentTab}
            onTrackFromHome={handleTrackFromHome}
            onDataChanged={handleDataChanged}
          />
        )}
        {currentView === 'results' && (
          <ResultsView
            stats={stats}
            loading={statsLoading}
            onStartSurvey={() => navigate('students', 'survey')}
          />
        )}
        {currentView === 'faq' && <FaqView />}
        {currentView === 'admin' && (
          <AdminView
            syncVersion={syncVersion}
            onDataChanged={handleDataChanged}
            onMetaChanged={setPortalMeta}
            onLoggedOut={() => navigate('home')}
          />
        )}
      </main>

      {adminModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091D34]/65 px-4 backdrop-blur-xs"
          onClick={() => setAdminModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#DDE4EE] bg-white p-6 shadow-[0_18px_45px_rgba(10,31,56,0.28)] sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F8] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF4F4] text-[#0E7C7E]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="admin-modal-title"
                    className="font-display text-lg font-bold text-[#0F2A4A]"
                  >
                    دخول لوحة الجودة
                  </h2>
                  <p className="text-xs text-[#546374]">
                    فضاء مسؤولي خلية الجودة
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setAdminModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#546374] transition-colors hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAdminModalSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="adminModalCode"
                  className="mb-1.5 block text-sm font-semibold text-[#0F2A4A]"
                >
                  الرقم السري
                </label>
                <input
                  id="adminModalCode"
                  type="password"
                  required
                  autoFocus
                  dir="ltr"
                  placeholder="أدخل الرقم السري..."
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[#DDE4EE] bg-white px-3 text-sm text-[#1B2733] placeholder:text-right focus:border-[#0E7C7E] focus:outline-none"
                />
              </div>

              {adminCodeErr && (
                <p role="alert" className="text-sm font-medium text-[#C0392B]">
                  {adminCodeErr}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#DDE4EE] px-4 py-2 text-sm font-semibold text-[#546374] transition-colors hover:bg-[#F4F7FB] hover:text-[#0F2A4A]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={adminCodeBusy}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0E7C7E] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B6668] disabled:opacity-60"
                >
                  {adminCodeBusy ? 'جاري التحقق...' : 'دخول'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="border-t border-[#1A3B63] bg-gradient-to-b from-[#0F2A4A] to-[#0A1E36] py-9 text-center text-sm text-[#B9C7D9] no-print">
        <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-3 px-4 sm:px-6">
          <UniversityCrest logoUrl={portalMeta.logoUrl} size="sm" />
          <p className="font-display font-semibold text-white">
            بوابة الجودة – كلية التكنولوجيا · جامعة عمار ثليجي بالأغواط
          </p>
          <p className="text-xs text-[#94A9C2]">
            نظام إدارة الجودة ISO 9001:2026 · جميع البيانات محفوظة وفق سياسة
            الخصوصية الجامعية
          </p>
        </div>
      </footer>
    </div>
  );
}
