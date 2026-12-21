import { TokenStorage } from './token-storage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ||
  'https://pms-portal-backend.vercel.app';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let refreshPromise: Promise<string | null> | null = null;
let onSessionExpiredCallback: (() => void) | null = null;

export function setOnSessionExpired(cb: () => void) {
  onSessionExpiredCallback = cb;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = await TokenStorage.getRefreshToken();
      if (!refreshToken) return null;

      const res = await fetch(`${API_BASE_URL}/api/mobile/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        await TokenStorage.clearTokens();
        onSessionExpiredCallback?.();
        return null;
      }

      const data = await res.json();
      if (data.accessToken && data.refreshToken) {
        await TokenStorage.saveTokens(data.accessToken, data.refreshToken);
        return data.accessToken as string;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    auth?: boolean;
    idempotencyKey?: string;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true, idempotencyKey } = options;

  const makeHeaders = async (overrideToken?: string): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    if (auth) {
      const token = overrideToken ?? (await TokenStorage.getAccessToken());
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
    return headers;
  };

  let res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: await makeHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth) {
    const newAccessToken = await tryRefreshAccessToken();
    if (newAccessToken) {
      res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: await makeHeaders(newAccessToken),
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    }
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = {};
  }

  if (!res.ok) {
    const errObj = (json.error ?? {}) as {
      message?: string;
      code?: string;
      details?: unknown;
    };
    throw new ApiError(
      errObj.message || `Request failed (${res.status})`,
      res.status,
      errObj.code || 'API_ERROR',
      errObj.details
    );
  }

  return json as T;
}
