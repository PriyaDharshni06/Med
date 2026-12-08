import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth, type PageRoute } from '../context/AuthContext.tsx';

interface AuthPageProps {
  onNavigate: (page: PageRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onNavigate }) => {
  const { login, register, loadingAuth } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState('Cardiology');
  const [institution, setInstitution] = useState('');
  const [country, setCountry] = useState('');
  const [orcid, setOrcid] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [role, setRole] = useState<'researcher' | 'physician'>('physician');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await login(email, password);
      onNavigate(user.role === 'admin' ? 'admin' : 'dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setError(null);
    try {
      const user = await login(demoEmail, demoPassword);
      onNavigate(user.role === 'admin' ? 'admin' : 'dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await register({
        email,
        password,
        fullName,
        title,
        specialty,
        institution,
        country,
        orcid,
        licenseNumber,
        role,
      });
      onNavigate(user.role === 'admin' ? 'admin' : 'dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete registration.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Institutional Context & Demo Accounts */}
      <div className="lg:col-span-5 space-y-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Secure Specialist Access
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            {mode === 'login' ? 'Sign In to MEDINEXUS' : 'Register Researcher Profile'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Access your personalized research dashboard, bookmark clinical manuscripts, submit de-identified case studies, and collaborate internationally.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-slate-500">
            <ShieldCheck className="w-4 h-4 text-teal-700" />
            <span>Demonstration Accounts</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Use these seeded demonstration credentials to evaluate the Professional Dashboard and Admin Governance Console immediately.
          </p>

          <div className="space-y-3 pt-1">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="text-xs font-semibold text-[#0B192C]">
                Verified Researcher: Dr. Elizabeth Reed, MD, PhD
              </div>
              <div className="text-xs font-mono text-slate-600">
                dr.reed@medinexus.org · MedinexusDemo2026!
              </div>
              <button
                type="button"
                disabled={loadingAuth}
                onClick={() => handleDemoLogin('dr.reed@medinexus.org', 'MedinexusDemo2026!')}
                className="w-full py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded cursor-pointer"
              >
                Sign In as Researcher
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="text-xs font-semibold text-[#0B192C]">
                Platform Governance Admin: Dr. Clara Lindholm
              </div>
              <div className="text-xs font-mono text-slate-600">
                admin@medinexus.org · AdminDemo2026!
              </div>
              <button
                type="button"
                disabled={loadingAuth}
                onClick={() => handleDemoLogin('admin@medinexus.org', 'AdminDemo2026!')}
                className="w-full py-1.5 text-xs font-semibold text-[#0B192C] bg-slate-200 hover:bg-slate-300 rounded cursor-pointer"
              >
                Sign In as Administrator
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600'
            }`}
          >
            Register Specialist
          </button>
        </div>

        {error && (
          <div className="mb-5 bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-xs sm:text-sm">
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Institutional Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@hospital-or-university.org"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <button
              type="submit"
              disabled={loadingAuth}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B192C] hover:bg-[#112642] disabled:opacity-60 rounded-md cursor-pointer"
            >
              {loadingAuth ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name &amp; Degrees</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Sofia Alvarez, MD"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Professional Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'researcher' | 'physician')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="physician">Attending Physician / Clinician</option>
                  <option value="researcher">Medical Researcher / Epidemiologist</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Institutional Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="s.alvarez@hospital.org"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Primary Specialty</label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="Cardiology">Cardiology</option>
                  <option value="Infectious Diseases & Epidemiology">Infectious Diseases &amp; Epidemiology</option>
                  <option value="Pulmonology">Pulmonology</option>
                  <option value="Endocrinology">Endocrinology</option>
                  <option value="Radiology & Oncology">Radiology &amp; Oncology</option>
                  <option value="Nephrology">Nephrology</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title / Position</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Senior Research Fellow"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Hospital / University</label>
                <input
                  type="text"
                  required
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="University Medical Center"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Spain"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ORCID iD (Optional)</label>
                <input
                  type="text"
                  value={orcid}
                  onChange={(e) => setOrcid(e.target.value)}
                  placeholder="0000-0000-0000-0000"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Medical License ID (For Verification)</label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g., ES-COM-44291"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingAuth}
              className="w-full py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-md cursor-pointer"
            >
              {loadingAuth ? 'Creating Account...' : 'Create Specialist Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
