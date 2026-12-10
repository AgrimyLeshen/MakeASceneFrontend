
import "server-only";

import {
  getSession,
  getRefreshToken,
  setSession,
} from "@/lib/session";

import { isExpired, refreshTokens } from "@/lib/tokens";

import type {
  Event,
  CreateEventRequest,
} from "@/lib/events";

const API =
  process.env.API_URL ?? "https://api.makeascene.social/v1";

export async function getEvent(id: number): Promise<Event> {
  const response = await fetch(`${API}/event/${id}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw Object.assign(
      new Error(`Failed to fetch event (${response.status})`),
      { status: response.status, data },
    );
  }

  return data as Event;
}

export async function createEvent(
  body: CreateEventRequest,
): Promise<Event> {
  let session = await getSession();

  if (!session) {
    throw new Error("Not authenticated");
  }

  if (isExpired(session)) {
    const refreshToken = await getRefreshToken();

    if (!refreshToken) {
      throw new Error("No refresh token available. Please log in again.");
    }

    const tokens = await refreshTokens(refreshToken);

    if (!tokens) {
      throw new Error("Token refresh failed. Please log in again.");
    }

    await setSession(tokens);
    session = tokens.access_token;
  }

  const response = await fetch(`${API}/event`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${session}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw Object.assign(
      new Error(`Failed to create event (${response.status})`),
      { status: response.status, data },
    );
  }

  return data as Event;
}
