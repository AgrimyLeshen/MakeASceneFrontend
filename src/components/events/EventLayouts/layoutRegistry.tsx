import type { ComponentType } from "react";
import type { Event } from "@/lib/events";

import BasicLayout from "./Basic/BasicLayout";
import TicketLayout from "./Ticket/TicketLayout";
import GraficLayout from "./Grafic/GraficLayout";
import TheatricLayout from "./Theatric/TheatricLayout";

type EventLayoutProps = {
  post: Event;
};

export const layoutRegistry: Record<
  number,
  ComponentType<EventLayoutProps>
> = {
  0: BasicLayout,
  1: TicketLayout,
  2: GraficLayout,
  3: TheatricLayout,
};
