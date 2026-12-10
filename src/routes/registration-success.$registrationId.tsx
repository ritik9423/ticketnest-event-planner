import { createFileRoute } from "@tanstack/react-router";
import { RegistrationSuccess } from "@/components/eventhub/public-event";
export const Route = createFileRoute("/registration-success/$registrationId")({
  head: () => ({
    meta: [
      { title: "Registration confirmation | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Registration confirmation | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const { registrationId } = Route.useParams();
  return <RegistrationSuccess id={registrationId} />;
}
