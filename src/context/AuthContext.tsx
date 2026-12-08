import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Bookmark, UserProfile } from '../types.ts';
import { apiUrl } from '../api.ts';

export type PageRoute =
  | 'home'
  | 'about'
  | 'ai-research'
  | 'prediction'
  | 'monitoring'
  | 'research-hub'
  | 'network'
  | 'cases'
  | 'knowledge'
  | 'conferences'
  | 'auth'
  | 'dashboard'
  | 'admin';

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  title: string;
  specialty: string;
  institution: string;
  country: string;
  orcid?: string;
  licenseNumber?: string;
  role: 'researcher' | 'physician';
}

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  bookmarks: Bookmark[];
  loadingAuth: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  logout: () => void;
  toggleBookmark: (publicationId: string, collection?: string, notes?: string) => Promise<boolean>;
  apiFetch: <T>(url: string, options?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Store Bearer token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(apiUrl(url), { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  useEffect(() => {
    if (!token) {
      setBookmarks([]);
      return;
    }
    apiFetch<{ bookmarks: Bookmark[] }>('/api/research/bookmarks')
      .then((res) => setBookmarks(res.bookmarks))
      .catch(() => setBookmarks([]));
  }, [token, apiFetch]);

  const login = useCallback(async (email: string, password: string): Promise<UserProfile> => {
    setLoadingAuth(true);
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }
      setToken(data.token);
      setUser(data.user);
      return data.user as UserProfile;
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<UserProfile> => {
    setLoadingAuth(true);
    try {
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      setToken(data.token);
      setUser(data.user);
      return data.user as UserProfile;
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setBookmarks([]);
  }, []);

  const toggleBookmark = useCallback(
    async (publicationId: string, collection = 'General Research', notes = ''): Promise<boolean> => {
      if (!token) {
        throw new Error('Please sign in to bookmark publications.');
      }
      const res = await apiFetch<{ saved: boolean; bookmarks: Bookmark[] }>('/api/research/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ publicationId, collection, notes }),
      });
      setBookmarks(res.bookmarks);
      return res.saved;
    },
    [token, apiFetch]
  );

  return (
    <AuthContext.Provider
      value={{ user, token, bookmarks, loadingAuth, login, register, logout, toggleBookmark, apiFetch }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
