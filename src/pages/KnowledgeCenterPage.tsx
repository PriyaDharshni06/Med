import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { KnowledgeArticle } from '../types.ts';
import { assetUrl } from '../api.ts';

export const KnowledgeCenterPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<KnowledgeArticle | null>(null);

  useEffect(() => {
    apiFetch<{ articles: KnowledgeArticle[] }>('/api/knowledge')
      .then((res) => setArticles(res.articles))
      .catch(() => {});
  }, [apiFetch]);

  const categories = ['All', 'Clinical Guidelines', 'Medical Technology', 'Latest Discoveries', 'Educational Monograph'];
  const filtered = articles.filter((a) => (category === 'All' ? true : a.category === category));
  const featured = filtered[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-teal-700">
            Clinical Guidelines &amp; Translational Science
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0B192C]">
            Medical Knowledge Center
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Curated international clinical guidelines, diagnostic technology breakthroughs, and continuing education monographs.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                category === cat ? 'bg-white text-[#0B192C] shadow-sm' : 'text-slate-600 hover:text-[#0B192C]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {featured && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 h-64 lg:h-auto bg-slate-100">
            <img
              src={(featured.imageUrl ? assetUrl(featured.imageUrl) : assetUrl("/src/assets/images/knowledge_biotech_lab_1796651637355.jpg"))}
              alt={featured.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 flex flex-col justify-center">
            <div className="text-xs text-slate-500">
              {featured.category} · {featured.specialty} · {featured.publishedDate} · {featured.readTimeMinutes} min read
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#0B192C]">{featured.title}</h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{featured.summary}</p>
            <div className="mt-5 flex items-center gap-4">
              <button
                type="button"
                onClick={() => setSelected(featured)}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
              >
                Read Full Briefing
              </button>
              <a
                href={featured.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#0B192C] hover:text-teal-700"
              >
                <span>{featured.sourceOrganization}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((art) => (
          <article key={art.id} className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-500">
                {art.category} · {art.specialty} · {art.publishedDate} · {art.readTimeMinutes} min read
              </div>
              <h3 className="mt-2 text-lg font-semibold text-[#0B192C]">{art.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{art.summary}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">{art.sourceOrganization}</span>
              <button
                type="button"
                onClick={() => setSelected(art)}
                className="font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                Open Monograph
              </button>
            </div>
          </article>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="text-xs text-slate-500">
              {selected.category} · {selected.specialty} · {selected.sourceOrganization}
            </div>
            <h2 className="text-xl font-bold text-[#0B192C]">{selected.title}</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{selected.fullText}</p>
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
              <a
                href={selected.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
              >
                <span>Source Organization</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setSelected(null)}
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
