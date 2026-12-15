import "server-only";
// Server-only authenticated transport; refresh/retry is opt-in for cookie-writing contexts.
import { clearSession, getRefreshToken, getSession, setSession } from "@/lib/session";
import { isExpired, refreshTokens } from "@/lib/tokens";
import { apiFetch } from "@/lib/apiClient";


async function accessToken(canRefresh: boolean, force = false): Promise<string | null> {
  const access = await getSession();
  if (!force && access && !isExpired(access)) return access;
  if (!canRefresh) return null;

  const refresh = await getRefreshToken();
  if (!refresh || isExpired(refresh)) return null;

  const tokens = await refreshTokens(refresh);
  if (!tokens) {
    await clearSession();
    return null;
  }
  await setSession(tokens);
  return tokens.access_token;
}



/** Refresh is opt-in; pass canRefresh only from Server Actions or Route Handlers. */
export async function authedFetch(
  path: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  { canRefresh = false }: { canRefresh?: boolean } = {}
): Promise<Response | null> {
  const send = (token: string) =>
    apiFetch(path, { method, headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });

  let token = await accessToken(canRefresh);
  if (!token) return null;

  let res = await send(token);
  if (res.status === 401) {
    token = await accessToken(canRefresh, true);
    if (!token) return null;
    res = await send(token);
  }
  return res;
}