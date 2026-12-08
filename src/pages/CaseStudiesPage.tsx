import React, { useEffect, useState } from 'react';
import { Lock, Plus, ShieldCheck, Upload } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';
import type { ClinicalCase } from '../types.ts';
import { assetUrl } from '../api.ts';

interface CaseStudiesPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const CaseStudiesPage: React.FC<CaseStudiesPageProps> = ({ onNavigate }) => {
  const { user, apiFetch } = useAuth();
  const [cases, setCases] = useState<ClinicalCase[]>([]);
  const [specialty, setSpecialty] = useState('All');
  const [showUpload, setShowUpload] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, { content: string; ref: string }>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Upload form state
  const [title, setTitle] = useState('');
  const [caseSpecialty, setCaseSpecialty] = useState('Cardiology & Nephrology');
  const [ageBracket, setAgeBracket] = useState('45–54 years');
  const [sex, setSex] = useState<'Female' | 'Male' | 'Unspecified'>('Female');
  const [region, setRegion] = useState('Europe');
  const [presentingSummary, setPresentingSummary] = useState('');
  const [diagnosticWorkup, setDiagnosticWorkup] = useState('');
  const [clinicalQuestion, setClinicalQuestion] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageCaption, setImageCaption] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [deidentifiedConfirmed, setDeidentifiedConfirmed] = useState(false);

  useEffect(() => {
    apiFetch<{ cases: ClinicalCase[] }>('/api/cases')
      .then((res) => setCases(res.cases))
      .catch(() => {});
  }, [apiFetch]);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Medical image upload must be PNG, JPEG, or WebP.');
      return;
    }
    if (file.size > 1_500_000) {
      setErrorMsg('Please select an anonymized image under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ caseStudy: ClinicalCase }>('/api/cases', {
        method: 'POST',
        body: JSON.stringify({
          title,
          specialty: caseSpecialty,
          ageBracket,
          sex,
          region,
          presentingSummary,
          diagnosticWorkup,
          clinicalQuestion,
          imageDataUrl,
          imageCaption,
          consentConfirmed,
          deidentifiedConfirmed,
        }),
      });
      setCases((prev) => [res.caseStudy, ...prev]);
      setShowUpload(false);
      setTitle('');
      setPresentingSummary('');
      setDiagnosticWorkup('');
      setClinicalQuestion('');
      setImageDataUrl(undefined);
      setImageCaption('');
      setConsentConfirmed(false);
      setDeidentifiedConfirmed(false);
      setStatusMsg('De-identified clinical case study published and logged to compliance audit trail.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload clinical case.');
    }
  };

  const handleAddOpinion = async (caseId: string) => {
    const draft = commentDrafts[caseId];
    if (!draft?.content?.trim()) return;
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ caseStudy: ClinicalCase }>(`/api/cases/${caseId}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          content: draft.content,
          evidenceReference: draft.ref,
        }),
      });
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.caseStudy : c)));
      setCommentDrafts((prev) => ({ ...prev, [caseId]: { content: '', ref: '' } }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit specialist opinion.');
    }
  };

  const filteredCases = cases.filter((c) =>
    specialty === 'All' ? true : c.specialty.toLowerCase().includes(specialty.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            HIPAA &amp; GDPR De-Identified Peer Consultations
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Clinical Case Study Hub
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Examine anonymized diagnostic imaging cases, contribute evidence-cited specialist opinions, and submit de-identified teaching studies with mandatory privacy verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              onNavigate('auth');
              return;
            }
            setShowUpload((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showUpload ? 'Close Case Form' : 'Upload Anonymized Case'}</span>
        </button>
      </div>

      {/* Privacy Safeguard Bar */}
      <div className="bg-slate-100 border border-slate-200 rounded-lg p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
        <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#0B192C]">Strict Privacy &amp; Patient Consent Protocol:</span>{' '}
          Do not upload names, dates of birth, medical record numbers, DICOM headers containing patient metadata, or geographic identifiers smaller than region. Automated PHI screening inspects every submission.
        </div>
      </div>

      {statusMsg && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 px-4 py-3 rounded-md text-sm">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-sm">
          {errorMsg}
        </div>
      )}

      {/* Upload Form */}
      {showUpload && (
        <form onSubmit={handleCreateCase} className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <h2 className="text-lg font-bold text-[#0B192C]">Submit De-Identified Clinical Case Study</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Case Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Descriptive anonymized clinical presentation"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Primary Specialty</label>
              <select
                value={caseSpecialty}
                onChange={(e) => setCaseSpecialty(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="Cardiology & Nephrology">Cardiology &amp; Nephrology</option>
                <option value="Pulmonology & Radiology">Pulmonology &amp; Radiology</option>
                <option value="Infectious Diseases">Infectious Diseases</option>
                <option value="Endocrinology">Endocrinology</option>
                <option value="Neurology">Neurology</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Age Bracket</label>
                <select
                  value={ageBracket}
                  onChange={(e) => setAgeBracket(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="18–29 years">18–29</option>
                  <option value="30–39 years">30–39</option>
                  <option value="45–54 years">45–54</option>
                  <option value="55–69 years">55–69</option>
                  <option value="70+ years">70+</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sex</label>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value as 'Female' | 'Male' | 'Unspecified')}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Unspecified">Unspecified</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Broad Region</label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Presenting Summary (De-Identified)</label>
            <textarea
              rows={3}
              required
              value={presentingSummary}
              onChange={(e) => setPresentingSummary(e.target.value)}
              placeholder="History of present illness using non-identifying clinical descriptors..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Diagnostic Workup &amp; Imaging Findings</label>
            <textarea
              rows={3}
              required
              value={diagnosticWorkup}
              onChange={(e) => setDiagnosticWorkup(e.target.value)}
              placeholder="Laboratory markers, spirometry, or radiology findings..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Peer Consultation Question</label>
            <input
              type="text"
              required
              value={clinicalQuestion}
              onChange={(e) => setClinicalQuestion(e.target.value)}
              placeholder="Specific diagnostic or evidence-synthesis question for fellow specialists"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Anonymized Medical Image (PNG/JPEG/WebP, max 1.5 MB)
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{imageDataUrl ? 'Image Attached (Replace)' : 'Select Anonymized Image'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFile} className="hidden" />
              </label>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Image Modality Caption</label>
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="e.g., Axial non-contrast thoracic CT slice"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-200 text-xs text-slate-700">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-700"
              />
              <span>
                I attest that documented patient informed consent or institutional IRB exemption has been obtained for academic publication.
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={deidentifiedConfirmed}
                onChange={(e) => setDeidentifiedConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-teal-700"
              />
              <span>
                I confirm all 18 HIPAA Safe Harbor / GDPR direct and indirect identifiers (including image metadata overlays) have been stripped.
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
            >
              Submit De-Identified Case
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Pulmonology', 'Cardiology', 'Infectious', 'Endocrinology'].map((sp) => (
          <button
            key={sp}
            type="button"
            onClick={() => setSpecialty(sp)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              specialty === sp
                ? 'bg-[#0B192C] border-[#0B192C] text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {sp === 'All' ? 'All Specialties' : sp}
          </button>
        ))}
      </div>

      {/* Case Feed */}
      <div className="space-y-8">
        {filteredCases.map((c) => (
          <article key={c.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className={c.imageUrl ? 'lg:col-span-7 space-y-4' : 'lg:col-span-12 space-y-4'}>
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span>{c.specialty}</span>
                  <span>·</span>
                  <span>{c.ageBracket} ({c.sex})</span>
                  <span>·</span>
                  <span>{c.region}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                    <Lock className="w-3 h-3" />
                    De-Identified &amp; Consent Verified
                  </span>
                  {c.isDemonstrationData && (
                    <>
                      <span>·</span>
                      <span>Demonstration Teaching Case</span>
                    </>
                  )}
                </div>

                <h2 className="text-xl font-bold text-[#0B192C]">{c.title}</h2>
                <div className="text-xs text-slate-600">
                  Submitted by <span className="font-medium">{c.authorName}</span> · {c.authorInstitution}
                </div>

                <div className="space-y-3 pt-2 text-sm text-slate-700 leading-relaxed">
                  <div>
                    <span className="font-semibold text-[#0B192C]">Presenting Summary: </span>
                    {c.presentingSummary}
                  </div>
                  <div>
                    <span className="font-semibold text-[#0B192C]">Diagnostic Workup: </span>
                    {c.diagnosticWorkup}
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                    <span className="font-semibold text-[#0B192C]">Consultation Question: </span>
                    {c.clinicalQuestion}
                  </div>
                </div>
              </div>

              {c.imageUrl && (
                <div className="lg:col-span-5">
                  <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-950">
                    <img
                      src={assetUrl(c.imageUrl)}
                      alt={c.imageCaption || c.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-64 object-cover"
                    />
                    {c.imageCaption && (
                      <div className="px-3 py-2 text-xs text-slate-300 bg-[#0B192C]">
                        {c.imageCaption}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Specialist Opinions */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500">
                Evidence-Based Specialist Opinions ({c.comments.length})
              </h3>

              <div className="space-y-3">
                {c.comments.map((cmt) => (
                  <div key={cmt.id} className="p-4 bg-slate-50 border border-slate-200 rounded-md">
                    <div className="text-xs font-semibold text-[#0B192C]">
                      {cmt.authorName}{' '}
                      <span className="font-normal text-slate-500">
                        · {cmt.authorSpecialty} · {cmt.authorInstitution}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{cmt.content}</p>
                    {cmt.evidenceReference && (
                      <div className="mt-2 text-xs font-mono text-teal-800">
                        Evidence Citation: {cmt.evidenceReference}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
                <input
                  type="text"
                  value={commentDrafts[c.id]?.content ?? ''}
                  onChange={(e) =>
                    setCommentDrafts((prev) => ({
                      ...prev,
                      [c.id]: { content: e.target.value, ref: prev[c.id]?.ref ?? '' },
                    }))
                  }
                  disabled={!user}
                  placeholder={user ? 'Provide differential diagnosis or workup opinion...' : 'Sign in as a specialist to comment'}
                  className="md:col-span-6 px-3 py-2 text-xs border border-slate-300 rounded-md disabled:bg-slate-100"
                />
                <input
                  type="text"
                  value={commentDrafts[c.id]?.ref ?? ''}
                  onChange={(e) =>
                    setCommentDrafts((prev) => ({
                      ...prev,
                      [c.id]: { content: prev[c.id]?.content ?? '', ref: e.target.value },
                    }))
                  }
                  disabled={!user}
                  placeholder="Optional guideline / DOI reference"
                  className="md:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-md disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => (user ? handleAddOpinion(c.id) : onNavigate('auth'))}
                  className="md:col-span-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#112642] rounded-md cursor-pointer"
                >
                  {user ? 'Post Opinion' : 'Sign In'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
