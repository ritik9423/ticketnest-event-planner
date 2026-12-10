import { createFileRoute } from "@tanstack/react-router";
import { PublicEvent } from "@/components/eventhub/public-event";
export const Route = createFileRoute("/event/$slug")({
  head: () => ({
    meta: [
      { title: "Event website | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Event website | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { slug } = Route.useParams();
  return <PublicEvent slug={slug} />;
}
