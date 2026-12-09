import axios from "axios";
import { tokenStorage } from "../utils/tokenStorage";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const api = axios.create({ baseURL: API_BASE_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 while we hold a token means it expired or is invalid: sign the user out everywhere.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && tokenStorage.get()) {
      tokenStorage.clear();
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(err);
  }
);

export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (!err.response) return `Can't reach the server. Make sure the backend is running at ${API_BASE_URL}.`;
  const detail = err.response.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail.map((d) => `${(d.loc || []).slice(1).join(" ")}: ${d.msg}`).join(" · ");
  }
  return fallback;
}

export const uploadFile = (docType, file) => {
  const form = new FormData();
  form.append("doc_type", docType);
  form.append("file", file);
  return api.post("/files", form).then((r) => r.data);
};

// Files need the auth header, so <img src> can't load them directly: fetch as a blob instead
export const fetchBlob = (docId) => api.get(`/files/${docId}`, { responseType: "blob" }).then((r) => r.data);

export default api;
