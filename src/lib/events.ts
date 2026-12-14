
export interface Collaborator {
  "collaborator-id": number;
  "collaborator-name": string;
  "collaborator-picture": string;
}

export interface EventData {
  text?: string;
  image?: string;
  [property: string]: unknown;
}

export function isEventData(
  value: unknown,
  propertyName?: string
): value is EventData {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  if (propertyName === undefined) {
    return true;
  }

  return (
    Object.prototype.hasOwnProperty.call(value, propertyName) &&
    (propertyName === "image" || propertyName === "text"
      ? typeof (value as Record<string, unknown>)[propertyName] === "string"
      : true)
  );
}

export function getEventData(
  data: Event["data"],
  propertyName: string
): unknown {
  const item = data.find(
    (value): value is EventData => isEventData(value, propertyName)
  );

  return item?.[propertyName];
}

export interface LayoutData {
  text?: string;
  image?: string;
  sorting?: string;
  combined?: LayoutObject[];
  [property: string]: unknown;
}

export function getPlaceData(place: unknown): string {
    if (!place || typeof place !== "object" || Array.isArray(place)) {
        return typeof place === "string" ? place : "";
    }

    const data = place as Record<string, unknown>;

    const name = typeof data.name === "string" ? data.name : "";
    const address =
        typeof data.address_line2 === "string"
            ? data.address_line2
            : typeof data.formatted === "string"
                ? data.formatted
                : "";

    if (name && address) {
        return `${name} · ${address}`;
    }

    return name || address;
}

export type ComponentType =
  | "combined"
  | "events"
  | "image"
  | "text";

export interface LayoutObject {
  "component-type": ComponentType;
  data: LayoutData;
  "layout-variant": number;
}

export interface EventData {
  access: string[];
  collaborators: Collaborator[];
  colors: string[];
  data: Array<any[] | boolean | number | null | EventData | string>;
  description: string;
  "detail-data": LayoutObject[];
  from: string;
  id: number;
  layout: number;
  name: string;
  "owner-id": number;
  "owner-name": string;
  "owner-picture": string;
  "place-data":
    | unknown[]
    | boolean
    | number
    | { [key: string]: unknown }
    | null
    | string;
  repeating?: string;
  tags: number[];
  till: string;
  visible: boolean;
}
export type Event = EventData & { subscribed?: boolean };

export interface CreateEventRequest {
  access: string[];
  collaborators?: number[];
  colors: string[];
  data: Array<any[] | boolean | number | null | EventData | string>;
  description: string;
  "detail-data": LayoutObject[];
  from: string;
  layout: number;
  name: string;
  "owner-id": number;
  "place-id": string;
  repeating?: string;
  tags: Array<number | string>;
  till: string;
  visible?: boolean;
  [property: string]: any;
}
