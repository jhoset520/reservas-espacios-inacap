import axios from "axios";
import {
  EVENTO_SESION_EXPIRADA,
  cerrarSesion,
  guardarSesion,
  obtenerAccess,
  obtenerRefresh,
} from "./auth";

const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const access = obtenerAccess();
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const original = error.config;
    const esLogin = original?.url?.startsWith("/token/");

    if (error.response?.status === 401 && original && !original._reintentado && !esLogin) {
      original._reintentado = true;
      const refresh = obtenerRefresh();
      if (refresh) {
        const data = await axios
          .post(`${baseURL}/token/refresh/`, { refresh })
          .then((res) => res.data)
          .catch(() => null);
        if (data) {
          guardarSesion(data);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        }
      }
      cerrarSesion();
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    }
    return Promise.reject(error);
  }
);

export async function iniciarSesion(username, password) {
  const { data } = await api.post("/token/", { username, password });
  guardarSesion(data, username);
  return data;
}

export default api;
