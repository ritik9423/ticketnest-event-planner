import { createFileRoute } from "@tanstack/react-router";
import { Admin } from "@/components/eventhub/admin";
export const Route = createFileRoute("/admin/organizations")({
  head: () => ({
    meta: [
      { title: "Admin organizations | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Admin organizations | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  return <Admin screen="organizations" />;
}
