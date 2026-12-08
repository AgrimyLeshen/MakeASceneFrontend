import type { Post } from "@/testdata/EventPostData";

export interface Contact {
    adress: string;
    type: string;
}

export enum ComponentType {
    Combined = "combined",
    Events = "events",
    Image = "image",
    Text = "text",
}

export interface LayoutData {
    text?: string;
    image?: string;
    sorting?: string;
    combined?: LayoutObject[];
}

export interface LayoutObject {
    "component-type": ComponentType;
    "layout-variant": number;
    data: LayoutData;
}

export interface SiteAccount {
    id: number;
    creator_id: number;
    name?: string;
    layout?: LayoutObject[];
    picture: string;
    banner: string;
    colors: string[];
    contact: Contact[];
    description: string;
}

export interface Initiative extends SiteAccount {
    events: Post[];
    subscribed: boolean;
}
