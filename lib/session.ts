const SESSION_KEY = "app-session-token";

const USER_LOCAL_KEYS_TO_CLEAR = [
  "gastro_caja_abierta",
  "kalupos_caja_abierta",
  "kalupos_theme",
  "pos_receipt_settings_cache",
  "gastro_inventory_activity_log_v1",
];

export function clearUserLocalCache() {
  if (typeof window === "undefined") return;
  try {
    USER_LOCAL_KEYS_TO_CLEAR.forEach((k) => window.localStorage.removeItem(k));
  } catch {}
}

function syncPosCookie(token: string | null) {
  if (typeof document === "undefined") return;
  const isSecure =
    typeof window !== "undefined" && window.location.protocol === "https:";
  const sameSite = isSecure ? "SameSite=None; Secure" : "SameSite=Lax";

  if (token) {
    document.cookie = `pos_session=${encodeURIComponent(
      token
    )}; path=/; max-age=${60 * 60 * 24 * 30}; ${sameSite}`;
    document.cookie = `app_session_token=${encodeURIComponent(
      token
    )}; path=/; max-age=${60 * 60 * 24 * 30}; ${sameSite}`;
  } else {
    document.cookie =
      "pos_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=None; Secure";
    document.cookie =
      "pos_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    document.cookie =
      "app_session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=None; Secure";
    document.cookie =
      "app_session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
  }
}

if (typeof window !== "undefined") {
  const w = window as unknown as { __posFetchPatched?: boolean };
  if (!w.__posFetchPatched) {
    w.__posFetchPatched = true;
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      try {
        const token = window.localStorage.getItem(SESSION_KEY);
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
            ? input.toString()
            : input.url;

        if (url.includes("/api/")) {
          const headers = new Headers(init?.headers || {});
          if (
            token &&
            !headers.has("authorization") &&
            !headers.has("Authorization")
          ) {
            headers.set("Authorization", `Bearer ${token}`);
          }
          return originalFetch(input, {
            ...init,
            headers,
            credentials: "include",
          });
        }
      } catch {}
      return originalFetch(input, init);
    };
  }
}

export function getSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token = window.localStorage.getItem(SESSION_KEY);
    if (token) syncPosCookie(token);
    return token;
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const previous = window.localStorage.getItem(SESSION_KEY);
    if (!token || previous !== token) {
      clearUserLocalCache();
    }

    if (token) {
      window.localStorage.setItem(SESSION_KEY, token);
      syncPosCookie(token);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
      syncPosCookie(null);
    }
  } catch {}
}