import axios from "axios";

export const TOKEN_STORAGE_KEY = "cc_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Attach JWT Bearer token from sessionStorage to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Convert API/network failures into clear user-friendly messages
export const getApiErrorMessage = (error) => {
  if (!error.response) {
    return "Cannot connect to the server. Please verify the backend is running on port 3000.";
  }

  const { status, data } = error.response;
  if (data && data.message) {
    return data.message;
  }

  switch (status) {
    case 400:
      return "Invalid request. Please check your input.";
    case 401:
      return "Unauthorized. Please sign in again.";
    case 403:
      return "Access denied. You do not have permission for this action.";
    case 404:
      return "The requested resource was not found.";
    case 500:
      return "Server error. Please try again later.";
    default:
      return `Request failed (${status}).`;
  }
};

// Handle expired/deleted sessions globally when a token was already attached
api.interceptors.response.use(
  (response) => {
    if (response.data?.warning) window.dispatchEvent(new CustomEvent("cc:activity-warning", { detail: response.data.warning }));
    return response;
  },
  (error) => {
    if (error.response?.data?.warning) window.dispatchEvent(new CustomEvent("cc:activity-warning", { detail: error.response.data.warning }));
    const status = error.response?.status;
    const hasToken = Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY));
    const requestUrl = error.config?.url || "";
    const isLoginRequest = requestUrl.includes("/auth/login");

    if ((status === 401 || status === 403) && hasToken && !isLoginRequest) {
      // Only force logout when the token itself is rejected (401 or expired/invalid JWT)
      const msg = String(error.response?.data?.message || "").toLowerCase();
      if (
        status === 401 ||
        msg.includes("token expired") ||
        msg.includes("invalid token")
      ) {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        window.dispatchEvent(new Event("cc:unauthorized"));
      }
    }

    error.userMessage = getApiErrorMessage(error);
    return Promise.reject(error);
  }
);

export default api;
