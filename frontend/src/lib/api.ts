function resolveApiBaseUrl(): string {
  const configured =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined;
  if (configured !== undefined) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:8000";
    }
    // Deployed same-origin setups (e.g., Vercel Services rewrites) route `/api/*` directly.
    return "";
  }
  return "http://localhost:8000";
}

export const API_BASE_URL = resolveApiBaseUrl();

const TOKEN_STORAGE_KEY = "token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function clearAuthToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export interface ApiError extends Error {
  status?: number;
}

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      return data.detail.map((d: { msg?: string }) => d.msg || "Validation error").join("; ");
    }
    return `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers, ...rest } = options;
  const finalHeaders = new Headers(headers);

  if (!finalHeaders.has("Content-Type") && !(rest.body instanceof FormData) && !(rest.body instanceof URLSearchParams)) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      finalHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
  });

  if (!res.ok) {
    const msg = await parseErrorDetail(res);
    const err = new Error(msg) as ApiError;
    err.status = res.status;
    throw err;
  }

  return res.json() as Promise<T>;
}

// ─── Auth & Profile Types ─────────────────────────────────────────────────────

export interface AuthUserResponse {
  id: number;
  email: string;
  role: "student" | "instructor" | "admin";
  display_name?: string | null;
  research_focus?: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export async function registerUser(payload: {
  email: string;
  password: string;
  display_name?: string;
  research_focus?: string;
  role?: "student" | "instructor";
}): Promise<AuthUserResponse> {
  return apiFetch<AuthUserResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginUser(email: string, password: string): Promise<TokenResponse> {
  const body = new URLSearchParams();
  body.set("username", email);
  body.set("password", password);

  return apiFetch<TokenResponse>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
}

export async function fetchCurrentUser(): Promise<AuthUserResponse> {
  return apiFetch<AuthUserResponse>("/api/auth/me", { auth: true });
}

export async function updateCurrentUser(payload: {
  display_name?: string;
  research_focus?: string;
}): Promise<AuthUserResponse> {
  return apiFetch<AuthUserResponse>("/api/auth/me", {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

// ─── Progress & Saved Circuits ────────────────────────────────────────────────

export interface ProgressSyncPayload {
  streak_days: number;
  last_login_date: string | null;
  xp: number;
  level: number;
  module_progress: Record<
    string,
    {
      id: string;
      completedLessons: string[];
      isCompleted: boolean;
      score: number;
    }
  >;
  completed_challenges: string[];
  quiz_scores: Record<string, number>;
  activity_log: Record<string, { active: boolean; modulesCompleted: number }>;
}

export async function fetchUserProgress(): Promise<ProgressSyncPayload> {
  return apiFetch<ProgressSyncPayload>("/api/progress", { auth: true });
}

export async function syncUserProgress(payload: ProgressSyncPayload): Promise<ProgressSyncPayload> {
  return apiFetch<ProgressSyncPayload>("/api/progress", {
    method: "PUT",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export interface RemoteSavedCircuit {
  id: string;
  name: string;
  qubits: number;
  gates: Array<{
    id: string;
    type: string;
    qubit: number;
    step: number;
    target?: number;
    params?: Record<string, number>;
  }>;
  createdAt: number;
  accessedAt?: number;
}

export async function fetchRemoteCircuits(): Promise<RemoteSavedCircuit[]> {
  return apiFetch<RemoteSavedCircuit[]>("/api/circuits", { auth: true });
}

export async function createRemoteCircuit(payload: {
  name: string;
  qubits: number;
  gates: RemoteSavedCircuit["gates"];
  createdAt?: number;
}): Promise<RemoteSavedCircuit> {
  return apiFetch<RemoteSavedCircuit>("/api/circuits", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function touchRemoteCircuit(id: string): Promise<RemoteSavedCircuit> {
  return apiFetch<RemoteSavedCircuit>(`/api/circuits/${encodeURIComponent(id)}/touch`, {
    method: "PATCH",
    auth: true,
  });
}

export async function deleteRemoteCircuit(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiFetch<{ deleted: boolean; id: string }>(`/api/circuits/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true,
  });
}
