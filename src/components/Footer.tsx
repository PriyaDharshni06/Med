import React from 'react';
import type { PageRoute } from '../context/AuthContext.tsx';
import { useLenis } from '../context/LenisContext.tsx';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { lenis } = useLenis();

  const go = (route: PageRoute) => {
    onNavigate(route);
    if (lenis) {
      lenis.scrollTo(0, { immediate: false });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-[#0B192C] text-slate-300 border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <div className="text-lg font-bold tracking-tight text-white">MEDINEXUS</div>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              International medical research intelligence, epidemiological surveillance, and peer-reviewed clinical collaboration.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
              Intelligence Modules
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => go('ai-research')} className="hover:text-white transition-colors cursor-pointer">
                  AI Research Assistant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('prediction')} className="hover:text-white transition-colors cursor-pointer">
                  Disease Prediction Lab
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('monitoring')} className="hover:text-white transition-colors cursor-pointer">
                  Global Disease Monitoring
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('research-hub')} className="hover:text-white transition-colors cursor-pointer">
                  Medical Research Hub
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
              Clinical Community
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => go('network')} className="hover:text-white transition-colors cursor-pointer">
                  Doctor Network &amp; Forum
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('cases')} className="hover:text-white transition-colors cursor-pointer">
                  Clinical Case Studies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('knowledge')} className="hover:text-white transition-colors cursor-pointer">
                  Knowledge Center
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('conferences')} className="hover:text-white transition-colors cursor-pointer">
                  Conferences &amp; Events
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
              Governance &amp; Access
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => go('about')} className="hover:text-white transition-colors cursor-pointer">
                  About &amp; Data Provenance
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('auth')} className="hover:text-white transition-colors cursor-pointer">
                  Specialist Sign In / Register
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('dashboard')} className="hover:text-white transition-colors cursor-pointer">
                  Professional Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('admin')} className="hover:text-white transition-colors cursor-pointer">
                  Admin Governance Console
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p className="max-w-3xl leading-relaxed">
            Medical Safety Notice: MEDINEXUS supports academic research, epidemiological analysis, and professional knowledge exchange. Experimental statistical models and AI syntheses do not replace qualified physician judgment or constitute patient diagnosis.
          </p>
          <p className="whitespace-nowrap shrink-0">© 2026 MEDINEXUS Global Consortium</p>
        </div>
      </div>
    </footer>
  );
};
