
import type { SessionResponse } from '../types';

export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL ?? '/api'
).replace(/\/$/, '');

export interface FieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  readonly fieldErrors: FieldError[];

  constructor(
    message: string,
    public status: number,
    public details?: unknown,
    public code = `HTTP_${status}`,
    fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.fieldErrors = fieldErrors;
  }
}

// Le jeton reste uniquement en mémoire.
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

type SessionListener = (session: SessionResponse | null) => void;
let listener: SessionListener | null = null;

export const onSessionChange = (fn: SessionListener | null) => {
  listener = fn;
};

type FetchOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
};

function buildUrl(path: string, params?: FetchOptions['params']) {
  const base = API_BASE_URL.startsWith('http')
    ? API_BASE_URL
    : `${window.location.origin}${API_BASE_URL}`;

  const url = new URL(`${base}${path}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url;
}

async function request(
  path: string,
  options: FetchOptions = {},
): Promise<Response> {
  const { body, params, headers, auth, ...init } = options;
  const requestHeaders = new Headers(headers);

  requestHeaders.set('Accept', 'application/json');

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (auth !== false && accessToken) {
    requestHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  try {
    return await fetch(buildUrl(path, params), {
      ...init,
      headers: requestHeaders,
      credentials: 'include',
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
      0,
      undefined,
      'NETWORK',
    );
  }
}

async function toError(response: Response): Promise<ApiError> {
  let payload: {
    code?: string;
    message?: string;
    details?: unknown;
  } = {};

  try {
    payload = await response.json();
  } catch {
    // Corps vide ou non JSON.
  }

  const fallback =
    response.status === 429
      ? 'Trop de tentatives. Patientez quelques minutes avant de réessayer.'
      : response.status >= 500
        ? 'Une erreur est survenue de notre côté. Réessayez dans un instant.'
        : 'La requête n’a pas pu aboutir.';

  const raw = Array.isArray(payload.details) ? payload.details : [];

  const fieldErrors: FieldError[] = raw.filter(
    (item): item is FieldError =>
      typeof item === 'object' &&
      item !== null &&
      'field' in item &&
      'message' in item,
  );

  return new ApiError(
    payload.message ?? fallback,
    response.status,
    raw.length ? raw : undefined,
    payload.code ?? `HTTP_${response.status}`,
    fieldErrors,
  );
}

// Évite plusieurs renouvellements simultanés.
let refreshing: Promise<SessionResponse> | null = null;

export function refreshSession(): Promise<SessionResponse> {
  refreshing ??= (async () => {
    try {
      const response = await request('/auth/refresh', {
        method: 'POST',
        auth: false,
      });

      if (!response.ok) throw await toError(response);

      const session = (await response.json()) as SessionResponse;

      setAccessToken(session.accessToken);
      listener?.(session);

      return session;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  let response = await request(path, options);

  if (response.status === 401 && options.auth !== false) {
    try {
      await refreshSession();
      response = await request(path, options);
    } catch {
      setAccessToken(null);
      listener?.(null);
    }
  }

  if (!response.ok) throw await toError(response);

  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}

export const apiGet = <T>(
  path: string,
  params?: FetchOptions['params'],
) => apiFetch<T>(path, { method: 'GET', params });

export const apiPost = <T>(
  path: string,
  body: unknown,
  options: Pick<FetchOptions, 'auth'> = {},
) => apiFetch<T>(path, { method: 'POST', body, ...options });
export async function downloadFile(
  path: string,
  fallbackName: string,
): Promise<void> {
  let response = await request(path);

  // Si la session a expiré, on tente de la renouveler.
  if (response.status === 401) {
    try {
      await refreshSession();
      response = await request(path);
    } catch {
      setAccessToken(null);
      listener?.(null);
    }
  }

  if (!response.ok) {
    throw await toError(response);
  }

  const blob = await response.blob();

  const disposition = response.headers.get('Content-Disposition') ?? '';
  const star = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  const plain = /filename="?([^";]+)"?/i.exec(disposition);

  let name = fallbackName;

  try {
    name = star
      ? decodeURIComponent(star[1])
      : plain
        ? plain[1]
        : fallbackName;
  } catch {
    // On conserve le nom par défaut.
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = name;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
