import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, ExternalLink, Search } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type { Publication } from '../types.ts';

interface ResearchHubPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const ResearchHubPage: React.FC<ResearchHubPageProps> = ({ onNavigate }) => {
  const { user, bookmarks, toggleBookmark, apiFetch } = useAuth();
  const [publications, setPublications] = useState<Publication[]>([]);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [studyType, setStudyType] = useState('All');
  const [selectedPub, setSelectedPub] = useState<Publication | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ publications: Publication[] }>('/api/research/publications')
      .then((res) => setPublications(res.publications))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch]);

  const specialties = useMemo(() => {
    const set = new Set(publications.map((p) => p.specialty));
    return ['All', ...Array.from(set)];
  }, [publications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publications.filter((p) => {
      if (specialty !== 'All' && p.specialty !== specialty) return false;
      if (studyType !== 'All' && p.studyType !== studyType) return false;
      if (q) {
        const hay = `${p.title} ${p.abstract} ${p.journal} ${p.authors.join(' ')} ${p.doi}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [publications, search, specialty, studyType]);

  const isBookmarked = (id: string) => bookmarks.some((b) => b.publicationId === id);

  const handleBookmark = async (pubId: string) => {
    if (!user) {
      setNotice('Sign in to bookmark research manuscripts.');
      return;
    }
    try {
      const saved = await toggleBookmark(pubId, 'Medical Research Hub');
      setNotice(saved ? 'Manuscript added to your saved library.' : 'Removed from saved library.');
      setTimeout(() => setNotice(null), 3000);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Unable to update bookmark.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Peer-Reviewed Manuscript Repository
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Medical Research Hub
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Search verified clinical trials, longitudinal cohorts, and WHO/CDC reference reports with direct DOI records and personal library organization.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ai-research')}
          className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Synthesize with AI Assistant
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, journal, keyword, or DOI..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            {specialties.map((sp) => (
              <option key={sp} value={sp}>
                {sp === 'All' ? 'All Specialties' : sp}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={studyType}
            onChange={(e) => setStudyType(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="All">All Study Types</option>
            <option value="Randomized Controlled Trial">Randomized Controlled Trial</option>
            <option value="Cohort Study">Cohort Study</option>
            <option value="Clinical Guideline">Clinical Guideline</option>
            <option value="Surveillance Report">Surveillance Report</option>
          </select>
        </div>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-md text-sm flex items-center justify-between">
          <span>{notice}</span>
          {!user && (
            <button type="button" onClick={() => onNavigate('auth')} className="font-semibold underline cursor-pointer">
              Sign In
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500 py-10">Loading verified publications...</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((pub) => (
            <article key={pub.id} className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {pub.specialty} · {pub.journal} · {pub.year} · {pub.studyType} · {pub.evidenceLevel}
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-[#0B192C]">
                    <button
                      type="button"
                      onClick={() => setSelectedPub(pub)}
                      className="text-left hover:text-teal-700 transition-colors cursor-pointer"
                    >
                      {pub.title}
                    </button>
                  </h2>
                  <div className="mt-1 text-xs text-slate-600">{pub.authors.join(', ')}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBookmark(pub.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                      isBookmarked(pub.id)
                        ? 'bg-teal-50 border-teal-600 text-teal-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{isBookmarked(pub.id) ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{pub.abstract}</p>

              <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-slate-500">
                  <span className="font-mono">DOI: {pub.doi}</span>
                  <span className="font-mono tabular-nums">{pub.citationCount.toLocaleString()} citations</span>
                  <span>{pub.dataSourceLabel}</span>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setSelectedPub(pub)}
                    className="font-medium text-[#0B192C] hover:text-teal-700 cursor-pointer"
                  >
                    Inspect Key Findings
                  </button>
                  <a
                    href={pub.pubmedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800"
                  >
                    <span>PubMed / Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </article>
          ))}

          {filtered.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
              No publications match your search criteria.
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedPub && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="text-xs text-slate-500">
              {selectedPub.journal} · {selectedPub.year} · {selectedPub.evidenceLevel}
            </div>
            <h3 className="text-xl font-bold text-[#0B192C]">{selectedPub.title}</h3>
            <p className="text-xs text-slate-600">{selectedPub.authors.join(', ')}</p>
            <div className="pt-3 border-t border-slate-200">
              <h4 className="text-xs font-mono uppercase text-slate-500">Abstract</h4>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{selectedPub.abstract}</p>
            </div>
            <div>
              <h4 className="text-xs font-mono uppercase text-slate-500">Key Findings</h4>
              <ul className="mt-1.5 space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {selectedPub.keyFindings.map((k, idx) => (
                  <li key={idx}>{k}</li>
                ))}
              </ul>
            </div>
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
              <a
                href={selectedPub.pubmedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
              >
                <span>Open External Reference</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setSelectedPub(null)}
                className="px-4 py-2 text-sm font-medium bg-slate-100 hover:bg-slate-200 text-[#0B192C] rounded-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
