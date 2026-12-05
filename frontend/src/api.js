
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const API_ROOT = `${API_BASE_URL}/api`;

export const API_BASE = API_BASE_URL;

export function backendUrl(path = "") {
  if (!path) return API_BASE_URL;

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
