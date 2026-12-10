import { api } from "./api";

export const fileService = {
  uploadImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post<{ url: string }>("/files/upload", form);
  },
};
