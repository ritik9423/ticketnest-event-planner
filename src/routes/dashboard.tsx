import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { Dashboard } from "@/components/eventhub/dashboard";
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Overview | TicketNest" },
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
      <Dashboard />
    </Shell>
  );
}
