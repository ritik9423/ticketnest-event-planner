import { api, setAccessToken, exportParticipants } from "./api";
import type { HubEvent, Ticket } from "./mock";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const adminService = {
  organizations: () => api.get("/admin/organizations"),
  events: () => api.get("/admin/events"),
  registrations: () => api.get("/admin/registrations"),
  setOrganizationActive: (id: string, active: boolean) =>
    api.put(`/admin/organizations/${id}/status`, { active }),
  takeDown: (id: string) => api.post(`/admin/events/${id}/take-down`),
};
