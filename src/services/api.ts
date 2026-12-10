import axios from "axios";
// External Spring Boot adapter. Demo screens only fall back to mock data when VITE_API_BASE_URL is unset.
const baseURL = import.meta.env["VITE_API_BASE_URL"];
export const isApiConfigured = Boolean(baseURL);
export const api = axios.create({ baseURL: baseURL || "", timeout: 15000 });

const TOKEN_KEY = "ticketnest_access_token";
const ROLE_KEY = "ticketnest_session_role";
const canUseStorage = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

let accessToken: string | null = canUseStorage ? window.localStorage.getItem(TOKEN_KEY) : null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (!canUseStorage) return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export function getStoredSessionRole(): "organization" | "admin" | null {
  if (!canUseStorage) return null;
  const raw = window.localStorage.getItem(ROLE_KEY);
  return raw === "organization" || raw === "admin" ? raw : null;
}

export function setStoredSessionRole(role: "organization" | "admin" | null) {
  if (!canUseStorage) return;
  if (role) window.localStorage.setItem(ROLE_KEY, role);
  else window.localStorage.removeItem(ROLE_KEY);
}

export function resolveAssetUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  if (baseURL && path.startsWith("/uploads/")) {
    return `${baseURL.replace(/\/$/, "")}${path}`;
  }
  return path;
}

export function getNotificationWsUrl(token: string): string | null {
  if (!baseURL || !token) return null;
  const trimmed = baseURL.replace(/\/$/, "");
  const wsBase = trimmed.replace(/^http:\/\//i, "ws://").replace(/^https:\/\//i, "wss://");
  return `${wsBase}/ws/notifications?token=${encodeURIComponent(token)}`;
}

api.interceptors.request.use((config) => {
  if (!baseURL) throw new Error("Set VITE_API_BASE_URL before enabling the external API adapter.");
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      setAccessToken(null);
      setStoredSessionRole(null);
    }
    return Promise.reject(error);
  },
);
export async function exportParticipants(eventId?: string): Promise<Blob> {
  const response = await api.get<Blob>(
    eventId
      ? `/events/${encodeURIComponent(eventId)}/participants/export`
      : "/registrations/export",
    { responseType: "blob" },
  );
  return response.data;
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
/** Centralized, user-readable message for any API failure. */
export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response?.status === 403) return "You don't have permission to do that.";
    if (!error.response) return "Can't reach the TicketNest server. Check your connection.";
    return `Request failed (${error.response.status}).`;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
