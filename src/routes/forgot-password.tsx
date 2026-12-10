import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/eventhub/auth";
export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password | TicketNest" },
      { name: "description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:title", content: "Forgot Password | TicketNest" },
      { property: "og:description", content: "Create meaningful event experiences with TicketNest." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AuthScreen mode="forgot-password" />;
}
