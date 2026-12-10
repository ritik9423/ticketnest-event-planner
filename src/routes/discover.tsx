import { createFileRoute } from "@tanstack/react-router";
import { Discover } from "@/components/eventhub/discover";
export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Browse events | TicketNest" },
      { name: "description", content: "Browse published events and register for free tickets on TicketNest." },
      { property: "og:title", content: "Browse events | TicketNest" },
      { property: "og:description", content: "Browse published events and register for free tickets." },
    ],
  }),
  component: Discover,
});
