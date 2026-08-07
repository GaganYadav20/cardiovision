import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
const AI_URL = process.env.NEXT_PUBLIC_AI_URL || "/ai";

export const apiClient = axios.create({
  baseURL: API_URL,
});

export const aiClient = axios.create({
  baseURL: AI_URL,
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

apiClient.interceptors.request.use(interceptor);
aiClient.interceptors.request.use(interceptor);

