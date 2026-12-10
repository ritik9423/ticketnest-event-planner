import { api, exportParticipants } from "./api";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const registrationService = {
  publicEvents: (q?: string, category?: string) =>
    api.get("/public/events", { params: { q: q || undefined, category: category || undefined } }),
  publicEvent: (slug: string) => api.get(`/public/events/${encodeURIComponent(slug)}`),
  publicRegistration: (code: string) =>
    api.get(`/public/registrations/${encodeURIComponent(code)}`),
  uploadPublicAttachment: (slug: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post<{ url: string }>(
      `/public/events/${encodeURIComponent(slug)}/attachments`,
      form,
    );
  },
  register: (slug: string, data: unknown) =>
    api.post(`/public/events/${encodeURIComponent(slug)}/registrations`, data),
  list: (id: string) => api.get(`/events/${id}/participants`),
  listAll: () => api.get("/registrations"),
  updateStatus: (eventId: string, registrationId: string, status: string) =>
    api.put(`/events/${eventId}/participants/${registrationId}/status`, { status }),
  checkInByCode: (eventId: string, registrationCode: string) =>
    api.post(`/events/${eventId}/check-in/${encodeURIComponent(registrationCode)}`),
  exportCSV: exportParticipants,
};
