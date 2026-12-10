import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/eventhub/shell";
import { Analytics } from "@/components/eventhub/analytics";
export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Registration analytics | TicketNest" },
      { name: "description", content: "Registration analytics for your TicketNest events." },
    ],
  }),
  component: Page,
});
function Page() {
  return (
    <Shell>
      <Analytics />
    </Shell>
  );
}
