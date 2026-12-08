// Backend URL. Leave empty when the Express server serves the UI itself.
// On GitHub Pages (static hosting) set VITE_API_URL to your deployed backend,
// e.g. https://medinexus-api.onrender.com
const raw = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
export const API_BASE = raw.replace(/\/+$/, '');

export const apiUrl = (path: string): string =>
  /^https?:\/\//i.test(path) ? path : `${API_BASE}${path}`;

// Resolves files in src/assets that are copied into dist/ (works under any base path)
export const assetUrl = (path: string): string =>
  /^(https?:|data:)/i.test(path)
    ? path
    : `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
