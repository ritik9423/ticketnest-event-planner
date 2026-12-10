import { api, setAccessToken, exportParticipants } from "./api";
import type { HubEvent, Ticket } from "./mock";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const eventService = {
  list: () => api.get("/events"),
  get: (id: string) => api.get(`/events/${id}`),
  create: (data: HubEvent) => api.post("/events", data),
  update: (id: string, data: HubEvent) => api.put(`/events/${id}`, data),
  remove: (id: string) => api.delete(`/events/${id}`),
  publish: (id: string) => api.post(`/events/${id}/publish`),
  unpublish: (id: string) => api.post(`/events/${id}/unpublish`),
  closeRegistration: (id: string) => api.post(`/events/${id}/close-registration`),
};
