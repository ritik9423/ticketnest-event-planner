import { api, setAccessToken, exportParticipants } from "./api";
import type { HubEvent, Ticket } from "./mock";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const landingPageService = {
  get: (id: string) => api.get(`/events/${id}/landing-page`),
  save: (id: string, data: unknown) => api.put(`/events/${id}/landing-page`, data),
};
