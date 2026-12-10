import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { EventsPage } from "@/components/eventhub/events";
export const Route = createFileRoute("/events/")({
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    q?: string;
    status?: string;
    category?: string;
    sort?: string;
    view?: string;
    page?: number;
  } => ({
    q: typeof s["q"] === "string" ? s["q"] : "",
    status: typeof s["status"] === "string" ? s["status"] : "",
    category: typeof s["category"] === "string" ? s["category"] : "",
    sort: typeof s["sort"] === "string" ? s["sort"] : "",
    view: typeof s["view"] === "string" ? s["view"] : "",
    page: typeof s["page"] === "number" ? s["page"] : 1,
  }),
  head: () => ({
    meta: [
      { title: "My events | TicketNest" },
      { name: "description", content: "Manage your TicketNest community and events." },
      { property: "og:title", content: "TicketNest workspace" },
      { property: "og:description", content: "Manage your community and events." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <Shell>
      <EventsPage
        filters={filters}
        onFilter={(next) => {
          void navigate({ search: next });
        }}
      />
    </Shell>
  );
}
