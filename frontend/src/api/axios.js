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

// Interceptor de petición: agrega "Authorization: Bearer <token>" a cada llamada.
// Así ningún componente tiene que acordarse de enviar el token.
api.interceptors.request.use((config) => {
  const access = obtenerAccess();
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

// Interceptor de respuesta: si la API responde 401 (token vencido), pide un
// access nuevo con el refresh y repite la petición original UNA sola vez.
// Si el refresh también falla, se cierra la sesión y App muestra el login.
api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const original = error.config;
    const esLogin = original?.url?.startsWith("/token/");

    if (error.response?.status === 401 && original && !original._reintentado && !esLogin) {
      original._reintentado = true;
      const refresh = obtenerRefresh();
      if (refresh) {
        try {
          // Se usa axios "puro" para que esta llamada no pase por este mismo interceptor
          const { data } = await axios.post(`${baseURL}/token/refresh/`, { refresh });
          guardarSesion(data);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          // El refresh venció o es inválido: se sigue al cierre de sesión
        }
      }
      cerrarSesion();
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    }
    return Promise.reject(error);
  }
);

// POST /api/token/ con usuario y contraseña; devuelve { access, refresh }
export async function iniciarSesion(username, password) {
  const { data } = await api.post("/token/", { username, password });
  guardarSesion(data, username);
  return data;
}

export default api;
