import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { Settings } from "@/components/eventhub/settings";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Organization settings | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Organization settings | TicketNest" },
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
      <Settings />
    </Shell>
  );
}
