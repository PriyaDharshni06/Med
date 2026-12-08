import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { PageRoute } from '../context/AuthContext.tsx';
import { useScrollReveal } from '../hooks/useScrollReveal.ts';
import { useStaggerReveal } from '../hooks/useStaggerReveal.ts';
import { assetUrl } from '../api.ts';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const aboutTextRef = useScrollReveal({ x: -60, opacity: 0, duration: 0.9 });
  const aboutImageRef = useScrollReveal({ x: 60, opacity: 0, duration: 0.9 });
  const statCardsRef = useStaggerReveal('.stat-card', {
    y: 40,
    opacity: 0,
    duration: 0.7,
    stagger: 0.1,
    start: 'top 80%',
  });
  const ctaRef = useScrollReveal({ y: 30, opacity: 0, duration: 0.8 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch bg-white border border-slate-200 rounded-lg p-8">
        <div ref={aboutTextRef} className="lg:col-span-7 flex flex-col justify-center">
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            About MEDINEXUS
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0B192C] text-balance">
            Accelerating Evidence-Based Medicine Through Open Global Intelligence
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            MEDINEXUS was architected to bridge fragmented biomedical literature, population-level epidemiological monitoring, and cross-border clinical collaboration inside one unified, privacy-first research platform.
          </p>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Designed for academic medical centers, hospital research teams, and public health epidemiologists, the platform emphasizes reproducible statistical transparency over opaque predictions.
          </p>
        </div>
        <div ref={aboutImageRef} className="lg:col-span-5">
          <div className="h-64 lg:h-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
            <img
              src={assetUrl("/src/assets/images/about_global_consortium_1796651635619.jpg")}
              alt="MEDINEXUS international research consortium"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section ref={statCardsRef} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card bg-white border border-slate-200 rounded-lg p-6">
          <div className="text-xs font-mono text-slate-500">01. Scientific Integrity</div>
          <h2 className="mt-2 text-lg font-semibold text-[#0B192C]">Zero Fabricated Citations</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Literature records include verified DOIs and direct PubMed or WHO technical reference URLs. AI synthesis strictly anchors claims to indexed abstracts and surfaces methodological limitations.
          </p>
        </div>

        <div className="stat-card bg-white border border-slate-200 rounded-lg p-6">
          <div className="text-xs font-mono text-slate-500">02. Privacy &amp; Compliance</div>
          <h2 className="mt-2 text-lg font-semibold text-[#0B192C]">HIPAA &amp; GDPR Safeguards</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Clinical case uploads enforce informed consent attestation, de-identification confirmation, automated direct-identifier regex screening, scrypt password hashing, and immutable audit trails.
          </p>
        </div>

        <div className="stat-card bg-white border border-slate-200 rounded-lg p-6">
          <div className="text-xs font-mono text-slate-500">03. Clinical Safety</div>
          <h2 className="mt-2 text-lg font-semibold text-[#0B192C]">Research-Use Boundaries</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Experimental prediction models display 95% confidence intervals, calibration curves, and explicit covariate omissions so researchers never mistake cohort modeling for individual diagnosis.
          </p>
        </div>
      </section>

      <section ref={ctaRef} className="bg-[#0B192C] text-white rounded-lg p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-semibold">Ready to collaborate with verified specialists?</h2>
          <p className="mt-1 text-sm text-slate-300">
            Register an institutional researcher profile or explore the AI Research Assistant and Global Disease Map immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white rounded-md transition-colors cursor-pointer"
          >
            <span>Specialist Registration</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai-research')}
            className="px-4 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/20 text-white rounded-md transition-colors cursor-pointer"
          >
            Open Research Engine
          </button>
        </div>
      </section>
    </div>
  );
};
