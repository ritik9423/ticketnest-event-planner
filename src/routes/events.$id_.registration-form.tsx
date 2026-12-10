import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { FormBuilder } from "@/components/eventhub/builders";
export const Route = createFileRoute("/events/$id_/registration-form")({
  head: () => ({
    meta: [
      { title: "Registration form builder | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Registration form builder | TicketNest" },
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
      <FormBuilder key={id} id={id} />
    </Shell>
  );
}
