export function hhmmToMinutos(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return null;
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  let total = h * 60 + m;
  if (total <= 120) total += 24 * 60;
  return total;
}

export function rangoReservaMinutos(fecha, horaInicio, horaFin) {
  const ini = hhmmToMinutos(horaInicio);
  const fin = hhmmToMinutos(horaFin);
  if (ini === null || fin === null) return null;
  return { fecha, ini, fin };
}

export function rangoValido(rango) {
  return Boolean(rango) && rango.ini >= 600 && rango.fin <= 1560 && rango.fin > rango.ini;
}

export function hayChoque(r1, r2) {
  if (!r1 || !r2 || r1.fecha !== r2.fecha) return false;
  return r1.ini < r2.fin && r2.ini < r1.fin;
}
