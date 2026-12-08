import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { PredictionInput, PredictionResult } from '../types.ts';

const INITIAL_INPUT: PredictionInput = {
  modelId: 'cvd_10yr',
  age: 56,
  sex: 'male',
  systolicBp: 138,
  totalCholesterolMgDl: 218,
  hdlCholesterolMgDl: 46,
  bmi: 27.4,
  fastingGlucoseMgDl: 104,
  fev1PercentPredicted: 82,
  priorExacerbationsPerYear: 1,
  smoker: false,
  hypertensionTreatment: true,
  familyHistoryMetabolic: false,
};

export const DiseasePredictionPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const [input, setInput] = useState<PredictionInput>(INITIAL_INPUT);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runModel = async (payload: PredictionInput) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PredictionResult>('/api/predict', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Model execution failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runModel(INITIAL_INPUT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateField = <K extends keyof PredictionInput>(key: K, val: PredictionInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const handleModelSwitch = (modelId: PredictionInput['modelId']) => {
    const next = { ...input, modelId };
    setInput(next);
    runModel(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Health Intelligence &amp; Cohort Risk Modeling
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Disease Prediction Research Studio
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Explore calibrated multivariable epidemiological risk equations with 95% confidence bounds, covariate attribution scores, and cohort validation curves.
          </p>
        </div>

        {/* Segmented Model Switcher */}
        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
          {(
            [
              ['cvd_10yr', 'Cardiovascular 10-Yr'],
              ['t2d_metabolic', 'Type 2 Diabetes'],
              ['copd_exacerbation', 'COPD Exacerbation'],
            ] as Array<[PredictionInput['modelId'], string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => handleModelSwitch(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                input.modelId === id
                  ? 'bg-white text-[#0B192C] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B192C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Medical Safety Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          <span className="font-semibold">Demonstration Research Estimator — Non-Diagnostic:</span>{' '}
          Predictive models operate on public epidemiological baseline coefficients for academic research exploration. Experimental risk percentages and confidence intervals must never be presented as confirmed medical diagnoses or used to direct patient treatment.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Parameter Panel */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runModel(input);
          }}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-5"
        >
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-semibold text-[#0B192C]">Cohort Covariate Inputs</h2>
            <p className="text-xs text-slate-500 mt-0.5">Adjust research parameters and compute model output.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Age (years)</label>
              <input
                type="number"
                min={18}
                max={95}
                value={input.age}
                onChange={(e) => updateField('age', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Biological Sex</label>
              <select
                value={input.sex}
                onChange={(e) => updateField('sex', e.target.value as 'male' | 'female')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Systolic Blood Pressure</span>
              <span className="font-mono tabular-nums">{input.systolicBp} mmHg</span>
            </div>
            <input
              type="range"
              min={90}
              max={200}
              value={input.systolicBp}
              onChange={(e) => updateField('systolicBp', Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Total Chol (mg/dL)</label>
              <input
                type="number"
                min={100}
                max={380}
                value={input.totalCholesterolMgDl}
                onChange={(e) => updateField('totalCholesterolMgDl', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">HDL Chol (mg/dL)</label>
              <input
                type="number"
                min={20}
                max={110}
                value={input.hdlCholesterolMgDl}
                onChange={(e) => updateField('hdlCholesterolMgDl', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">BMI (kg/m²)</label>
              <input
                type="number"
                step="0.1"
                min={15}
                max={52}
                value={input.bmi}
                onChange={(e) => updateField('bmi', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Fasting Glucose (mg/dL)</label>
              <input
                type="number"
                min={65}
                max={300}
                value={input.fastingGlucoseMgDl}
                onChange={(e) => updateField('fastingGlucoseMgDl', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {input.modelId === 'copd_exacerbation' && (
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">FEV₁ (% Predicted)</label>
                <input
                  type="number"
                  min={20}
                  max={120}
                  value={input.fev1PercentPredicted}
                  onChange={(e) => updateField('fev1PercentPredicted', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Prior Exacerbations/yr</label>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={input.priorExacerbationsPerYear}
                  onChange={(e) => updateField('priorExacerbationsPerYear', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-slate-200 text-xs text-slate-700">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={input.smoker}
                onChange={(e) => updateField('smoker', e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Active Tobacco Exposure</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={input.hypertensionTreatment}
                onChange={(e) => updateField('hypertensionTreatment', e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Receiving Antihypertensive Therapy</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={input.familyHistoryMetabolic}
                onChange={(e) => updateField('familyHistoryMetabolic', e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>First-Degree Family Metabolic History</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
          >
            {loading ? 'Calculating...' : 'Run Predictive Model'}
          </button>
        </form>

        {/* Right Analytics Viewport */}
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-sm">
              {error}
            </div>
          )}

          {result && (
            <>
              {/* Model Output Summary Strip */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs font-mono text-teal-700">
                      Demonstration Statistical Output · Validation AUC {result.aucValidationScore.toFixed(3)}
                    </div>
                    <h2 className="mt-1 text-xl font-bold text-[#0B192C]">{result.modelName}</h2>
                    <p className="mt-1 text-xs text-slate-500">{result.cohortReference}</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <div className="text-xs font-mono uppercase text-slate-500">Projected Cohort Risk</div>
                    <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#0B192C]">
                      {result.riskPercent.toFixed(1)}%
                    </div>
                    <div className="mt-1 text-xs font-mono text-slate-500">
                      95% CI: [{result.confidenceInterval[0]}% – {result.confidenceInterval[1]}%]
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-mono uppercase text-slate-500">Research Risk Stratum</div>
                    <div className="mt-1 text-2xl font-bold text-[#0B192C]">{result.stratum}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      Population percentile: <span className="font-mono tabular-nums">{result.populationPercentile}th</span>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-mono uppercase text-slate-500">Discrimination Index</div>
                    <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0B192C]">
                      {result.aucValidationScore.toFixed(3)} AUC
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Reference validation cohort</div>
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Feature Contributions Chart */}
                <div className="bg-white border border-slate-200 rounded-lg p-6">
                  <h3 className="text-sm font-semibold text-[#0B192C]">
                    Log-Odds Covariate Attribution
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 mb-4">
                    Relative directional impact of input variables on projected risk
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={result.featureContributions}
                        layout="vertical"
                        margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis
                          type="category"
                          dataKey="feature"
                          width={150}
                          tick={{ fontSize: 11, fill: '#334155' }}
                        />
                        <Tooltip
                          formatter={(val: unknown) => [`${Number(val).toFixed(2)} log-odds`, 'Impact']}
                          contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#e2e8f0' }}
                        />
                        <Bar dataKey="impactScore" radius={[0, 4, 4, 0]}>
                          {result.featureContributions.map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={
                                entry.direction === 'increases_risk'
                                  ? '#0f766e'
                                  : entry.direction === 'reduces_risk'
                                  ? '#0284c7'
                                  : '#94a3b8'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Calibration Curve */}
                <div className="bg-white border border-slate-200 rounded-lg p-6">
                  <h3 className="text-sm font-semibold text-[#0B192C]">
                    Predicted vs. Observed Cohort Calibration
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 mb-4">
                    Validation decile alignment across public reference dataset (%)
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={result.calibrationCurve} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="decile" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit="%" />
                        <Tooltip
                          contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#e2e8f0' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line
                          type="monotone"
                          dataKey="predictedPct"
                          name="Model Predicted (%)"
                          stroke="#0f766e"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="observedCohortPct"
                          name="Reference Cohort (%)"
                          stroke="#0b192c"
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Limitations & Provenance */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h3 className="text-sm font-semibold text-[#0B192C]">Model Limitations &amp; Evidence Scope</h3>
                <ul className="mt-3 space-y-2 text-xs sm:text-sm text-slate-600 list-disc pl-5">
                  {result.limitations.map((lim, i) => (
                    <li key={i}>{lim}</li>
                  ))}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-500">
                  {result.disclaimer}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
