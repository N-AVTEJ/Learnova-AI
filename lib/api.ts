export const API_BASE_URL = "/api/backend";

/**
 * Resolves the backend base URL with safe localhost-to-IPv4 normalization
 * to prevent Windows IPv6 (::1) ECONNREFUSED mismatch with Uvicorn.
 */
export function getBackendOrigin(): string {
  if (typeof window !== "undefined") {
    return API_BASE_URL;
  }
  const rawBase =
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:8000";
  return rawBase.replace("://localhost:", "://127.0.0.1:").replace(/\/$/, "");
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // When running on the server (SSR / route handlers), read and forward auth token
  if (typeof window === "undefined") {
    try {
      const { cookies } = await import("next/headers");
      const cookieStore = cookies();
      const token = cookieStore.get("learnova_token")?.value;
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
        headers["Cookie"] = `learnova_token=${token}`;
      }
    } catch {
      // outside request context or dynamic import fallback
    }
  }

  return headers;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const authHeaders = await getAuthHeaders();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = getBackendOrigin();
  const targetUrl = typeof window === "undefined"
    ? `${base}${normalizedPath}`
    : `${API_BASE_URL}${normalizedPath}`;

  const res = await fetch(targetUrl, {
    ...init,
    credentials: "include",
    headers: {
      ...authHeaders,
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      const pathname = window.location.pathname;
      const isPublic = pathname === "/" || pathname === "/login" || pathname === "/signup";
      if (!isPublic) {
        window.location.href = "/api/auth/logout";
      }
    }
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        message =
          typeof body.detail === "string"
            ? body.detail
            : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-json error body
    }
    const error = new Error(message) as Error & {
      status?: number;
      isGeminiUnconfigured?: boolean;
    };
    error.status = res.status;
    if (res.status === 503 && (message.includes("GEMINI_API_KEY") || message.includes("not configured"))) {
      error.isGeminiUnconfigured = true;
    }
    throw error;
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}
