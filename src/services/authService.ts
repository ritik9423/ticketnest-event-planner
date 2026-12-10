import { api, setAccessToken, setStoredSessionRole } from "./api";
// Proposed Spring Boot endpoint contract; never used as a silent mock fallback.
export const authService = {
  login: (data: { email: string; password: string }) => api.post("/auth/login", data),
  adminLogin: (data: { email: string; password: string }) => api.post("/admin/auth/login", data),
  signup: (data: FormData) => api.post("/auth/signup", data),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  resetPassword: (data: { token: string; password: string }) => api.post("/auth/reset-password", data),
  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setAccessToken(null);
      setStoredSessionRole(null);
    }
  },
};
