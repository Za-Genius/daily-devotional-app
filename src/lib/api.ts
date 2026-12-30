import type {
  DevotionalResponse,
  ListResponse,
  TodayResponse,
} from "./api-types";

/** An API failure that keeps the HTTP status so pages can special-case 404. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof (body as { error: unknown }).error === "string"
        ? (body as { error: string }).error
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return body as T;
}

export function fetchToday(): Promise<TodayResponse> {
  return request<TodayResponse>("/api/devotionals/today");
}

export function fetchDevotional(date: string): Promise<DevotionalResponse> {
  return request<DevotionalResponse>(`/api/devotionals/${date}`);
}

export function fetchArchive(page: number): Promise<ListResponse> {
  return request<ListResponse>(`/api/devotionals?page=${page}`);
}

/** Nearest older/newer published dates around a date (prev/next links). */
export function fetchAround(date: string): Promise<ListResponse> {
  return request<ListResponse>(
    `/api/devotionals?around=${encodeURIComponent(date)}`,
  );
}

/**
 * QueryClient retry policy: never retry client errors (404 etc. are final),
 * retry transient failures up to twice.
 */
export function retryTransient(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) {
    return false;
  }
  return failureCount < 2;
}

/** GET /api/admin/me — 401 unless a valid session cookie is presented. */
export function fetchAdminMe(): Promise<{ authenticated: boolean }> {
  return request<{ authenticated: boolean }>("/api/admin/me");
}

/** POST /api/admin/login — sets the session cookie on success. */
export function adminLogin(password: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
}

/** POST /api/admin/logout — deletes the session and clears the cookie. */
export function adminLogout(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/api/admin/logout", { method: "POST" });
}
