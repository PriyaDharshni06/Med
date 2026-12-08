import React from 'react';
import { ArrowRight, BookOpen, Globe2, Microscope, ShieldCheck, Stethoscope, TrendingUp } from 'lucide-react';
import type { PageRoute } from '../context/AuthContext.tsx';
import { useHeroAnimation } from '../hooks/useHeroAnimation.ts';
import { useScrollReveal } from '../hooks/useScrollReveal.ts';
import { useStaggerReveal } from '../hooks/useStaggerReveal.ts';
import { assetUrl } from '../api.ts';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { titleRef, subtitleRef, descRef, buttonsRef, imageRef } = useHeroAnimation();

  const kpiRef = useStaggerReveal('.kpi-item', {
    y: 30,
    opacity: 0,
    duration: 0.6,
    stagger: 0.12,
    start: 'top 85%',
  });

  const cardsRef = useStaggerReveal('.feature-card', {
    y: 40,
    opacity: 0,
    duration: 0.7,
    stagger: 0.1,
    start: 'top 80%',
  });

  const credibilityImageRef = useScrollReveal({ x: -60, opacity: 0, duration: 0.9 });
  const credibilityTextRef = useScrollReveal({ x: 60, opacity: 0, duration: 0.9 });

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p
                ref={subtitleRef}
                className="text-xs font-mono uppercase tracking-wider text-teal-700 mb-4">
                International Clinical &amp; Epidemiological Intelligence
              </p>
              <h1
                ref={titleRef}
                className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0B192C] leading-[1.15] text-balance">
                Evidence-Grounded Research &amp; Global Disease Intelligence
              </h1>
              <p
                ref={descRef}
                className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                MEDINEXUS unites verified peer-reviewed literature synthesis, calibrated statistical risk modeling, WHO/CDC-aligned global surveillance, and anonymized clinical case exchange for physicians and biomedical researchers worldwide.
              </p>

              <div ref={buttonsRef} className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('ai-research')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open AI Research Assistant</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('monitoring')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Global Disease Map</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-96 lg:h-full min-h-[340px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  ref={imageRef}
                  src={assetUrl("/src/assets/images/hero_medinexus_research_1796651635445.jpg")}
                  alt="MEDINEXUS translational medical research and biophotonics institute"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Institutional KPI Strip below Hero Split */}
          <div ref={kpiRef} className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="kpi-item">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                Surveillance Coverage
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                24 Territories
              </div>
              <div className="mt-1 text-xs text-slate-500">
                WHO GISRS, GLASS &amp; CDC baseline indicators
              </div>
            </div>

            <div className="kpi-item">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                Statistical Risk Cohorts
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                3 Validated Models
              </div>
              <div className="mt-1 text-xs text-slate-500">
                CVD, T2D metabolic &amp; COPD exacerbation bounds
              </div>
            </div>

            <div className="kpi-item">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                Literature Provenance
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                100% DOI-Linked
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Zero fabricated citations or synthetic outcomes
              </div>
            </div>

            <div className="kpi-item">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                Privacy Architecture
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                HIPAA &amp; GDPR
              </div>
              <div className="mt-1 text-xs text-slate-500">
                De-identification screening &amp; immutable audit logs
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Intelligence Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div ref={useScrollReveal({ y: 30, opacity: 0, duration: 0.8 })} className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C] text-balance">
            Integrated Modules for Clinical Research &amp; Public Health
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Navigate directly to any specialized workbench across literature intelligence, risk modeling, surveillance, and peer review.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              route: 'ai-research' as PageRoute,
              icon: Microscope,
              title: 'AI Research Assistant',
              meta: 'Literature Synthesis · Gap Analysis',
              desc: 'Query peer-reviewed clinical studies and receive structured syntheses with evidence grades, DOIs, and identified methodological gaps.',
            },
            {
              route: 'prediction' as PageRoute,
              icon: TrendingUp,
              title: 'Disease Prediction Lab',
              meta: 'Calibrated Logistic Models · 95% CI',
              desc: 'Evaluate cardiovascular, metabolic, and respiratory research risk profiles with transparent covariate attributions and calibration curves.',
            },
            {
              route: 'monitoring' as PageRoute,
              icon: Globe2,
              title: 'Global Disease Monitoring',
              meta: 'Interactive World Map · WHO / CDC',
              desc: 'Inspect country-level respiratory positivity, antimicrobial resistance, and cardiovascular trends with multi-year historical baselines.',
            },
            {
              route: 'cases' as PageRoute,
              icon: Stethoscope,
              title: 'Clinical Case Studies',
              meta: 'De-identified Imaging · Specialist Review',
              desc: 'Examine diagnostic imaging cases, contribute evidence-cited specialist opinions, and upload anonymized teaching studies with consent checks.',
            },
            {
              route: 'network' as PageRoute,
              icon: BookOpen,
              title: 'Doctor Network & Research Hub',
              meta: 'Cross-Border Cohorts · Peer Forum',
              desc: 'Connect with verified specialists across institutions, propose multicenter collaborations, and organize bookmarked manuscripts.',
            },
            {
              route: 'knowledge' as PageRoute,
              icon: ShieldCheck,
              title: 'Knowledge Center & Events',
              meta: 'Clinical Guidelines · CME Congresses',
              desc: 'Read condensed clinical practice updates, biomedical engineering monographs, and register for accredited international conferences.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.route}
                type="button"
                onClick={() => onNavigate(card.route)}
                className="feature-card group text-left bg-white border border-slate-200 hover:border-teal-600/60 rounded-lg p-6 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-md bg-slate-100 text-[#0B192C] flex items-center justify-center group-hover:bg-teal-50 group-hover:text-teal-700 transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors" />
                  </div>
                  <div className="mt-4 text-xs text-slate-500">{card.meta}</div>
                  <h3 className="mt-1 text-lg font-semibold text-[#0B192C]">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Institutional Credibility Split */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div ref={credibilityImageRef} className="lg:col-span-6">
            <div className="h-72 sm:h-80 lg:h-full min-h-[300px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={assetUrl("/src/assets/images/about_global_consortium_1796651635619.jpg")}
                alt="International medical researchers collaborating inside an academic medical consortium atrium"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div ref={credibilityTextRef} className="lg:col-span-6 flex flex-col justify-center">
            <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
              Scientific Credibility &amp; Data Provenance
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C] text-balance">
              Built for Transparency Between Reference Data and Experimental Models
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Every module in MEDINEXUS separates verified peer-reviewed literature and WHO/CDC baseline datasets from demonstration statistical projections. Clinical case submissions undergo automated identifier screening and require explicit patient consent attestation.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-sm">
              <div>
                <div className="font-semibold text-[#0B192C]">Credential Governance</div>
                <p className="mt-1 text-slate-600">
                  Admin verification workflow for medical licenses, ORCID profiles, and clinical discussions.
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#0B192C]">Non-Diagnostic Guardrails</div>
                <p className="mt-1 text-slate-600">
                  Predictive estimators expose confidence bounds, cohort origins, and explicit limitations.
                </p>
              </div>
            </div>
            <div className="mt-7">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <span>Read Governance &amp; Privacy Standards</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
