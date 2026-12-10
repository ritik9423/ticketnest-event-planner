import { api, setAccessToken, exportParticipants } from "./api";
import type { HubEvent, Ticket } from "./mock";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const registrationFormService = {
  get: (id: string) => api.get(`/events/${id}/registration-form`),
  save: (id: string, data: unknown) => api.put(`/events/${id}/registration-form`, data),
};
