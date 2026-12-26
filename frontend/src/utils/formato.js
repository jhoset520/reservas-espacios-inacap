const ETIQUETAS_CAMPOS = {
  non_field_errors: "",
  nombre: "Nombre",
  telefono: "Teléfono",
  email: "Correo",
  capacidad: "Capacidad",
  cantidad_personas: "Cantidad de personas",
  usuario: "Usuario",
  espacio: "Espacio",
  fecha: "Fecha",
  hora_inicio: "Hora inicio",
  hora_fin: "Hora fin",
  estado: "Estado",
};

export const clp = (n) => `$${Number(n).toLocaleString("es-CL")}`;

export function formatApiError(err, fallback) {
  if (err.request && !err.response) {
    return "No se pudo conectar con la API. Verifica tu conexión o espera a que el servidor en Render despierte (~30 s) y presiona Refrescar.";
  }
  const data = err.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return err.response.status >= 500 ? fallback : data;
  if (data.detail) return data.detail;
  if (Array.isArray(data)) return data.join(" | ");
  return Object.entries(data)
    .map(([campo, msgs]) => {
      const texto = Array.isArray(msgs) ? msgs.join(", ") : String(msgs);
      const etiqueta = ETIQUETAS_CAMPOS[campo] ?? campo;
      return etiqueta ? `${etiqueta}: ${texto}` : texto;
    })
    .join(" | ");
}
