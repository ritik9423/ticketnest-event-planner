import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/eventhub/auth";
export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Signup | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Signup | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AuthScreen mode="signup" />;
}
