import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { BASE_URL, SERVICE } from "@/constants/services";
import Lib from "@/utils/Lib";
import { cleanFilter } from "@/components/Partners/PartnerUi";
import type { ApiJson } from "@/components/Partners/types";

/**
 * Partner portal auth — fully separate from the admin console session.
 *
 *  - Token: the `partnerjwt` access token from POST partner/auth/login, kept
 *    in its own cookie `partner-session-token`. The admin cookie
 *    (`session-token`) is never read or cleared here, and the admin hooks
 *    (useGetCall / useActionCall) are never used by portal screens, so an
 *    admin and a partner can be signed in side by side in one browser.
 *  - Only a token whose claims say `type: "partner"` and that has not expired
 *    is accepted; anything else is dropped.
 *  - Single session: the backend keeps the token's jti and answers 401
 *    `session_expired` when the partner signs in elsewhere. Any 401 clears
 *    this cookie, explains why, and sends the partner to /partner/login.
 */
export const PARTNER_COOKIE = "partner-session-token";
export const PARTNER_HOME = "/partner/purchases";
export const PARTNER_LOGIN = "/partner/login";

type Claims = { id: number; username: string; type: string; exp: number };

const readSession = (): { token: string; claims: Claims } | null => {
  const token = Lib.getCookies(PARTNER_COOKIE);
  const claims: ApiJson = token ? Lib.DecodeJwt(token) : null;
  if (!token || !claims || claims.type !== "partner" || !claims.exp || claims.exp * 1000 <= Date.now()) {
    return null;
  }
  return { token, claims };
};

const UNAUTH_MESSAGE: Record<string, string> = {
  session_expired:
    "You were signed out because this partner account signed in on another device or browser.",
  token_expired: "Your session has expired. Please sign in again.",
};

export type ApiResult = { ok: boolean; status: number; body: ApiJson; blob?: Blob };

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  json?: ApiJson;
  form?: FormData;
  query?: Record<string, ApiJson>;
  blob?: boolean;
  auth?: boolean;
};

interface PartnerAuthValue {
  session: { token: string; claims: Claims } | null;
  profile: ApiJson;
  login: (token: string) => boolean;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  request: (path: string, options?: RequestOptions) => Promise<ApiResult>;
}

const PartnerAuthContext = createContext<PartnerAuthValue | undefined>(undefined);

export const usePartnerAuth = () => {
  const ctx = useContext(PartnerAuthContext);
  if (!ctx) throw new Error("usePartnerAuth must be used inside PartnerAuthProvider");
  return ctx;
};

export const PartnerAuthProvider = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const [session, setSession] = useState(readSession);
  const [profile, setProfile] = useState<ApiJson>(null);
  // A burst of parallel calls can all get 401; explain it only once.
  const expiring = useRef(false);

  const dropSession = useCallback(() => {
    Lib.removeCookies(PARTNER_COOKIE);
    setSession(null);
    setProfile(null);
  }, []);

  const request = useCallback(
    async (path: string, options: RequestOptions = {}): Promise<ApiResult> => {
      const { method = "GET", json, form, query, blob, auth = true } = options;
      const url = new URL(`${BASE_URL}${path}`);
      Object.entries(query ?? {}).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") url.searchParams.append(k, String(v));
      });
      const headers: Record<string, string> = { Accept: "application/json" };
      if (auth) headers.Authorization = `Bearer ${Lib.getCookies(PARTNER_COOKIE) ?? ""}`;
      if (json !== undefined) headers["Content-Type"] = "application/json";

      let response: Response;
      try {
        response = await fetch(url, {
          method,
          headers,
          body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
        });
      } catch {
        toast.error("Network error. Check your connection and try again.");
        return { ok: false, status: 0, body: {} };
      }

      if (response.status === 401 && auth) {
        const body: ApiJson = await response.json().catch(() => ({}));
        if (!expiring.current) {
          expiring.current = true;
          toast.error(UNAUTH_MESSAGE[body?.code] ?? body?.message ?? "Please sign in again.");
          setTimeout(() => (expiring.current = false), 1500);
        }
        dropSession();
        navigate(PARTNER_LOGIN, { replace: true });
        return { ok: false, status: 401, body };
      }

      if (blob && response.ok) {
        return { ok: true, status: response.status, body: null, blob: await response.blob() };
      }
      const body: ApiJson = await response.json().catch(() => ({}));
      if (response.status >= 500) toast.error("Server error. Please try again later.");
      if (response.status === 429) toast.error(body?.message ?? "Too many attempts. Please wait a minute.");
      return { ok: response.ok, status: response.status, body };
    },
    [dropSession, navigate]
  );

  const refreshProfile = useCallback(async () => {
    if (!readSession()) return;
    const r = await request(SERVICE.PARTNER_ME);
    if (r.ok) setProfile(r.body?.data ?? null);
  }, [request]);

  useEffect(() => {
    if (session) refreshProfile();
  }, [session?.token]);

  const login = (token: string): boolean => {
    const claims: ApiJson = Lib.DecodeJwt(token);
    if (!claims || claims.type !== "partner" || !claims.exp) {
      toast.error("This login is for partner stores only.");
      return false;
    }
    Lib.setCookies({ name: PARTNER_COOKIE, value: token, exp: Lib.expiredSec(claims.exp) });
    setSession({ token, claims });
    navigate(PARTNER_HOME, { replace: true });
    return true;
  };

  const logout = () => {
    const token = Lib.getCookies(PARTNER_COOKIE);
    if (token) {
      // Ends the server-side session marker so the token dies everywhere.
      fetch(`${BASE_URL}${SERVICE.PARTNER_LOGOUT}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        keepalive: true,
      }).catch(() => {
        /* local sign-out happens regardless */
      });
    }
    dropSession();
    navigate(PARTNER_LOGIN, { replace: true });
  };

  const value = useMemo(
    () => ({ session, profile, login, logout, refreshProfile, request }),
    [session, profile, refreshProfile, request]
  );

  return <PartnerAuthContext.Provider value={value}>{children}</PartnerAuthContext.Provider>;
};

/** Route guard for the signed-in portal pages. */
export const PartnerGuard = ({ children }: { children: ReactNode }) => {
  const { session } = usePartnerAuth();
  if (!session || !readSession()) return <Navigate to={PARTNER_LOGIN} replace />;
  return <>{children}</>;
};

/**
 * List contract (page_size, page_number, search, search_param) for portal
 * lists, using the same `filter` object shape as the admin screens so
 * FilterTab and DataTable can be reused.
 */
export const usePartnerList = (path: string, filter: ApiJson) => {
  const { request } = usePartnerAuth();
  const [data, setData] = useState<ApiJson>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    const params = cleanFilter(filter?.filter);
    const r = await request(path, {
      query: {
        page_size: filter?.pageSize,
        page_number: filter?.pageNo,
        search: filter?.search,
        search_param: Object.keys(params).length ? JSON.stringify(params) : undefined,
      },
    });
    if (mine !== seq.current) return; // a newer filter already answered
    if (r.ok) setData(r.body);
    else if (r.status && r.status !== 401) toast.error(r.body?.message ?? "Could not load the list.");
    setLoading(false);
  }, [path, JSON.stringify(filter), request]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, reload: load };
};
