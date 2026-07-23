import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { apiFetch } from '../api/client';
import { clearToken, getToken, saveToken } from '../api/storage';

export type User = {
  user_id: string;
  email: string;
  name: string;
  phone?: string;
  bio?: string;
  skills?: string[];
  city?: string;
  area?: string;
  avatar_url?: string;
  lat?: number | null;
  lng?: number | null;
  rating_avg?: number;
  rating_count?: number;
  provider?: string;
  account_type?: 'customer' | 'worker' | 'seller' | 'both';
  phone_verified?: boolean;
  email_verified?: boolean;
};

type SignupPayload = {
  email: string;
  password: string;
  name: string;
  phone?: string;
  account_type?: User['account_type'];
};

type AuthState = {
  user: User | null;
  token: string | null;
  loading: boolean;
  signup: (data: SignupPayload) => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  loginGoogle: () => Promise<void>;
  loginApple: (payload: { identity_token: string; full_name?: string; email?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  setUser: (u: User | null) => void;
};

const AuthCtx = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const bootstrap = useCallback(async () => {
    try {
      const t = await getToken();
      if (!t) { setLoading(false); return; }
      const data = await apiFetch<{ user: User }>('/auth/me', { token: t });
      setToken(t);
      setUser(data.user);
    } catch {
      await clearToken();
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { bootstrap(); }, [bootstrap]);

  const signup = async (data: SignupPayload) => {
    const res = await apiFetch<{ token: string; user: User }>('/auth/signup', {
      method: 'POST', body: data,
    });
    await saveToken(res.token);
    setToken(res.token); setUser(res.user);
  };

  const login = async (identifier: string, password: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/auth/login', {
      method: 'POST', body: { identifier, password },
    });
    await saveToken(data.token);
    setToken(data.token); setUser(data.user);
  };

  const loginGoogle = async () => {
    const redirectUrl =
      Platform.OS === 'web'
        ? window.location.origin + '/'
        : Linking.createURL('');
    const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;

    let sessionId: string | null = null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.location.href = authUrl;
      return;
    } else {
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (result.type !== 'success' || !result.url) return;
      const url = result.url;
      const hash = url.split('#')[1] || '';
      const qs = url.split('?')[1] || '';
      const params = new URLSearchParams(hash || qs);
      sessionId = params.get('session_id');
    }
    if (!sessionId) return;

    const data = await apiFetch<{ token: string; user: User }>('/auth/google-session', {
      method: 'POST', body: { session_token: sessionId },
    });
    await saveToken(data.token);
    setToken(data.token); setUser(data.user);
  };

  const loginApple = async (payload: { identity_token: string; full_name?: string; email?: string }) => {
    const data = await apiFetch<{ token: string; user: User }>('/auth/apple', {
      method: 'POST', body: payload,
    });
    await saveToken(data.token);
    setToken(data.token); setUser(data.user);
  };

  const logout = async () => {
    try { if (token) await apiFetch('/auth/logout', { method: 'POST', token }); } catch {}
    await clearToken();
    setToken(null); setUser(null);
  };

  const refreshMe = async () => {
    if (!token) return;
    try {
      const u = await apiFetch<User>('/users/me', { token });
      setUser(u);
    } catch {}
  };

  return (
    <AuthCtx.Provider value={{ user, token, loading, signup, login, loginGoogle, loginApple, logout, refreshMe, setUser }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
