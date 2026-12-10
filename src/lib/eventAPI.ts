import type { Event } from "./events";
import { getSubscriptions } from "./subscribed";

export async function fillEvents(
    events: Event[]
): Promise<Event[]> {
    const { events: subscribedEvents } = await getSubscriptions();

    return events.map((event) => ({
        ...event,
        subscribed: subscribedEvents.has(event.id),
    }));
}