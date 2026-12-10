import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { EventWizard } from "@/components/eventhub/events";
export const Route = createFileRoute("/events/$id_/edit")({
  head: () => ({
    meta: [
      { title: "Edit event | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Edit event | TicketNest" },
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
      <EventWizard key={id} id={id} />
    </Shell>
  );
}
