import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { EventDetail } from "@/components/eventhub/events";
export const Route = createFileRoute("/events/$id")({
  head: () => ({
    meta: [
      { title: "Event details | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Event details | TicketNest" },
      {
        property: "og:description",
        content: "Create meaningful event experiences with TicketNest.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return (
    <Shell>
      <EventDetail key={id} id={id} />
    </Shell>
  );
}
