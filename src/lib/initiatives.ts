
import "server-only";

import { getSession, getRefreshToken, setSession } from "@/lib/session";
import { isExpired, refreshTokens } from "@/lib/tokens";

const API =
  process.env.API_URL ?? "https://api.makeascene.social/v1";

export interface Organizer {
  id: number;
  creator_id: number;
  name: string;
  picture: string;
  banner: string;
  description: string;
  colors: string[];
  contact: {
    type: string;
    adress: string;
  }[];
  layout: {
    "component-type": string;
    data: Record<string, unknown>;
    "layout-variant": number;
  }[];
}

interface InitiativesResponse {
  // Adjust this if your API returns a different structure.
  // Your supplied JSON currently looks like a direct array.
  data?: Organizer[];
}

async function getValidAccessToken(): Promise<string | null> {
  let token = await getSession();

  if (!token) return null;

  if (!isExpired(token)) return token;

  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  const newTokens = await refreshTokens(refreshToken);

  if (!newTokens) return null;

  await setSession(newTokens);

  token = newTokens.access_token;

  return token;
}

export async function getUserInitiatives(
  page = 1,
  pageSize = 20
): Promise<Organizer[]> {
  const token = await getValidAccessToken();

  if (!token) return [];

  try {
    const response = await fetch(
      `${API}/users/me/site_accounts/owned?page=${page}&pagesize=${pageSize}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) return [];

    const result = await response.json();

    return Array.isArray(result) ? result : result.data ?? [];
  } catch (error) {
    console.error("Failed to fetch initiatives:", error);
    return [];
  }
}

export async function hasValidSession(): Promise<boolean> {
  const token = await getValidAccessToken();
  return token !== null;
}
