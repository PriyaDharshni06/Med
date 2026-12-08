import React, { useEffect, useState } from 'react';
import { Calendar, Check, ExternalLink, LogOut, Trash2, X } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type {
  AuditLogEntry,
  Bookmark,
  CollaborationRequest,
  ConferenceEvent,
  CountryDiseaseStat,
  Publication,
  UserProfile,
} from '../types.ts';

interface DashboardPageProps {
  onNavigate: (page: PageRoute) => void;
}

interface DashboardPayload {
  profile: UserProfile;
  savedPublications: Array<{ bookmark: Bookmark; publication: Publication }>;
  collaborations: CollaborationRequest[];
  upcomingConferences: ConferenceEvent[];
  recommendedPublications: Publication[];
  recentActivity: AuditLogEntry[];
  diseaseTrendHighlights: CountryDiseaseStat[];
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user, logout, toggleBookmark, apiFetch } = useAuth();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiFetch<DashboardPayload>('/api/dashboard')
      .then((res) => setData(res))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleCollabResponse = async (id: string, status: 'accepted' | 'declined') => {
    try {
      await apiFetch(`/api/network/collaborations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleRemoveBookmark = async (pubId: string) => {
    await toggleBookmark(pubId);
    loadDashboard();
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center bg-white border border-slate-200 rounded-lg my-10">
        <h1 className="text-2xl font-bold text-[#0B192C]">Specialist Workspace</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in to access saved manuscripts, collaboration proposals, personalized literature recommendations, and registered CME conferences.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('auth')}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-teal-700">
            Professional Research Workspace · {user.specialty} ·{' '}
            {user.verificationStatus === 'verified' ? 'Verified Specialist' : 'Pending Credential Review'}
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.title} · {user.institution} ({user.country})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#112642] rounded-md cursor-pointer"
            >
              Open Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              onNavigate('home');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {loading && <div className="text-sm text-slate-500 py-8">Loading workspace telemetry...</div>}

      {data && (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-mono uppercase text-slate-500">Saved Manuscripts</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                {data.savedPublications.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-mono uppercase text-slate-500">Collaborations</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                {data.collaborations.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-mono uppercase text-slate-500">Registered Events</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                {data.upcomingConferences.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-mono uppercase text-slate-500">Recent Audit Events</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                {data.recentActivity.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Saved Publications + Recommendations */}
            <div className="lg:col-span-7 space-y-6">
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                  <h2 className="text-base font-semibold text-[#0B192C]">Saved Publications Library</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('research-hub')}
                    className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                  >
                    Browse More
                  </button>
                </div>

                {data.savedPublications.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">
                    No saved publications yet. Bookmark papers from the AI Research Assistant or Research Hub.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {data.savedPublications.map(({ bookmark, publication }) => (
                      <div key={bookmark.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-slate-500">
                            {bookmark.collection} · {publication.journal} ({publication.year})
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-[#0B192C]">{publication.title}</div>
                          <div className="mt-1 text-xs font-mono text-slate-500">DOI: {publication.doi}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={publication.pubmedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open publication link"
                            className="p-1.5 text-slate-500 hover:text-teal-700"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleRemoveBookmark(publication.id)}
                            aria-label="Remove bookmark"
                            className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-base font-semibold text-[#0B192C] border-b border-slate-200 pb-3 mb-4">
                  Personalized Research Recommendations
                </h2>
                <div className="space-y-4">
                  {data.recommendedPublications.map((pub) => (
                    <div key={pub.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                      <div className="text-xs text-slate-500">
                        {pub.specialty} · {pub.journal} · {pub.year}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#0B192C]">{pub.title}</div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-mono text-slate-500">{pub.citationCount.toLocaleString()} citations</span>
                        <a
                          href={pub.pubmedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-teal-700 font-medium hover:underline"
                        >
                          Read Manuscript
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Column: Collaboration Requests + Disease Trends + Conferences + Activity */}
            <div className="lg:col-span-5 space-y-6">
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                  <h2 className="text-base font-semibold text-[#0B192C]">Collaboration Requests</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('network')}
                    className="text-xs font-medium text-teal-700 cursor-pointer"
                  >
                    Open Network
                  </button>
                </div>

                {data.collaborations.length === 0 ? (
                  <p className="text-sm text-slate-500">No active collaboration proposals.</p>
                ) : (
                  <div className="space-y-3">
                    {data.collaborations.map((col) => {
                      const isIncoming = col.toUserId === user.id;
                      return (
                        <div key={col.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                          <div className="text-xs text-slate-500">
                            {isIncoming ? `From ${col.fromUserName}` : `To ${col.toUserName}`} · Status:{' '}
                            <span className="font-semibold text-[#0B192C] capitalize">{col.status}</span>
                          </div>
                          <div className="text-sm font-semibold text-[#0B192C]">{col.projectTitle}</div>
                          <p className="text-xs text-slate-600">{col.message}</p>
                          {isIncoming && col.status === 'pending' && (
                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleCollabResponse(col.id, 'accepted')}
                                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Accept</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCollabResponse(col.id, 'declined')}
                                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                <span>Decline</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                  <h2 className="text-base font-semibold text-[#0B192C]">Disease Trend Highlights</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('monitoring')}
                    className="text-xs font-medium text-teal-700 cursor-pointer"
                  >
                    Global Map
                  </button>
                </div>
                <div className="space-y-2.5 text-xs">
                  {data.diseaseTrendHighlights.map((c) => (
                    <div key={c.isoNumeric} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0">
                      <div>
                        <span className="font-semibold text-[#0B192C]">{c.countryName}</span>
                        <span className="text-slate-500 ml-2">({c.whoRegion})</span>
                      </div>
                      <div className="font-mono tabular-nums text-slate-700">
                        Resp {c.respiratoryPositivityPct}% · AMR {c.amrResistanceIndex}%
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                  <h2 className="text-base font-semibold text-[#0B192C]">Upcoming Conferences</h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('conferences')}
                    className="text-xs font-medium text-teal-700 cursor-pointer"
                  >
                    Explore Events
                  </button>
                </div>
                {data.upcomingConferences.length === 0 ? (
                  <p className="text-xs text-slate-500">No saved conferences yet.</p>
                ) : (
                  <div className="space-y-3">
                    {data.upcomingConferences.map((conf) => (
                      <div key={conf.id} className="text-xs space-y-1">
                        <div className="font-semibold text-[#0B192C]">{conf.title}</div>
                        <div className="flex items-center gap-2 text-slate-500 font-mono">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{conf.startDate} · {conf.location}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
