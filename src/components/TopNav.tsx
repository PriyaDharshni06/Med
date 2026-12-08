import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import { useLenis } from '../context/LenisContext.tsx';

interface TopNavProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

const HUB_ITEMS: Array<{ route: PageRoute; label: string; desc: string }> = [
  { route: 'research-hub', label: 'Medical Research Hub', desc: 'Peer-reviewed journals & saved cohorts' },
  { route: 'network', label: 'Doctor Network', desc: 'Global specialist directory & forums' },
  { route: 'cases', label: 'Clinical Case Studies', desc: 'De-identified imaging & peer consults' },
  { route: 'knowledge', label: 'Knowledge Center', desc: 'Guidelines, biotech & discoveries' },
  { route: 'conferences', label: 'Conferences & Events', desc: 'International congresses & CME' },
];

export const TopNav: React.FC<TopNavProps> = ({ currentPage, onNavigate }) => {
  const { user } = useAuth();
  const { lenis } = useLenis();
  const [hubOpen, setHubOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const hubRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (hubRef.current && !hubRef.current.contains(e.target as Node)) {
        setHubOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isHubActive = HUB_ITEMS.some((item) => item.route === currentPage);

  const go = (route: PageRoute) => {
    onNavigate(route);
    setHubOpen(false);
    setMobileOpen(false);
    if (lenis) {
      lenis.scrollTo(0, { immediate: false });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const primaryActionRoute: PageRoute = user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'auth';
  const primaryActionLabel = user ? (user.role === 'admin' ? 'Admin Console' : 'Dashboard') : 'Sign In';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="text-lg font-bold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 cursor-pointer"
        >
          MEDINEXUS
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => go('ai-research')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              currentPage === 'ai-research'
                ? 'border-teal-600 text-[#0B192C]'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            AI Research
          </button>

          <button
            type="button"
            onClick={() => go('prediction')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              currentPage === 'prediction'
                ? 'border-teal-600 text-[#0B192C]'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            Disease Prediction
          </button>

          <button
            type="button"
            onClick={() => go('monitoring')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              currentPage === 'monitoring'
                ? 'border-teal-600 text-[#0B192C]'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            Global Map
          </button>

          <div className="relative" ref={hubRef}>
            <button
              type="button"
              onClick={() => setHubOpen((v) => !v)}
              aria-expanded={hubOpen}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                isHubActive
                  ? 'border-teal-600 text-[#0B192C]'
                  : 'border-transparent hover:text-[#0B192C]'
              }`}
            >
              <span>Clinical Hub</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${hubOpen ? 'rotate-180' : ''}`} />
            </button>

            {hubOpen && (
              <div className="absolute left-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg p-2 z-50">
                {HUB_ITEMS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => go(item.route)}
                    className={`w-full text-left px-3 py-2.5 rounded-md transition-colors cursor-pointer ${
                      currentPage === item.route
                        ? 'bg-teal-50 text-teal-900'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => go('about')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              currentPage === 'about'
                ? 'border-teal-600 text-[#0B192C]'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            About
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go(primaryActionRoute)}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#0B192C] hover:bg-[#112642] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {primaryActionLabel}
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {(
            [
              ['home', 'Home'],
              ['ai-research', 'AI Research Assistant'],
              ['prediction', 'Disease Prediction'],
              ['monitoring', 'Global Disease Monitoring'],
              ['research-hub', 'Medical Research Hub'],
              ['network', 'Doctor Network'],
              ['cases', 'Clinical Case Studies'],
              ['knowledge', 'Knowledge Center'],
              ['conferences', 'Conferences & Events'],
              ['about', 'About Us'],
              [primaryActionRoute, primaryActionLabel],
            ] as Array<[PageRoute, string]>
          ).map(([route, label]) => (
            <button
              key={route}
              type="button"
              onClick={() => go(route)}
              className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium ${
                currentPage === route ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
