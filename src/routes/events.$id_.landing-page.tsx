import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { LandingBuilder } from "@/components/eventhub/builders";
export const Route = createFileRoute("/events/$id_/landing-page")({
  head: () => ({
    meta: [
      { title: "Landing page builder | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Landing page builder | TicketNest" },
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
      <LandingBuilder key={id} id={id} />
    </Shell>
  );
}
