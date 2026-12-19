const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production" ? "/backend-api" : "http://localhost:5000/api");

export const API_URL = RAW_API_URL.replace(/\/+$/, "");
const IS_RELATIVE_API = API_URL.startsWith("/");
export const API_ORIGIN = IS_RELATIVE_API ? "" : API_URL.replace(/\/api$/i, "");

/**
 * Resolves an API path (e.g. "/api/students?page=1" or "/students?page=1")
 * to either the local Express server URL or the same-origin Vercel proxy (/backend-api).
 */
export function apiUrl(path = "") {
  if (!path) return API_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/api/")
    ? path.slice(4)
    : path === "/api"
      ? ""
      : path.startsWith("/")
        ? path
        : `/${path}`;
  return `${API_URL}${normalized}`;
}

/**
 * Resolves backend-hosted uploaded asset URLs (e.g. "/uploads/avatar-xxx.png").
 * When using the same-origin proxy (/backend-api), returns the relative "/uploads/..." path
 * which is proxied by next.config.mjs rewrites.
 */
export function resolveAssetUrl(url = "") {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
  if (url.startsWith("/uploads/")) {
    return API_ORIGIN ? `${API_ORIGIN}${url}` : url;
  }
  return url;
}

/**
 * Authenticated fetch wrapper for communicating with the Express backend.
 * Always sends credentials (HTTP-only JWT cookie) and handles 401 session expiry.
 */
export async function apiFetch(path, options = {}) {
  const { headers, body, skipAuthEvent = false, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const finalHeaders = new Headers(headers || {});
  if (!isFormData && body && !finalHeaders.has("Content-Type")) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const res = await fetch(apiUrl(path), {
    credentials: "include",
    cache: "no-store",
    ...rest,
    headers: finalHeaders,
    body,
  });

  if (
    res.status === 401 &&
    !skipAuthEvent &&
    typeof window !== "undefined" &&
    !String(path).includes("/auth/login") &&
    !String(path).includes("/auth/register") &&
    !String(path).includes("/auth/me")
  ) {
    window.dispatchEvent(new CustomEvent("eduflow:unauthorized"));
  }

  return res;
}

/**
 * Safely parses a JSON response body. If the server or proxy returns HTML
 * (e.g. 404/502/504 error page), throws a clear error instead of SyntaxError.
 */
export async function readJsonSafe(res, fallbackMessage = "Server returned an unexpected response.") {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  const text = await res.text().catch(() => "");
  if (text.trim().startsWith("<")) {
    throw new Error(
      `${fallbackMessage} (HTTP ${res.status}). Please refresh the page and try again.`
    );
  }
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`${fallbackMessage} (HTTP ${res.status}).`);
  }
}
