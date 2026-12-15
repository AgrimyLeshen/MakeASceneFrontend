
import "server-only";

import {
    getSession,
    getRefreshToken,
    setSession,
} from "@/lib/session";

import {
    isExpired,
    refreshTokens,
} from "@/lib/tokens";

import type {
    Organizer,
    UpdateOrganizerRequest,
    CreateOrganizerRequest,
} from "@/lib/initiatives";
import { fillEvents } from "./eventAPI";
import type { Event } from "./events";

const API =
    process.env.API_URL ?? "https://api.makeascene.social/v1";

// --------------------------------------------------
// Authentication
// --------------------------------------------------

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

export async function hasValidSession(): Promise<boolean> {
    const token = await getValidAccessToken();

    return token !== null;
}

// --------------------------------------------------
// GET: User initiatives
// --------------------------------------------------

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

// --------------------------------------------------
// GET: Organizer
// --------------------------------------------------

export async function getOrganizer(
    id: number
): Promise<Organizer> {
    try {
        const [organizer, events, owner] = await Promise.all([
            authenticatedRequest<Organizer>(`/site_accounts/${id}`),
            getOrganizerEvents(id),
            isOwner(id),
        ]);

        return {
            ...organizer,
            events,
            isOwner: owner,
        };
    } catch (error) {
        console.error("getOrganizer failed:", error);
        throw error;
    }
}//Need to add isSubscribed

// --------------------------------------------------
// GET: Organizer events
// --------------------------------------------------

export async function getOrganizerEvents(
    organizerId: number
): Promise<Event[]> {
    const events = await publicRequest<Event[]>(
        `/event?organizers=${organizerId}`
    );

    return fillEvents(events);
} 

// --------------------------------------------------
// GET: Check organizer ownership
// --------------------------------------------------

export async function isOwner(
    organizerId: number
): Promise<boolean> {
    const ownedInitiatives = await getUserInitiatives();

    return ownedInitiatives.some(
        (initiative) => initiative.id === organizerId
    );
}

// --------------------------------------------------
// Shared request functions
// --------------------------------------------------

async function authenticatedRequest<T>(
    endpoint: string
): Promise<T> {
    const session = await getSession();

    if (!session) {
        return publicRequest<T>(endpoint);
    }

    const url = `${API}${endpoint}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            Authorization: `Bearer ${session}`,
        },
        cache: "no-store",
    });

    const body = await response.text();

    if (!response.ok) {
        throw new Error(
            `API error: ${response.status} ${body}`
        );
    }

    return JSON.parse(body) as T;
}

async function publicRequest<T>(
    endpoint: string
): Promise<T> {
    const url = `${API}${endpoint}`;

    const response = await fetch(url, {
        method: "GET",
        cache: "no-store",
    });

    const body = await response.text();

    if (!response.ok) {
        throw new Error(
            `API error: ${response.status} ${body}`
        );
    }

    return JSON.parse(body) as T;
}

// --------------------------------------------------
// POST: Create organizer
// --------------------------------------------------

export async function createOrganizer(
    data: CreateOrganizerRequest
): Promise<void> {
    const token = await getValidAccessToken();

    if (!token) {
        throw new Error("Unauthorized");
    }

    const response = await fetch(`${API}/site_account`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        cache: "no-store",
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
            error.message ??
            `Failed to create organizer (${response.status})`
        );
    }
}

// --------------------------------------------------
// PATCH: Update organizer
// --------------------------------------------------

export async function updateOrganizer(
    id: number,
    data: UpdateOrganizerRequest
): Promise<Organizer> {
    const token = await getValidAccessToken();

    if (!token) {
        throw new Error("Unauthorized");
    }

    const response = await fetch(`${API}/site_accounts/${id}`, {
        method: "PATCH",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        cache: "no-store",
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
            error.message ??
            `Failed to update organizer (${response.status})`
        );
    }

    return response.json() as Promise<Organizer>;
}

// --------------------------------------------------
// DELETE: Organizer
// --------------------------------------------------

export async function deleteOrganizer(
    id: number
): Promise<void> {
    const token = await getValidAccessToken();

    if (!token) {
        throw new Error("Unauthorized");
    }

    const response = await fetch(`${API}/site_account/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
            error.message ??
            `Failed to delete organizer (${response.status})`
        );
    }
}
