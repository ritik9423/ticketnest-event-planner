import { api, setAccessToken, exportParticipants } from "./api";
import type { HubEvent, Ticket } from "./mock";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const ticketService = {
  list: (id: string) => api.get(`/events/${id}/tickets`),
  create: (id: string, data: Ticket) => api.post(`/events/${id}/tickets`, data),
  update: (id: string, ticketId: string, data: Ticket) =>
    api.put(`/events/${id}/tickets/${ticketId}`, data),
  remove: (id: string, ticketId: string) => api.delete(`/events/${id}/tickets/${ticketId}`),
  availability: (id: string) => api.get(`/events/${id}/availability`),
};
