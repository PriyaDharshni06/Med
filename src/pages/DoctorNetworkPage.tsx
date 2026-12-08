import React, { useEffect, useState } from 'react';
import { MessageSquare, Search, UserPlus } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type { ForumThread, UserProfile } from '../types.ts';
import { assetUrl } from '../api.ts';

interface DoctorNetworkPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const DoctorNetworkPage: React.FC<DoctorNetworkPageProps> = ({ onNavigate }) => {
  const { user, apiFetch } = useAuth();
  const [tab, setTab] = useState<'directory' | 'forum'>('directory');
  const [doctors, setDoctors] = useState<UserProfile[]>([]);
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');

  // Collaboration modal state
  const [collabTarget, setCollabTarget] = useState<UserProfile | null>(null);
  const [projectTitle, setProjectTitle] = useState('');
  const [collabMessage, setCollabMessage] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Forum state
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [newThreadSpecialty, setNewThreadSpecialty] = useState('Cardiology');
  const [newThreadBody, setNewThreadBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    apiFetch<{ doctors: UserProfile[] }>('/api/network/doctors')
      .then((res) => setDoctors(res.doctors))
      .catch(() => {});
    apiFetch<{ threads: ForumThread[] }>('/api/network/threads')
      .then((res) => setThreads(res.threads))
      .catch(() => {});
  }, [apiFetch]);

  const filteredDoctors = doctors.filter((d) => {
    if (specialty !== 'All' && !d.specialty.toLowerCase().includes(specialty.toLowerCase())) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return `${d.fullName} ${d.specialty} ${d.institution} ${d.country}`.toLowerCase().includes(q);
    }
    return true;
  });

  const sendCollaboration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabTarget) return;
    try {
      await apiFetch('/api/network/collaborations', {
        method: 'POST',
        body: JSON.stringify({
          toUserId: collabTarget.id,
          projectTitle,
          message: collabMessage,
        }),
      });
      setStatusNote(`Collaboration proposal sent to ${collabTarget.fullName}.`);
      setCollabTarget(null);
      setProjectTitle('');
      setCollabMessage('');
      setTimeout(() => setStatusNote(null), 4000);
    } catch (err: unknown) {
      setStatusNote(err instanceof Error ? err.message : 'Unable to send collaboration request.');
    }
  };

  const createThread = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ thread: ForumThread }>('/api/network/threads', {
        method: 'POST',
        body: JSON.stringify({
          title: newThreadTitle,
          specialty: newThreadSpecialty,
          body: newThreadBody,
        }),
      });
      setThreads((prev) => [res.thread, ...prev]);
      setNewThreadTitle('');
      setNewThreadBody('');
      setStatusNote('Research discussion thread published.');
      setTimeout(() => setStatusNote(null), 3000);
    } catch (err: unknown) {
      setStatusNote(err instanceof Error ? err.message : 'Please sign in to post a discussion.');
    }
  };

  const postReply = async (threadId: string) => {
    const content = (replyDrafts[threadId] ?? '').trim();
    if (!content) return;
    try {
      const res = await apiFetch<{ thread: ForumThread }>(`/api/network/threads/${threadId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setThreads((prev) => prev.map((t) => (t.id === threadId ? res.thread : t)));
      setReplyDrafts((prev) => ({ ...prev, [threadId]: '' }));
    } catch (err: unknown) {
      setStatusNote(err instanceof Error ? err.message : 'Please sign in to reply.');
    }
  };

  const getInitials = (name: string) =>
    name
      .replace(/^Dr\.\s+|^Prof\.\s+/i, '')
      .split(' ')
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            International Specialist Directory &amp; Forums
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Doctor &amp; Researcher Network
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Connect with verified clinicians and principal investigators across institutions, propose multicenter studies, and debate methodology.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'directory' ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600'
            }`}
          >
            Specialist Directory ({doctors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('forum')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'forum' ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600'
            }`}
          >
            Research Forums ({threads.length})
          </button>
        </div>
      </div>

      {statusNote && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-md text-sm flex items-center justify-between">
          <span>{statusNote}</span>
          {!user && (
            <button type="button" onClick={() => onNavigate('auth')} className="font-semibold underline cursor-pointer">
              Sign In
            </button>
          )}
        </div>
      )}

      {tab === 'directory' ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by doctor name, institution, country, or specialty..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="All">All Specialties</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Infectious">Infectious Diseases &amp; Epidemiology</option>
              <option value="Pulmonology">Pulmonology</option>
              <option value="Endocrinology">Endocrinology</option>
              <option value="Radiology">Radiology &amp; Oncology</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredDoctors.map((doc) => (
              <div key={doc.id} className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start gap-4">
                    {doc.avatarUrl ? (
                      <img
                        src={assetUrl(doc.avatarUrl)}
                        alt={doc.fullName}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-md object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-md bg-[#0B192C] text-white flex items-center justify-center font-display font-bold text-lg shrink-0">
                        {getInitials(doc.fullName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        {doc.specialty} · {doc.country} ·{' '}
                        <span className={doc.verificationStatus === 'verified' ? 'text-teal-700 font-medium' : 'text-amber-700'}>
                          {doc.verificationStatus === 'verified' ? 'Credentials Verified' : 'Verification Pending'}
                        </span>
                      </div>
                      <h2 className="mt-1 text-base font-bold text-[#0B192C]">{doc.fullName}</h2>
                      <div className="text-xs text-slate-600">{doc.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{doc.institution}</div>
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-slate-600 leading-relaxed">{doc.bio}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
                  <div className="font-mono tabular-nums text-slate-500">
                    {doc.publicationsCount} pubs · h-index {doc.hIndex}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        onNavigate('auth');
                        return;
                      }
                      setCollabTarget(doc);
                    }}
                    disabled={user?.id === doc.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 rounded-md cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{user?.id === doc.id ? 'Your Profile' : 'Propose Collaboration'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Threads List */}
          <div className="lg:col-span-8 space-y-6">
            {threads.map((t) => (
              <div key={t.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {t.specialty} · {t.authorName} · {t.authorInstitution}
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-[#0B192C]">{t.title}</h2>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{t.body}</p>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="text-xs font-mono uppercase text-slate-500 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Peer Responses ({t.replies.length})</span>
                  </div>
                  {t.replies.map((r) => (
                    <div key={r.id} className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                      <div className="text-xs font-medium text-[#0B192C]">
                        {r.authorName} <span className="font-normal text-slate-500">· {r.authorSpecialty}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">{r.content}</p>
                    </div>
                  ))}

                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={replyDrafts[t.id] ?? ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder={user ? 'Contribute a peer-reviewed perspective...' : 'Sign in to reply to this thread'}
                      disabled={!user}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => (user ? postReply(t.id) : onNavigate('auth'))}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#112642] rounded-md cursor-pointer"
                    >
                      {user ? 'Reply' : 'Sign In'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Start New Thread */}
          <form onSubmit={createThread} className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#0B192C]">Start Research Discussion</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Topic Title</label>
              <input
                type="text"
                required
                value={newThreadTitle}
                onChange={(e) => setNewThreadTitle(e.target.value)}
                placeholder="e.g., Harmonizing biomarker assays across trials"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Specialty</label>
              <select
                value={newThreadSpecialty}
                onChange={(e) => setNewThreadSpecialty(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="Cardiology">Cardiology</option>
                <option value="Infectious Diseases & Epidemiology">Infectious Diseases &amp; Epidemiology</option>
                <option value="Pulmonology">Pulmonology</option>
                <option value="Endocrinology">Endocrinology</option>
                <option value="Radiology & Oncology">Radiology &amp; Oncology</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Discussion Summary</label>
              <textarea
                rows={4}
                required
                value={newThreadBody}
                onChange={(e) => setNewThreadBody(e.target.value)}
                placeholder="Describe study methodology, cohort question, or collaboration goals..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <button
              type={user ? 'submit' : 'button'}
              onClick={!user ? () => onNavigate('auth') : undefined}
              className="w-full py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
            >
              {user ? 'Publish Discussion Thread' : 'Sign In to Post Thread'}
            </button>
          </form>
        </div>
      )}

      {/* Collaboration Modal */}
      {collabTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={sendCollaboration} className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#0B192C]">Propose Research Collaboration</h3>
            <p className="text-xs text-slate-600">
              Recipient: <span className="font-semibold">{collabTarget.fullName}</span> ({collabTarget.institution})
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Project / Study Title</label>
              <input
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g., Multicenter Cardiometabolic Biomarker Study"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Proposal &amp; Data Protocol</label>
              <textarea
                rows={4}
                required
                value={collabMessage}
                onChange={(e) => setCollabMessage(e.target.value)}
                placeholder="Outline objectives, IRB/ethics scope, and target cohorts..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCollabTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
              >
                Send Proposal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
