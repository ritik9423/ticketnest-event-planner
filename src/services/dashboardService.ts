import { api, setAccessToken, exportParticipants } from "./api";
import type { HubEvent, Ticket } from "./mock";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const dashboardService = {
  overview: () => api.get("/dashboard"),
  analytics: (id: string) => api.get(`/events/${id}/analytics`),
};
