// Types and interfaces
import { Event } from "./events";

export interface Contact {
    type: string;
    adress: string;
}

export interface LayoutObject {
    "component-type": "combined" | "events" | "image" | "text";
    "layout-variant": number;
    data: {
        text?: string;
        image?: string;
        sorting?: string;
        combined?: LayoutObject[];
        [key: string]: unknown;
    };
}

export interface Initiative {
    id: number;
    creator_id: number;
    name?: string;
    picture: string;
    banner: string;
    description: string;
    colors: string[];
    contact: Contact[];
    layout?: LayoutObject[];
}

export type Organizer = Initiative & {events?: Event[]; isOwner?: boolean; isSubscribed?: boolean}

export interface UpdateOrganizerRequest {
    creator_id?: number;
    name?: string;
    layout?: LayoutObject[];
    picture?: string;
    colors?: string[];
    contact?: Contact[];
    banner?: string;
    description?: string;
    visible?: boolean;
}

// Event types
export type GetEventResponse = {
    id: number;
    name: string;
    description: string;
    from: string;
    till: string;
    tags: number[];
    "place-data": unknown;
    layout: number;
    data: unknown[];
    "owner-id": number;
    "owner-name": string;
    repeating: string;
    access: string[];
    "owner-picture": string;
    "detail-data": unknown[];
    collaborators: unknown[];
    visible: boolean;
    colors: string[];
};

// API response types

export interface InitiativesResponse {
    data?: Organizer[];
}

// Request types
export interface CreateOrganizerRequest {
    name: string;
    creator_id: number;
}
