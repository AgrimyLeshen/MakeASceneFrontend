import type { Event } from "@/lib/events"; 
import EventCardHeaderless from "../events/EventCardHeaderless";


/*An event card used as a thumbnail*/

export default function EventPreview({ post }: { post: Event }) {
  return (
    <div inert aria-hidden="true" className="pointer-events-none w-full">
      <EventCardHeaderless post={post} />
    </div>
  );
}