const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export interface ResumeInfo {
  id: string;
  filename: string;
  pages: number;
  skills: string[];
  createdAt: string;
}

export interface MatchRow {
  jobId: string;
  title: string;
  fitScore: number;
  semanticScore: number;
  keywordScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface AtsReport {
  score: number;
  breakdown: Record<string, { earned: number; possible: number }>;
  matched_keywords: string[];
  missing_keywords: string[];
  issues: string[];
  note: string;
}

interface AuthResponse {
  token: string;
  user: { id: string; email: string };
}

let token: string | null = localStorage.getItem("token");

export const hasToken = () => token !== null;

export function setToken(value: string | null) {
  token = value;
  if (value) localStorage.setItem("token", value);
  else localStorage.removeItem("token");
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API}${path}`, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Express sends { error }, FastAPI sends { detail } (a string, or a list for 422)
    const message =
      body.error ?? (typeof body.detail === "string" ? body.detail : null);
    throw new Error(message ?? `Request failed (${res.status})`);
  }
  return body as T;
}

function sendJson(path: string, data: unknown) {
  return request<AuthResponse>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function login(email: string, password: string) {
  const res = await sendJson("/api/auth/login", { email, password });
  setToken(res.token);
  return res;
}

export async function register(email: string, password: string) {
  const res = await sendJson("/api/auth/register", { email, password });
  setToken(res.token);
  return res;
}

export const me = () => request<{ id: string; email: string }>("/api/auth/me");

export const latestResume = () => request<ResumeInfo>("/api/resume/latest");

export function uploadResume(file: File) {
  const form = new FormData();
  form.append("file", file);
  return request<{ id: string; pages: number; skills: string[] }>("/api/resume/parse", {
    method: "POST",
    body: form,
  });
}

export const match = (limit = 10) =>
  request<MatchRow[]>(`/api/match?limit=${limit}`, { method: "POST" });

export function atsCheck(file: File, jobDescription: string) {
  const form = new FormData();
  form.append("file", file);
  form.append("job_description", jobDescription);
  return request<AtsReport>("/api/resume/ats", { method: "POST", body: form });
}
