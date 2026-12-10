import { api } from "./api";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const organizationService = {
  get: () => api.get("/organization"),
  update: (data: unknown) => api.put("/organization", data),
  changePassword: (data: unknown) => api.put("/organization/password", data),
  listMembers: () => api.get("/organization/members"),
  addMember: (data: { fullName: string; email: string; password: string; role: string }) =>
    api.post("/organization/members", data),
  removeMember: (memberId: string) => api.delete(`/organization/members/${memberId}`),
};
