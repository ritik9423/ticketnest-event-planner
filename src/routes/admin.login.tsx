import { createFileRoute } from "@tanstack/react-router";
import { AdminLogin } from "@/components/eventhub/admin-login";
export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Admin sign in | TicketNest" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLogin,
});
