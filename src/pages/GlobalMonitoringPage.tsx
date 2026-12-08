import React, { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { CountryDiseaseStat } from '../types.ts';

type IndicatorKey =
  | 'respiratoryPositivityPct'
  | 'amrResistanceIndex'
  | 'vectorBornePer100k'
  | 'cardiovascularMortalityPer100k';

const INDICATORS: Array<{
  key: IndicatorKey;
  trendKey: 'respiratory' | 'amr' | 'vectorBorne' | 'cardiovascular';
  label: string;
  unit: string;
  sourceNote: string;
}> = [
  {
    key: 'respiratoryPositivityPct',
    trendKey: 'respiratory',
    label: 'Respiratory Positivity',
    unit: '%',
    sourceNote: 'WHO GISRS / CDC FluView Sentinel Baseline',
  },
  {
    key: 'amrResistanceIndex',
    trendKey: 'amr',
    label: 'AMR Resistance Index',
    unit: '%',
    sourceNote: 'WHO GLASS Bloodstream Isolate Baseline',
  },
  {
    key: 'vectorBornePer100k',
    trendKey: 'vectorBorne',
    label: 'Vector-Borne Incidence',
    unit: '/100k',
    sourceNote: 'WHO GHO / PAHO Arboviral & Malaria Registry',
  },
  {
    key: 'cardiovascularMortalityPer100k',
    trendKey: 'cardiovascular',
    label: 'Cardiovascular Mortality',
    unit: '/100k',
    sourceNote: 'WHO GHO Age-Standardized Mortality Rate',
  },
];

interface GeoFeature {
  type: string;
  id?: string | number;
  properties?: { name?: string };
  geometry: unknown;
}

export const GlobalMonitoringPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const [countries, setCountries] = useState<CountryDiseaseStat[]>([]);
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [indicator, setIndicator] = useState<IndicatorKey>('respiratoryPositivityPct');
  const [selectedIso, setSelectedIso] = useState<string>('840');
  const [hoveredCountry, setHoveredCountry] = useState<{ name: string; value?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ countries: CountryDiseaseStat[] }>('/api/global-monitoring')
      .then((res) => {
        setCountries(res.countries);
        if (res.countries.length > 0 && !res.countries.some((c) => c.isoNumeric === selectedIso)) {
          setSelectedIso(res.countries[0].isoNumeric);
        }
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load surveillance data.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiFetch]);

  const activeIndicator = INDICATORS.find((i) => i.key === indicator) ?? INDICATORS[0];

  const statsByNumeric = useMemo(() => {
    const map = new Map<string, CountryDiseaseStat>();
    for (const c of countries) {
      map.set(c.isoNumeric.padStart(3, '0'), c);
    }
    return map;
  }, [countries]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return countries.filter((c) => {
      if (regionFilter !== 'ALL' && c.whoRegion !== regionFilter) return false;
      if (q && !c.countryName.toLowerCase().includes(q) && !c.isoAlpha3.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [countries, regionFilter, searchQuery]);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.isoNumeric === selectedIso) ?? filteredCountries[0] ?? null,
    [countries, filteredCountries, selectedIso]
  );

  // Build world map SVG paths via d3-geo
  const mapGeometries = useMemo(() => {
    const atlas = worldAtlas as unknown as {
      type: 'Topology';
      objects: { countries: unknown };
    };
    const geo = feature(atlas as never, atlas.objects.countries as never) as unknown as {
      features: GeoFeature[];
    };
    const projection = geoNaturalEarth1().scale(168).translate([470, 245]);
    const pathGen = geoPath(projection);
    return geo.features
      .filter((f) => String(f.id) !== '010') // Exclude Antarctica for clean viewport framing
      .map((f) => {
        const numericId = String(f.id ?? '').padStart(3, '0');
        return {
          id: numericId,
          name: f.properties?.name ?? 'Territory',
          d: pathGen(f as never) ?? '',
        };
      });
  }, []);

  const getCountryFill = (numericId: string): string => {
    const stat = statsByNumeric.get(numericId);
    if (!stat) return '#e2e8f0';
    if (selectedCountry?.isoNumeric === numericId) return '#0b192c';

    const val = stat[indicator];
    if (indicator === 'respiratoryPositivityPct') {
      if (val >= 13) return '#0f766e';
      if (val >= 11) return '#14b8a6';
      return '#5eead4';
    }
    if (indicator === 'amrResistanceIndex') {
      if (val >= 40) return '#0f766e';
      if (val >= 25) return '#14b8a6';
      return '#5eead4';
    }
    if (indicator === 'vectorBornePer100k') {
      if (val >= 150) return '#0f766e';
      if (val >= 15) return '#14b8a6';
      return '#5eead4';
    }
    // cardiovascularMortalityPer100k
    if (val >= 220) return '#0f766e';
    if (val >= 140) return '#14b8a6';
    return '#5eead4';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Epidemiological Intelligence · WHO &amp; CDC Baselines
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Global Disease Monitoring
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Interactive world surveillance map comparing country-level respiratory positivity, antimicrobial resistance, vector-borne incidence, and cardiovascular mortality baselines.
          </p>
        </div>

        {/* Indicator Switcher */}
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {INDICATORS.map((ind) => (
            <button
              key={ind.key}
              type="button"
              onClick={() => setIndicator(ind.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                indicator === ind.key
                  ? 'bg-white text-[#0B192C] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B192C]'
              }`}
            >
              {ind.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Map + Country Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0B192C]">
                {activeIndicator.label} ({activeIndicator.unit})
              </h2>
              <p className="text-xs text-slate-500">{activeIndicator.sourceNote}</p>
            </div>
            <div className="text-xs font-mono text-slate-600 h-5">
              {hoveredCountry
                ? `${hoveredCountry.name}${hoveredCountry.value ? ` — ${hoveredCountry.value}` : ' (No baseline indexed)'}`
                : 'Click any shaded country to inspect historical trends'}
            </div>
          </div>

          <div className="w-full overflow-hidden rounded-md bg-slate-50 border border-slate-200">
            <svg viewBox="0 0 940 460" className="w-full h-auto block" role="img" aria-label="Interactive world disease surveillance map">
              <g>
                {mapGeometries.map((geo, idx) => {
                  const stat = statsByNumeric.get(geo.id);
                  const isInteractive = Boolean(stat);
                  return (
                    <path
                      key={`${geo.id}-${idx}`}
                      d={geo.d}
                      fill={getCountryFill(geo.id)}
                      stroke="#ffffff"
                      strokeWidth={0.6}
                      className={isInteractive ? 'cursor-pointer transition-opacity hover:opacity-85' : ''}
                      onMouseEnter={() => {
                        setHoveredCountry({
                          name: stat ? stat.countryName : geo.name,
                          value: stat ? `${stat[indicator]} ${activeIndicator.unit}` : undefined,
                        });
                      }}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onClick={() => {
                        if (stat) setSelectedIso(stat.isoNumeric);
                      }}
                    />
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#5eead4] inline-block border border-slate-300" />
                <span>Lower Baseline</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#14b8a6] inline-block border border-slate-300" />
                <span>Moderate Burden</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#0f766e] inline-block border border-slate-300" />
                <span>Elevated Burden</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#0b192c] inline-block" />
                <span>Selected</span>
              </span>
            </div>
            <span className="text-slate-500">Gray territories are outside the current 24-nation sample</span>
          </div>
        </div>

        {/* Right Country Inspector */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          {loading && <div className="text-sm text-slate-500">Loading country telemetry...</div>}

          {!loading && selectedCountry && (
            <>
              <div className="border-b border-slate-200 pb-4">
                <div className="text-xs font-mono text-teal-700">
                  {selectedCountry.isoAlpha3} · WHO {selectedCountry.whoRegion} · {selectedCountry.dataProvenance}
                </div>
                <h2 className="mt-1 text-xl font-bold text-[#0B192C]">{selectedCountry.countryName}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Source: {selectedCountry.sourceAgency} · Updated {selectedCountry.lastUpdated}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <div className="text-xs text-slate-500">Respiratory Positivity</div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0B192C]">
                    {selectedCountry.respiratoryPositivityPct}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <div className="text-xs text-slate-500">AMR Resistance</div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0B192C]">
                    {selectedCountry.amrResistanceIndex}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <div className="text-xs text-slate-500">Vector-Borne</div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0B192C]">
                    {selectedCountry.vectorBornePer100k}/100k
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <div className="text-xs text-slate-500">CVD Mortality</div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#0B192C]">
                    {selectedCountry.cardiovascularMortalityPer100k}/100k
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2">
                  2020–2025 Historical Trend ({activeIndicator.label})
                </h3>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={selectedCountry.historicalTrend} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip
                        contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#e2e8f0' }}
                      />
                      <Area
                        type="monotone"
                        dataKey={activeIndicator.trendKey}
                        name={activeIndicator.label}
                        stroke="#0f766e"
                        fill="#ccfbf1"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed pt-3 border-t border-slate-200">
                {selectedCountry.notes}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Country Statistics Table */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#0B192C]">Country Surveillance Index</h2>
            <p className="text-xs text-slate-500">Filter by WHO region or search territory name</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="ALL">All WHO Regions</option>
              <option value="EURO">EURO (Europe)</option>
              <option value="AMRO">AMRO (Americas)</option>
              <option value="WPRO">WPRO (Western Pacific)</option>
              <option value="SEARO">SEARO (South-East Asia)</option>
              <option value="EMRO">EMRO (Eastern Mediterranean)</option>
              <option value="AFRO">AFRO (Africa)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-mono uppercase text-slate-500">
                <th className="py-2.5 pr-4">Territory</th>
                <th className="py-2.5 pr-4">WHO Region</th>
                <th className="py-2.5 pr-4 text-right">Respiratory %</th>
                <th className="py-2.5 pr-4 text-right">AMR Index %</th>
                <th className="py-2.5 pr-4 text-right">Vector /100k</th>
                <th className="py-2.5 pr-4 text-right">CVD /100k</th>
                <th className="py-2.5">Data Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCountries.map((c) => (
                <tr
                  key={c.isoNumeric}
                  onClick={() => setSelectedIso(c.isoNumeric)}
                  className={`cursor-pointer transition-colors ${
                    selectedCountry?.isoNumeric === c.isoNumeric ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-3 pr-4 font-medium text-[#0B192C]">{c.countryName}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600">{c.whoRegion}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">{c.respiratoryPositivityPct.toFixed(1)}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">{c.amrResistanceIndex.toFixed(1)}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">{c.vectorBornePer100k.toFixed(1)}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">{c.cardiovascularMortalityPer100k.toFixed(1)}</td>
                  <td className="py-3 text-xs text-slate-600">{c.dataProvenance}</td>
                </tr>
              ))}
              {filteredCountries.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    No matching countries in current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
