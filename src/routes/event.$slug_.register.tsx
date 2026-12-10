import { createFileRoute } from "@tanstack/react-router";
import { Registration } from "@/components/eventhub/public-event";
export const Route = createFileRoute("/event/$slug_/register")({
  head: () => ({
    meta: [
      { title: "Register for event | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Register for event | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { slug } = Route.useParams();
  return <Registration slug={slug} />;
}
