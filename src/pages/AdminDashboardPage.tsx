import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type { AuditLogEntry, ClinicalCase, ForumThread, Publication, UserProfile } from '../types.ts';

interface AdminDashboardPageProps {
  onNavigate: (page: PageRoute) => void;
}

interface AdminOverview {
  users: UserProfile[];
  publications: Publication[];
  cases: ClinicalCase[];
  threads: ForumThread[];
  auditLogs: AuditLogEntry[];
  metrics: {
    totalUsers: number;
    verifiedDoctors: number;
    pendingVerification: number;
    approvedPublications: number;
    activeCases: number;
    auditEventsCount: number;
  };
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const { user, apiFetch } = useAuth();
  const [tab, setTab] = useState<'credentials' | 'moderation' | 'publications' | 'audit'>('credentials');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add publication form
  const [pubTitle, setPubTitle] = useState('');
  const [pubJournal, setPubJournal] = useState('');
  const [pubSpecialty, setPubSpecialty] = useState('Cardiology');
  const [pubDoi, setPubDoi] = useState('');
  const [pubAbstract, setPubAbstract] = useState('');

  const loadOverview = () => {
    if (!user || user.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiFetch<AdminOverview>('/api/admin/overview')
      .then((res) => setOverview(res))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load admin overview.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const updateUserVerification = async (id: string, verificationStatus: 'verified' | 'pending' | 'flagged') => {
    try {
      await apiFetch(`/api/admin/users/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      });
      setNotice(`Specialist credential status updated to ${verificationStatus}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update credential.');
    }
  };

  const moderateCase = async (id: string, moderationStatus: 'approved' | 'flagged') => {
    try {
      await apiFetch(`/api/admin/cases/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus }),
      });
      setNotice(`Clinical case moderation updated to ${moderationStatus}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to moderate case.');
    }
  };

  const moderateThread = async (id: string, moderationStatus: 'approved' | 'flagged') => {
    try {
      await apiFetch(`/api/admin/threads/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus }),
      });
      setNotice(`Forum thread status updated to ${moderationStatus}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to moderate thread.');
    }
  };

  const moderatePublication = async (id: string, moderationStatus: 'approved' | 'archived') => {
    try {
      await apiFetch(`/api/admin/publications/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus }),
      });
      setNotice(`Publication status updated to ${moderationStatus}.`);
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update publication.');
    }
  };

  const addPublication = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/publications', {
        method: 'POST',
        body: JSON.stringify({
          title: pubTitle,
          journal: pubJournal,
          specialty: pubSpecialty,
          doi: pubDoi,
          abstract: pubAbstract,
          year: 2026,
        }),
      });
      setPubTitle('');
      setPubJournal('');
      setPubDoi('');
      setPubAbstract('');
      setNotice('Curated publication added to MEDINEXUS Research Hub.');
      loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add publication.');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center bg-white border border-slate-200 rounded-lg my-10 space-y-4">
        <ShieldAlert className="w-8 h-8 text-amber-700 mx-auto" />
        <h1 className="text-2xl font-bold text-[#0B192C]">Administrator Access Required</h1>
        <p className="text-sm text-slate-600">
          This governance console is restricted to verified platform compliance administrators. Sign in with an administrator account to manage credentials, moderate discussions, and inspect audit logs.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('auth')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B192C] hover:bg-[#112642] rounded-md cursor-pointer"
        >
          Sign In as Administrator
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Platform Governance, Credentialing &amp; Audit
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Administration Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as {user.fullName} · {user.institution}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {(
            [
              ['credentials', 'Credentials'],
              ['moderation', 'Moderation'],
              ['publications', 'Publications'],
              ['audit', 'Audit Logs'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === id ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-md text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {loading && <div className="text-sm text-slate-500">Loading governance records...</div>}

      {overview && (
        <>
          {/* Platform Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              ['Registered Accounts', overview.metrics.totalUsers],
              ['Verified Doctors', overview.metrics.verifiedDoctors],
              ['Pending Review', overview.metrics.pendingVerification],
              ['Approved Papers', overview.metrics.approvedPublications],
              ['Active Cases', overview.metrics.activeCases],
              ['Audit Events', overview.metrics.auditEventsCount],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">{label}</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#0B192C]">{val}</div>
              </div>
            ))}
          </div>

          {tab === 'credentials' && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 overflow-x-auto">
              <h2 className="text-base font-semibold text-[#0B192C] mb-4">
                Doctor &amp; Researcher Credential Verification
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-mono uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Specialist</th>
                    <th className="py-2.5 pr-4">Institution &amp; Country</th>
                    <th className="py-2.5 pr-4">License / ORCID</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {overview.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-[#0B192C]">{u.fullName}</div>
                        <div className="text-xs text-slate-500">{u.email} · {u.specialty}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-700">
                        {u.institution} ({u.country})
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                        <div>{u.licenseNumber || 'Not provided'}</div>
                        <div className="text-slate-400">{u.orcid || 'No ORCID'}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium capitalize">
                        <span
                          className={
                            u.verificationStatus === 'verified'
                              ? 'text-teal-700'
                              : u.verificationStatus === 'flagged'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }
                        >
                          {u.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => updateUserVerification(u.id, 'verified')}
                          className="px-2.5 py-1 text-xs font-medium bg-teal-700 hover:bg-teal-800 text-white rounded cursor-pointer"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => updateUserVerification(u.id, 'flagged')}
                          className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-800 rounded cursor-pointer"
                        >
                          Flag
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'moderation' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0B192C]">Clinical Case Studies Moderation</h2>
                {overview.cases.map((c) => (
                  <div key={c.id} className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                    <div className="text-xs text-slate-500">
                      {c.authorName} · Status: <span className="font-semibold capitalize">{c.moderationStatus}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#0B192C]">{c.title}</div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => moderateCase(c.id, 'approved')}
                        className="px-3 py-1 text-xs font-medium bg-teal-700 text-white rounded cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateCase(c.id, 'flagged')}
                        className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 text-rose-700 rounded cursor-pointer"
                      >
                        Flag / Hold
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0B192C]">Forum Discussions Moderation</h2>
                {overview.threads.map((t) => (
                  <div key={t.id} className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                    <div className="text-xs text-slate-500">
                      {t.authorName} · Status: <span className="font-semibold capitalize">{t.moderationStatus}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#0B192C]">{t.title}</div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => moderateThread(t.id, 'approved')}
                        className="px-3 py-1 text-xs font-medium bg-teal-700 text-white rounded cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => moderateThread(t.id, 'flagged')}
                        className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 text-rose-700 rounded cursor-pointer"
                      >
                        Flag / Hide
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'publications' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0B192C]">Manage Indexed Publications</h2>
                <div className="divide-y divide-slate-200">
                  {overview.publications.map((pub) => (
                    <div key={pub.id} className="py-3.5 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500">
                          {pub.journal} ({pub.year}) · Status: <span className="font-semibold capitalize">{pub.moderationStatus}</span>
                        </div>
                        <div className="text-sm font-semibold text-[#0B192C]">{pub.title}</div>
                        <div className="text-xs font-mono text-slate-500">DOI: {pub.doi}</div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => moderatePublication(pub.id, 'approved')}
                          className="px-2.5 py-1 text-xs bg-teal-700 text-white rounded cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => moderatePublication(pub.id, 'archived')}
                          className="px-2.5 py-1 text-xs bg-slate-100 text-slate-700 rounded cursor-pointer"
                        >
                          Archive
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={addPublication} className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0B192C]">Index Verified Publication</h2>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Manuscript Title</label>
                  <input
                    type="text"
                    required
                    value={pubTitle}
                    onChange={(e) => setPubTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Journal</label>
                    <input
                      type="text"
                      required
                      value={pubJournal}
                      onChange={(e) => setPubJournal(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Specialty</label>
                    <input
                      type="text"
                      required
                      value={pubSpecialty}
                      onChange={(e) => setPubSpecialty(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Verified DOI</label>
                  <input
                    type="text"
                    required
                    value={pubDoi}
                    onChange={(e) => setPubDoi(e.target.value)}
                    placeholder="10.1056/..."
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Abstract</label>
                  <textarea
                    rows={3}
                    required
                    value={pubAbstract}
                    onChange={(e) => setPubAbstract(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B192C] hover:bg-[#112642] rounded-md cursor-pointer"
                >
                  Publish to Research Hub
                </button>
              </form>
            </div>
          )}

          {tab === 'audit' && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 overflow-x-auto">
              <h2 className="text-base font-semibold text-[#0B192C] mb-4">Immutable Compliance Audit Log</h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 font-mono uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Timestamp</th>
                    <th className="py-2.5 pr-4">Actor</th>
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Resource</th>
                    <th className="py-2.5 pr-4">Compliance Tag</th>
                    <th className="py-2.5">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {overview.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4 text-[#0B192C]">{log.actorEmail}</td>
                      <td className="py-2.5 pr-4">{log.action}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{log.resource}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{log.complianceTag}</td>
                      <td className={`py-2.5 font-semibold ${log.outcome === 'SUCCESS' ? 'text-teal-700' : 'text-rose-700'}`}>
                        {log.outcome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
