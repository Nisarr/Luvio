import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_BACKEND_URL ||
  '';

export const API_BASE = `${BACKEND_URL}/api`;

export function wsUrl(path: string, token: string): string {
  const base = BACKEND_URL.replace(/^http/i, 'ws');
  const sep = path.includes('?') ? '&' : '?';
  return `${base}/api${path}${sep}token=${encodeURIComponent(token)}`;
}

type Options = {
  method?: string;
  body?: any;
  token?: string | null;
  headers?: Record<string, string>;
};

export async function apiFetch<T = any>(path: string, opts: Options = {}): Promise<T> {
  const { method = 'GET', body, token, headers = {} } = opts;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { detail: text };
  }
  if (!res.ok) {
    const detail = data?.detail || `Request failed (${res.status})`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data as T;
}

export const platformInfo = Platform.OS;
