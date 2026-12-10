import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { EventWizard } from "@/components/eventhub/events";
export const Route = createFileRoute("/events/create")({
  head: () => ({
    meta: [
      { title: "Create event | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Create event | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  return (
    <Shell>
      <EventWizard />
    </Shell>
  );
}
