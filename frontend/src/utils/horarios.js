// Utilidades de horario: replican la lógica de _rango_minutos() del backend
// para validar y detectar choques en el cliente antes de llamar a la API.

// "HH:MM" -> minutos desde las 00:00 del día de la reserva.
// De 00:00 a 02:00 es madrugada de la misma jornada, por eso se suman 24 h
// (ej. 00:30 -> 1470, 02:00 -> 1560).
export function hhmmToMinutos(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return null;
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  let total = h * 60 + m;
  if (total <= 120) total += 24 * 60;
  return total;
}

// Rango de una reserva en minutos (la jornada válida es 600 -> 1560)
export function rangoReservaMinutos(fecha, horaInicio, horaFin) {
  const ini = hhmmToMinutos(horaInicio);
  const fin = hhmmToMinutos(horaFin);
  if (ini === null || fin === null) return null;
  return { fecha, ini, fin };
}

// true si el rango está dentro de 10:00 - 02:00 y la hora fin es posterior al inicio
export function rangoValido(rango) {
  return Boolean(rango) && rango.ini >= 600 && rango.fin <= 1560 && rango.fin > rango.ini;
}

// Dos reservas chocan si son el mismo día y sus intervalos se solapan
export function hayChoque(r1, r2) {
  if (!r1 || !r2 || r1.fecha !== r2.fecha) return false;
  return r1.ini < r2.fin && r2.ini < r1.fin;
}
