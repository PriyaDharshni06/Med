import React, { useState, useEffect } from 'react';
import { Bookmark, ExternalLink, Search, Send } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type { AIResearchSynthesis, Publication } from '../types.ts';

interface AIResearchPageProps {
  onNavigate: (page: PageRoute) => void;
}

const SAMPLE_QUERIES = [
  'Intensive systolic blood pressure targets vs standard care cardiovascular outcomes',
  'Global antimicrobial resistance surveillance trends and blood-culture denominators',
  'SGLT2 inhibition in chronic kidney disease progression',
  'COPD exacerbation frequency prediction and GOLD ABE stratification',
];

export const AIResearchPage: React.FC<AIResearchPageProps> = ({ onNavigate }) => {
  const { user, bookmarks, toggleBookmark, apiFetch } = useAuth();
  const [query, setQuery] = useState(SAMPLE_QUERIES[0]);
  const [synthesis, setSynthesis] = useState<AIResearchSynthesis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [publications, setPublications] = useState<Publication[]>([]);
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [followUp, setFollowUp] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [bookmarkMessage, setBookmarkMessage] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ publications: Publication[] }>('/api/research/publications')
      .then((res) => setPublications(res.publications))
      .catch(() => {});
  }, [apiFetch]);

  const runSynthesis = async (targetQuery: string) => {
    const trimmed = targetQuery.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AIResearchSynthesis>('/api/research/ai-analyze', {
        method: 'POST',
        body: JSON.stringify({ query: trimmed }),
      });
      setSynthesis(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI research synthesis.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSynthesis(query);
  };

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUp.trim();
    if (!q || chatLoading) return;
    const nextHistory = [...chatHistory, { role: 'user' as const, text: q }];
    setChatHistory(nextHistory);
    setFollowUp('');
    setChatLoading(true);
    try {
      const res = await apiFetch<{ answer: string }>('/api/research/ai-chat', {
        method: 'POST',
        body: JSON.stringify({ question: q, history: nextHistory }),
      });
      setChatHistory([...nextHistory, { role: 'assistant', text: res.answer }]);
    } catch (err: unknown) {
      setChatHistory([
        ...nextHistory,
        {
          role: 'assistant',
          text: `Unable to reach synthesis service: ${err instanceof Error ? err.message : 'Unknown error'}`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleBookmark = async (pubId: string) => {
    if (!user) {
      setBookmarkMessage('Sign in to save publications to your research library.');
      return;
    }
    try {
      const saved = await toggleBookmark(pubId, 'AI Research Synthesis');
      setBookmarkMessage(saved ? 'Publication saved to your dashboard library.' : 'Removed from saved publications.');
      setTimeout(() => setBookmarkMessage(null), 3000);
    } catch (err: unknown) {
      setBookmarkMessage(err instanceof Error ? err.message : 'Failed to update bookmark.');
    }
  };

  const isBookmarked = (pubId: string) => bookmarks.some((b) => b.publicationId === pubId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            AI-Powered Medical Literature Intelligence
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            AI Research Assistant
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Synthesize peer-reviewed trials and surveillance reports, uncover methodological gaps, and inspect verified DOI/PubMed references.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('research-hub')}
          className="px-4 py-2 text-sm font-medium text-[#0B192C] bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Browse Full Literature Hub ({publications.length})
        </button>
      </div>

      {/* Query Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter a clinical research question, biomarker, or epidemiological topic..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Synthesizing Evidence...' : 'Analyze Literature'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 mr-1">Example queries:</span>
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => {
                setQuery(sq);
                runSynthesis(sq);
              }}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors text-left cursor-pointer"
            >
              {sq.length > 52 ? `${sq.slice(0, 52)}...` : sq}
            </button>
          ))}
        </div>
      </div>

      {bookmarkMessage && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-md text-sm flex items-center justify-between">
          <span>{bookmarkMessage}</span>
          {!user && (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="font-semibold underline cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Structured AI Synthesis + Matched Papers */}
        <div className="lg:col-span-8 space-y-6">
          {loading && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/3" />
              <div className="h-20 bg-slate-100 rounded" />
              <div className="h-32 bg-slate-100 rounded" />
            </div>
          )}

          {!loading && !synthesis && (
            <div className="bg-white border border-slate-200 rounded-lg p-8">
              <h2 className="text-lg font-semibold text-[#0B192C]">Ready for Structured Evidence Synthesis</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Submit a research query above to generate an evidence-graded summary anchored to indexed peer-reviewed manuscripts, alongside identified research gaps and emerging clinical trends.
              </p>
            </div>
          )}

          {!loading && synthesis && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs font-mono text-teal-700">
                      AI Synthesis · Model: {synthesis.modelUsed}
                    </div>
                    <h2 className="mt-1 text-xl font-semibold text-[#0B192C]">{synthesis.query}</h2>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Executive Scientific Summary
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{synthesis.executiveSummary}</p>
                </div>

                {synthesis.keyFindings.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
                      Key Evidence Findings &amp; Citations
                    </h3>
                    <div className="space-y-3">
                      {synthesis.keyFindings.map((finding, idx) => (
                        <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                          <div className="text-xs text-slate-500 mb-1">
                            {finding.evidenceGrade} · Reference: <span className="font-mono">{finding.citationRef}</span>
                          </div>
                          <p className="text-sm text-slate-800 leading-relaxed">{finding.claim}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2">
                      Identified Research Gaps
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                      {synthesis.researchGaps.map((gap, i) => (
                        <li key={i}>{gap}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2">
                      Emerging Medical Trends
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                      {synthesis.emergingTrends.map((trend, i) => (
                        <li key={i}>{trend}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
                  Methodological Limitations: {synthesis.limitationsNote}
                </div>
              </div>

              {/* Matched Source Publications */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-base font-semibold text-[#0B192C] mb-4">
                  Indexed Source Publications ({synthesis.matchedPublications.length})
                </h3>
                <div className="divide-y divide-slate-200">
                  {synthesis.matchedPublications.map((pub) => (
                    <div key={pub.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-slate-500">
                            {pub.journal} · {pub.year} · {pub.studyType} · {pub.evidenceLevel}
                          </div>
                          <h4 className="mt-1 text-sm font-semibold text-[#0B192C]">{pub.title}</h4>
                          <p className="mt-1 text-xs text-slate-600">{pub.authors.join(', ')}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBookmark(pub.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors shrink-0 cursor-pointer ${
                            isBookmarked(pub.id)
                              ? 'bg-teal-50 border-teal-600 text-teal-800'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>{isBookmarked(pub.id) ? 'Saved' : 'Bookmark'}</span>
                        </button>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{pub.abstract}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                        <span className="font-mono text-slate-500">DOI: {pub.doi}</span>
                        <a
                          href={pub.pubmedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800 font-medium"
                        >
                          <span>View Original Record</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Interactive Follow-Up Assistant */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-[#0B192C]">Research Methodology Q&amp;A</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ask follow-up questions on trial endpoints, statistical power, or surveillance indicators.
            </p>
          </div>

          <div className="my-4 space-y-3 min-h-[260px] max-h-[420px] overflow-y-auto pr-1">
            {chatHistory.length === 0 && (
              <div className="text-xs text-slate-500 py-8 text-center">
                No follow-up questions yet. Ask about inclusion criteria, confounding bias, or biomarker cutoffs.
              </div>
            )}
            {chatHistory.map((msg, i) => (
              <div
                key={i}
                className={`p-3 rounded-md text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0B192C] text-white ml-6'
                    : 'bg-slate-100 text-slate-800 mr-4'
                }`}
              >
                <div className="font-semibold mb-1 opacity-75">
                  {msg.role === 'user' ? 'Researcher' : 'MEDINEXUS AI'}
                </div>
                <div className="whitespace-pre-wrap">{msg.text}</div>
              </div>
            ))}
            {chatLoading && (
              <div className="p-3 rounded-md text-xs bg-slate-100 text-slate-500 mr-4">
                Analyzing literature context...
              </div>
            )}
          </div>

          <form onSubmit={handleFollowUp} className="pt-3 border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              placeholder="Ask a methodology question..."
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              disabled={chatLoading || !followUp.trim()}
              aria-label="Send question"
              className="px-3 py-2 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-md cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
