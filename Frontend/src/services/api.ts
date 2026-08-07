/**
 * services/api.ts
 * ---------------
 * Sets up the main Axios HTTP client used to talk to the backend API.
 *
 * What this file does:
 *  1. Creates an `api` instance pointing at the backend base URL
 *  2. Also exports an `aiApi` instance for the separate AI microservice
 *
 * Every API call in the app imports `api` from this file, so the base URL
 * configuration lives in one place and doesn't need to be repeated everywhere.
 */

import axios from "axios";

// ── Main API client (Spring Boot backend) ──────────────────────────────────────
const api = axios.create({
  // Base URL comes from the .env file; falls back to "/api" for local proxy
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

const interceptor = (config: any) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
};

api.interceptors.request.use(interceptor);

export default api;

// ── AI Service client (Python FastAPI microservice) ────────────────────────────
// A separate Axios instance pointing at the AI service URL.
// Used for endpoints like /ai/predict, /ai/explain, etc.
export const aiApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_AI_URL || "/ai",
  headers: { "Content-Type": "application/json" },
});

aiApi.interceptors.request.use(interceptor);
