import React, { useEffect, useState } from 'react';
import { Calendar, Check, ExternalLink, MapPin } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type { ConferenceEvent } from '../types.ts';

interface ConferencesPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const ConferencesPage: React.FC<ConferencesPageProps> = ({ onNavigate }) => {
  const { user, apiFetch } = useAuth();
  const [conferences, setConferences] = useState<ConferenceEvent[]>([]);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [formatFilter, setFormatFilter] = useState('All');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ conferences: ConferenceEvent[]; registeredIds: string[] }>('/api/conferences')
      .then((res) => {
        setConferences(res.conferences);
        setRegisteredIds(res.registeredIds);
      })
      .catch(() => {});
  }, [apiFetch]);

  const toggleRegistration = async (confId: string) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    try {
      const res = await apiFetch<{ registered: boolean; registeredIds: string[] }>(
        `/api/conferences/${confId}/register`,
        { method: 'POST' }
      );
      setRegisteredIds(res.registeredIds);
      setNotice(
        res.registered
          ? 'Conference added to your Professional Dashboard schedule.'
          : 'Conference removed from your schedule.'
      );
      setTimeout(() => setNotice(null), 3500);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Unable to update registration.');
    }
  };

  const filtered = conferences.filter((c) => (formatFilter === 'All' ? true : c.format === formatFilter));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Continuing Medical Education &amp; Symposia
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Conferences &amp; Global Events
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Track upcoming international medical congresses, late-breaking clinical trial sessions, and CME-accredited research symposia.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
          {['All', 'Hybrid', 'In-Person', 'Virtual'].map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                formatFilter === fmt ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-md text-sm">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((conf) => {
          const isRegistered = registeredIds.includes(conf.id);
          return (
            <article key={conf.id} className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500">
                  {conf.specialty} · {conf.format} · <span className="font-mono tabular-nums">{conf.cmeCredits} CME Credits</span>
                </div>
                <h2 className="mt-2 text-lg font-bold text-[#0B192C]">{conf.title}</h2>
                <div className="mt-1 text-xs text-slate-600">{conf.organizer}</div>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono">{conf.startDate} to {conf.endDate}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{conf.location}</span>
                  </span>
                </div>

                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{conf.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <a
                  href={conf.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0B192C]"
                >
                  <span>Official Congress Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => toggleRegistration(conf.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    isRegistered
                      ? 'bg-teal-50 border border-teal-600 text-teal-900'
                      : 'bg-[#0B192C] hover:bg-[#112642] text-white'
                  }`}
                >
                  {isRegistered && <Check className="w-3.5 h-3.5" />}
                  <span>{isRegistered ? 'Saved to Schedule' : user ? 'Save to Schedule' : 'Sign In to Save'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
