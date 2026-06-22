import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",  
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor simple - solo redirige a login si hay 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Solo redirigir si no estamos ya en login
      if (!window.location.pathname.includes('/login')) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;