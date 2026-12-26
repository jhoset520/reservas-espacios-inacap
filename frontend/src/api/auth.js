const CLAVE_ACCESS = "jwt_access";
const CLAVE_REFRESH = "jwt_refresh";
const CLAVE_USUARIO = "jwt_usuario";

export const EVENTO_SESION_EXPIRADA = "sesion-expirada";

export const obtenerAccess = () => localStorage.getItem(CLAVE_ACCESS);
export const obtenerRefresh = () => localStorage.getItem(CLAVE_REFRESH);
export const obtenerUsuario = () => localStorage.getItem(CLAVE_USUARIO);
export const haySesion = () => Boolean(obtenerAccess());

export function guardarSesion({ access, refresh }, usuario) {
  localStorage.setItem(CLAVE_ACCESS, access);
  if (refresh) localStorage.setItem(CLAVE_REFRESH, refresh);
  if (usuario) localStorage.setItem(CLAVE_USUARIO, usuario);
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE_ACCESS);
  localStorage.removeItem(CLAVE_REFRESH);
  localStorage.removeItem(CLAVE_USUARIO);
}
