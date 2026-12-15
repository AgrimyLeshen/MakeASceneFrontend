import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  isExpired,
  refreshTokens,
  type Tokens,
} from "@/lib/tokens";

// Refreshes session cookies in the response before matched Server Components read them.
// Login-only pages. A path is protected when it equals an entry or lies below it ("/tags" and "/tags/x", not "/tagsfoo").
// Add new ones here AND in the matcher at the bottom.
const PROTECTED = [
  "/dashboard",
  "/notifications",
  "/locations",
  "/tags",
  "/events",
  "/subscriptions",
  "/blocked",
];

// For rules a prefix can't express:
// everything BELOW /organizer/{id} (edit, ...) needs a login, but the public page /organizer/{id} does not.
const PROTECTED_PATTERNS = [/^\/organizer\/[^/]+\/.+/];

const AUTH_PAGES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const {pathname, searchParams} = request.nextUrl;

  // Prefetches (Next prefetches the menu links) must not refresh tokens or delete cookies:
  // several prefetches at once would use the same refresh token, and with a rotating refresh token
  // all but the first fail, which would log the user out. The real navigation is checked normally.
  if (request.headers.get("next-router-prefetch") || request.headers.get("purpose") === "prefetch") {
    return NextResponse.next();
  }

  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  let loggedIn = !isExpired(access);
  let newTokens: Tokens | null = null;

  if(!loggedIn && refresh) {
    newTokens = await refreshTokens(refresh);
    loggedIn = newTokens !== null;
  }

  const shouldClearTokens = !loggedIn && Boolean(access || refresh);

  function applyTokens(response: NextResponse) {
    if (newTokens) {
      response.cookies.set(ACCESS_COOKIE, newTokens.access_token, cookieOptions(newTokens.access_token));
      response.cookies.set(REFRESH_COOKIE, newTokens.refresh_token, cookieOptions(newTokens.refresh_token, true));
    } else if (shouldClearTokens) {
      // Cookie mutation belongs here (Proxy response), never in a Server Component.
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
    }
    return response;
  }

  const isProtected =
    PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/")) ||
    PROTECTED_PATTERNS.some((re) => re.test(pathname));
  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));

  if (isProtected && !loggedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("from", pathname + request.nextUrl.search); // keeps the query, too
    const response = NextResponse.redirect(url);
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  if (isAuthPage && loggedIn && !searchParams.has("expired")) {
    return applyTokens(NextResponse.redirect(new URL("/dashboard", request.url)));
  }

  const requestHeaders = new Headers(request.headers);
  if (newTokens) {
    request.cookies.set(ACCESS_COOKIE, newTokens.access_token);
    request.cookies.set(REFRESH_COOKIE, newTokens.refresh_token);
    requestHeaders.set("cookie", request.cookies.toString());
  }

  return applyTokens(NextResponse.next({ request: { headers: requestHeaders } }));
}

// The proxy only runs on these paths. Add protected pages here too.
export const config = {
  // Refresh the session before root-layout user data loads on public pages too.
  matcher: [
    "/",
    "/login",
    "/register",
    "/dashboard/:path*",
    "/notifications/:path*",
    "/locations/:path*",
    "/tags/:path*",
    "/events/:path*",
    "/subscriptions/:path*",
    "/blocked/:path*",
    "/organizer/:path*",
    "/myscene/:path*",
    "/nearby/:path*", 
    "/getinvolved/:path*",

    // Not protected, but listed on purpose: pages whose hearts depend on the login state.
    // Running the proxy there refreshes an expired access token BEFORE the page renders.
    "/search/:path*",
  ],
};