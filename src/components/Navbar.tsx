import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ViewId } from '../types/portal';
import { UniversityCrest } from './UniversityCrest';

interface NavbarProps {
  currentView: ViewId;
  logoUrl: string | null;
  onNavigate: (view: ViewId) => void;
  onTriggerAdmin: () => void;
}

const NAV_LINKS: Array<{ id: ViewId; label: string }> = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'students', label: 'فضاء الطلبة' },
  { id: 'results', label: 'نتائج الجودة' },
  { id: 'faq', label: 'أسئلة شائعة' },
];

export function Navbar({
  currentView,
  logoUrl,
  onNavigate,
  onTriggerAdmin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const logoClicksRef = useRef(0);
  const logoResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (logoResetTimerRef.current !== null) {
        window.clearTimeout(logoResetTimerRef.current);
      }
    };
  }, []);

  const handleNav = (id: ViewId) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const handleLogoClick = () => {
    if (logoResetTimerRef.current !== null) {
      window.clearTimeout(logoResetTimerRef.current);
    }

    logoClicksRef.current += 1;

    if (logoClicksRef.current >= 3) {
      logoClicksRef.current = 0;
      logoResetTimerRef.current = null;
      setMobileOpen(false);
      onTriggerAdmin();
      return;
    }

    logoResetTimerRef.current = window.setTimeout(() => {
      logoClicksRef.current = 0;
      logoResetTimerRef.current = null;
    }, 1500);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0F2A4A]/95 text-white shadow-[0_2px_14px_rgba(10,31,56,0.2)] backdrop-blur-sm no-print">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Circular Crest + Single-line Brand Wordmark */}
        <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label="شعار الجامعة"
            className="inline-flex shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C49124]"
          >
            <UniversityCrest logoUrl={logoUrl} size="sm" />
          </button>
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display text-start text-base font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C49124] sm:text-lg"
          >
            بوابة الجودة · كلية التكنولوجيا
          </button>
        </div>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-6 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = currentView === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className={`relative shrink-0 whitespace-nowrap py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C49124] ${
                  active ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#C49124]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Mobile menu button */}
        <div className="flex shrink-0 items-center lg:hidden">
          <button
            type="button"
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 hover:text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0D233E] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = currentView === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNav(link.id)}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-start text-sm font-medium transition-colors ${
                    active
                      ? 'bg-white/12 text-white'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
