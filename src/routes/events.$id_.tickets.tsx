import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { Tickets } from "@/components/eventhub/tickets";
export const Route = createFileRoute("/events/$id_/tickets")({
  head: () => ({
    meta: [
      { title: "Ticket categories | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Ticket categories | TicketNest" },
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
      <Tickets key={id} id={id} />
    </Shell>
  );
}
