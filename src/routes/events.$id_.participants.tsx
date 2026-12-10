import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { Participants } from "@/components/eventhub/participants";
export const Route = createFileRoute("/events/$id_/participants")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; ticket?: string; status?: string; date?: string; page?: number } => ({
    q: typeof s["q"] === "string" ? s["q"] : "",
    ticket: typeof s["ticket"] === "string" ? s["ticket"] : "",
    status: typeof s["status"] === "string" ? s["status"] : "",
    date: typeof s["date"] === "string" ? s["date"] : "",
    page: typeof s["page"] === "number" ? s["page"] : 1,
  }),
  head: () => ({
    meta: [
      { title: "Participants | TicketNest" },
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
  const { id } = Route.useParams();
  return (
    <Shell>
      <Participants
        id={id}
        filters={filters}
        onFilter={(next) => {
          void navigate({ search: next });
        }}
      />
    </Shell>
  );
}
