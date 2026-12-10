import { createFileRoute } from "@tanstack/react-router";
import { Admin } from "@/components/eventhub/admin";
export const Route = createFileRoute("/admin/events")({
  head: () => ({
    meta: [
      { title: "Admin events | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Admin events | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  return <Admin screen="events" />;
}
