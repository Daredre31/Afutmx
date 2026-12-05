import type { ApiFailure, ApiSuccess, SessionData } from "../types/api";

const BASE = "/api";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/* ---- Access token: lives in memory only, never in localStorage ---- */
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

/* Called when the session is truly over (refresh failed), so the UI can go to /login. */
let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: (() => void) | null) => {
  onSessionExpired = fn;
};

const networkError = () => new ApiError(0, "NETWORK", "Can't reach the server. Check your connection.");

async function parse<T>(res: Response): Promise<T> {
  let body: ApiSuccess<T> | ApiFailure | null = null;
  try {
    body = (await res.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    /* non-JSON response */
  }
  if (!res.ok || !body || !body.success) {
    const err = body && !body.success ? body.error : null;
    throw new ApiError(res.status, err?.code ?? "UNKNOWN", err?.message ?? "Something went wrong", err?.details);
  }
  return body.data;
}

/*
 * One refresh at a time. If five requests all get a 401 together they share a single
 * /refresh call. Two parallel calls would look like refresh-token reuse to the backend.
 */
let refreshing: Promise<SessionData | null> | null = null;

async function doRefresh(): Promise<SessionData | null> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "include" });
  } catch {
    throw networkError(); // offline is not the same as logged out
  }
  if (res.status === 401 || res.status === 403) {
    setAccessToken(null);
    return null;
  }
  const data = await parse<SessionData>(res); // throws on 5xx
  setAccessToken(data.accessToken);
  return data;
}

export function refreshSession(): Promise<SessionData | null> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

type Options = { method?: string; body?: unknown; auth?: boolean };

// Sends the request with the access token; on a 401 refreshes once and retries once.
async function request(path: string, { method = "GET", body, auth = true }: Options = {}): Promise<Response> {
  const send = () =>
    fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      headers: {
        // FormData (file uploads) sets its own multipart header; JSON bodies need ours.
        ...(body !== undefined && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...(auth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    }).catch(() => {
      throw networkError();
    });

  let res = await send();

  // Access token expired: refresh once, then retry the original request once.
  if (res.status === 401 && auth) {
    const session = await refreshSession();
    if (session) res = await send();
    else onSessionExpired?.();
  }
  return res;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  return parse<T>(await request(path, options));
}

// For file downloads (PDF / Excel): same login and refresh handling, but the body is a file.
export async function apiBlob(path: string): Promise<{ blob: Blob; filename: string | null }> {
  const res = await request(path);
  if (!res.ok) await parse(res); // throws the API's error message
  const match = /filename="?([^";]+)"?/i.exec(res.headers.get("Content-Disposition") ?? "");
  return { blob: await res.blob(), filename: match?.[1] ?? null };
}
