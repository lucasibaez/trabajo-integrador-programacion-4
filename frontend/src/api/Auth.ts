import { api } from "./Axios";

export const loginRequest = async (email: string, password: string) => {
  const res = await api.post("/auth/login", { email, password });
  console.log("Respuesta de /auth/login:", res.data);
  return res.data;
};

export const getMe = async () => {
  const res = await api.get("/auth/me");
  console.log("Respuesta de /auth/me:", res.data);
  return res.data;
};

export const logoutRequest = async () => {
  const res = await api.post("/auth/logout");
  return res.data;
};