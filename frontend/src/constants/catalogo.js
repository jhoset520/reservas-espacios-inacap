// Catálogo cerrado de 20 espacios (debe coincidir con CATALOGO_ESPACIOS de backend/reservas/models.py).
// El usuario nunca escribe nombre ni tarifa: los elige de esta lista.
export const CATALOGO_ESPACIOS = [
  { nombre: "Cancha 1 / Fútbol 11", tipo: "CANCHA", maxCapacidad: 40, tarifa: 40000 },
  { nombre: "Cancha 2 / Fútbol 11", tipo: "CANCHA", maxCapacidad: 40, tarifa: 40000 },
  { nombre: "Cancha 3 / Fútbol 11", tipo: "CANCHA", maxCapacidad: 40, tarifa: 40000 },
  { nombre: "Cancha 4 / Fútbol 11", tipo: "CANCHA", maxCapacidad: 40, tarifa: 40000 },
  { nombre: "Cancha 5 / Fútbol 11", tipo: "CANCHA", maxCapacidad: 40, tarifa: 40000 },

  { nombre: "Cancha 1 / Futbolito", tipo: "CANCHA", maxCapacidad: 20, tarifa: 20000 },
  { nombre: "Cancha 2 / Futbolito", tipo: "CANCHA", maxCapacidad: 20, tarifa: 20000 },
  { nombre: "Cancha 3 / Futbolito", tipo: "CANCHA", maxCapacidad: 20, tarifa: 20000 },
  { nombre: "Cancha 4 / Futbolito", tipo: "CANCHA", maxCapacidad: 20, tarifa: 20000 },
  { nombre: "Cancha 5 / Futbolito", tipo: "CANCHA", maxCapacidad: 20, tarifa: 20000 },

  { nombre: "Sala 1 / Capacidad 50", tipo: "SALA", maxCapacidad: 50, tarifa: 70000 },
  { nombre: "Sala 2 / Capacidad 50", tipo: "SALA", maxCapacidad: 50, tarifa: 70000 },
  { nombre: "Sala 3 / Capacidad 50", tipo: "SALA", maxCapacidad: 50, tarifa: 70000 },
  { nombre: "Sala 4 / Capacidad 50", tipo: "SALA", maxCapacidad: 50, tarifa: 70000 },
  { nombre: "Sala 5 / Capacidad 50", tipo: "SALA", maxCapacidad: 50, tarifa: 70000 },

  { nombre: "Sala 1 / Capacidad 100", tipo: "SALA", maxCapacidad: 100, tarifa: 120000 },
  { nombre: "Sala 2 / Capacidad 100", tipo: "SALA", maxCapacidad: 100, tarifa: 120000 },
  { nombre: "Sala 3 / Capacidad 100", tipo: "SALA", maxCapacidad: 100, tarifa: 120000 },
  { nombre: "Sala 4 / Capacidad 100", tipo: "SALA", maxCapacidad: 100, tarifa: 120000 },
  { nombre: "Sala 5 / Capacidad 100", tipo: "SALA", maxCapacidad: 100, tarifa: 120000 },
];

// Tope de espacios por tipo (10 canchas y 10 salas), igual que MAX_POR_TIPO del backend
export const MAX_POR_TIPO = 10;

// Grupos del <select> de la pestaña Espacios
export const GRUPOS_CATALOGO = [
  { label: "Canchas Fútbol 11 (Máx. 40 pers. — $40.000/h)", filtro: "Fútbol 11" },
  { label: "Canchas Futbolito (Máx. 20 pers. — $20.000/h)", filtro: "Futbolito" },
  { label: "Salas 50 personas (Máx. 50 pers. — $70.000/h)", filtro: "Capacidad 50" },
  { label: "Salas 100 personas (Máx. 100 pers. — $120.000/h)", filtro: "Capacidad 100" },
];
