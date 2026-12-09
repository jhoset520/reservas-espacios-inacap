// Manejo de la sesión JWT en el navegador.
// Los tokens se guardan en localStorage para que la sesión sobreviva a un F5.
// (localStorage es simple pero lo puede leer cualquier script de la página;
//  por eso el token "access" dura poco: 30 minutos.)

const CLAVE_ACCESS = "jwt_access";
const CLAVE_REFRESH = "jwt_refresh";
const CLAVE_USUARIO = "jwt_usuario";

// Nombre del evento que avisa a App que la sesión terminó (token vencido o inválido)
export const EVENTO_SESION_EXPIRADA = "sesion-expirada";

export const obtenerAccess = () => localStorage.getItem(CLAVE_ACCESS);
export const obtenerRefresh = () => localStorage.getItem(CLAVE_REFRESH);
export const obtenerUsuario = () => localStorage.getItem(CLAVE_USUARIO);
export const haySesion = () => Boolean(obtenerAccess());

// Guarda los tokens que entrega POST /api/token/
export function guardarSesion({ access, refresh }, usuario) {
  localStorage.setItem(CLAVE_ACCESS, access);
  if (refresh) localStorage.setItem(CLAVE_REFRESH, refresh);
  if (usuario) localStorage.setItem(CLAVE_USUARIO, usuario);
}

// Borra los tokens: el usuario vuelve a la pantalla de login
export function cerrarSesion() {
  localStorage.removeItem(CLAVE_ACCESS);
  localStorage.removeItem(CLAVE_REFRESH);
  localStorage.removeItem(CLAVE_USUARIO);
}
