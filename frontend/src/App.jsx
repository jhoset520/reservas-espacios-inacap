import { useEffect, useMemo, useState } from "react";
import api from "./api/axios";

const CATALOGO_ESPACIOS = [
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

const INITIAL_USUARIO = {
  nombre: "",
  telefono: "",
  email: "",
};

const INITIAL_ESPACIO = {
  nombre: CATALOGO_ESPACIOS[0].nombre,
  tipo: CATALOGO_ESPACIOS[0].tipo,
  capacidad: String(CATALOGO_ESPACIOS[0].maxCapacidad),
  tarifa_hora: String(CATALOGO_ESPACIOS[0].tarifa),
  activo: true,
};

const INITIAL_RESERVA = {
  usuario: "",
  espacio: "",
  fecha: "",
  hora_inicio: "10:00",
  hora_fin: "11:00",
  personas: "10",
  estado: "CONFIRMADA",
};

function formatApiError(err, fallback) {
  const data = err.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (Array.isArray(data)) return data.join(" | ");
  return Object.entries(data)
    .map(([campo, msgs]) => `${campo}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`)
    .join(" | ");
}

function hhmmToMinutos(hhmm, esMadrugada = false) {
  if (!hhmm || !hhmm.includes(":")) return null;
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  let total = h * 60 + m;
  if (esMadrugada && h <= 2) {
    total += 24 * 60;
  }
  return total;
}

function rangoReservaMinutos(fecha, horaInicio, horaFin) {
  const iniBase = hhmmToMinutos(horaInicio, false);
  const finBase = hhmmToMinutos(horaFin, false);
  if (iniBase === null || finBase === null) return null;

  const cruzaMedianoche = finBase <= iniBase;
  const ini = hhmmToMinutos(horaInicio, false);
  const fin = hhmmToMinutos(horaFin, cruzaMedianoche);
  return { fecha, ini, fin };
}

function hayChoque(r1, r2) {
  if (!r1 || !r2 || r1.fecha !== r2.fecha) return false;
  return r1.ini < r2.fin && r2.ini < r1.fin;
}

export default function App() {
  const [tab, setTab] = useState("reservas");

  const [usuarios, setUsuarios] = useState([]);
  const [espacios, setEspacios] = useState([]);
  const [reservas, setReservas] = useState([]);

  const [usuarioForm, setUsuarioForm] = useState(INITIAL_USUARIO);
  const [editingUsuarioId, setEditingUsuarioId] = useState(null);

  const [espacioForm, setEspacioForm] = useState(INITIAL_ESPACIO);
  const [editingEspacioId, setEditingEspacioId] = useState(null);

  const [reservaForm, setReservaForm] = useState(INITIAL_RESERVA);
  const [editingReservaId, setEditingReservaId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const cargarTodo = async () => {
    setLoading(true);
    try {
      const [resU, resE, resR] = await Promise.all([
        api.get("/usuarios/"),
        api.get("/espacios/"),
        api.get("/reservas/"),
      ]);
      setUsuarios(resU.data.results ?? resU.data);
      setEspacios(resE.data.results ?? resE.data);
      setReservas(resR.data.results ?? resR.data);
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto: formatApiError(err, "No se pudieron cargar los datos."),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const totalCanchas = useMemo(
    () => espacios.filter((e) => e.tipo === "CANCHA").length,
    [espacios]
  );
  const totalSalas = useMemo(
    () => espacios.filter((e) => e.tipo === "SALA").length,
    [espacios]
  );

  // Regla del item seleccionado en la pestaña Espacios
  const reglaCatalogoEspacio = useMemo(() => {
    return (
      CATALOGO_ESPACIOS.find((item) => item.nombre === espacioForm.nombre) ||
      CATALOGO_ESPACIOS[0]
    );
  }, [espacioForm.nombre]);

  // Espacio seleccionado en la pestaña Reservas
  const espacioSeleccionadoReserva = useMemo(() => {
    return espacios.find((e) => Number(e.id) === Number(reservaForm.espacio)) || null;
  }, [espacios, reservaForm.espacio]);

  const maxPersonasReserva = espacioSeleccionadoReserva
    ? Number(espacioSeleccionadoReserva.capacidad)
    : 100;

  // Cálculo automático de horas y monto total en Reservas
  const resumenPrecioReserva = useMemo(() => {
    if (!espacioSeleccionadoReserva) return null;
    const rango = rangoReservaMinutos(
      reservaForm.fecha || "2026-01-01",
      reservaForm.hora_inicio,
      reservaForm.hora_fin
    );
    if (!rango || rango.fin <= rango.ini) return null;
    const horas = (rango.fin - rango.ini) / 60;
    const tarifa = Number(espacioSeleccionadoReserva.tarifa_hora);
    return {
      horas,
      tarifa,
      total: Math.round(horas * tarifa),
    };
  }, [
    espacioSeleccionadoReserva,
    reservaForm.fecha,
    reservaForm.hora_inicio,
    reservaForm.hora_fin,
  ]);

  // Espacios ocupados en el bloque seleccionado
  const espaciosOcupadosIds = useMemo(() => {
    const rangoActual = rangoReservaMinutos(
      reservaForm.fecha,
      reservaForm.hora_inicio,
      reservaForm.hora_fin
    );
    if (!rangoActual) return new Set();

    const ocupados = new Set();
    for (const r of reservas) {
      if (editingReservaId && r.id === editingReservaId) continue;
      if (r.estado === "CANCELADA") continue;
      const rangoExistente = rangoReservaMinutos(r.fecha, r.hora_inicio, r.hora_fin);
      if (hayChoque(rangoActual, rangoExistente)) {
        ocupados.add(Number(r.espacio));
      }
    }
    return ocupados;
  }, [
    reservas,
    reservaForm.fecha,
    reservaForm.hora_inicio,
    reservaForm.hora_fin,
    editingReservaId,
  ]);

  const canchasActivas = espacios.filter((e) => e.tipo === "CANCHA" && e.activo);
  const salasActivas = espacios.filter((e) => e.tipo === "SALA" && e.activo);

  const canchasLibres = canchasActivas.filter((e) => !espaciosOcupadosIds.has(Number(e.id))).length;
  const salasLibres = salasActivas.filter((e) => !espaciosOcupadosIds.has(Number(e.id))).length;

  // --- USUARIOS ---
  const guardarUsuario = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMensaje(null);
    try {
      if (editingUsuarioId) {
        await api.put(`/usuarios/${editingUsuarioId}/`, usuarioForm);
        setMensaje({ tipo: "ok", texto: "Usuario actualizado." });
      } else {
        await api.post("/usuarios/", usuarioForm);
        setMensaje({ tipo: "ok", texto: "Usuario creado." });
      }
      setUsuarioForm(INITIAL_USUARIO);
      setEditingUsuarioId(null);
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: "error", texto: formatApiError(err, "Error al guardar usuario.") });
    } finally {
      setSaving(false);
    }
  };

  const editarUsuario = (u) => {
    setEditingUsuarioId(u.id);
    setUsuarioForm({
      nombre: u.nombre || "",
      telefono: u.telefono || "",
      email: u.email || "",
    });
  };

  const eliminarUsuario = async (id) => {
    if (!window.confirm("¿Eliminar este usuario?")) return;
    setMensaje(null);
    try {
      await api.delete(`/usuarios/${id}/`);
      setMensaje({ tipo: "ok", texto: "Usuario eliminado." });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: "error", texto: formatApiError(err, "Error al eliminar usuario.") });
    }
  };

  // --- ESPACIOS ---
  const seleccionarCatalogoEspacio = (nombreSeleccionado) => {
    const item = CATALOGO_ESPACIOS.find((c) => c.nombre === nombreSeleccionado);
    if (!item) return;
    setEspacioForm({
      ...espacioForm,
      nombre: item.nombre,
      tipo: item.tipo,
      capacidad: String(item.maxCapacidad),
      tarifa_hora: String(item.tarifa),
    });
  };

  const guardarEspacio = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMensaje(null);

    const capNum = Number(espacioForm.capacidad);
    if (capNum < 1 || capNum > reglaCatalogoEspacio.maxCapacidad) {
      setSaving(false);
      setMensaje({
        tipo: "error",
        texto: `La capacidad para ${reglaCatalogoEspacio.nombre} debe estar entre 1 y ${reglaCatalogoEspacio.maxCapacidad} personas.`,
      });
      return;
    }

    const payload = {
      nombre: reglaCatalogoEspacio.nombre,
      tipo: reglaCatalogoEspacio.tipo,
      capacidad: capNum,
      tarifa_hora: reglaCatalogoEspacio.tarifa,
      activo: Boolean(espacioForm.activo),
    };

    try {
      if (editingEspacioId) {
        await api.put(`/espacios/${editingEspacioId}/`, payload);
        setMensaje({ tipo: "ok", texto: "Espacio actualizado." });
      } else {
        await api.post("/espacios/", payload);
        setMensaje({ tipo: "ok", texto: "Espacio agregado al recinto." });
      }
      setEspacioForm(INITIAL_ESPACIO);
      setEditingEspacioId(null);
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: "error", texto: formatApiError(err, "Error al guardar espacio.") });
    } finally {
      setSaving(false);
    }
  };

  const editarEspacio = (esp) => {
    const item = CATALOGO_ESPACIOS.find((c) => c.nombre === esp.nombre);
    setEditingEspacioId(esp.id);
    setEspacioForm({
      nombre: esp.nombre || CATALOGO_ESPACIOS[0].nombre,
      tipo: item ? item.tipo : esp.tipo || "CANCHA",
      capacidad: String(esp.capacidad ?? (item ? item.maxCapacidad : 20)),
      tarifa_hora: String(item ? item.tarifa : esp.tarifa_hora ?? 20000),
      activo: Boolean(esp.activo),
    });
  };

  const eliminarEspacio = async (id) => {
    if (!window.confirm("¿Eliminar este espacio?")) return;
    setMensaje(null);
    try {
      await api.delete(`/espacios/${id}/`);
      setMensaje({ tipo: "ok", texto: "Espacio eliminado." });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: "error", texto: formatApiError(err, "Error al eliminar espacio.") });
    }
  };

  // --- RESERVAS ---
  const seleccionarEspacioReserva = (espacioId) => {
    const esp = espacios.find((e) => Number(e.id) === Number(espacioId));
    const tope = esp ? Number(esp.capacidad) : 100;
    const personasActuales = Number(reservaForm.personas) || 1;
    setReservaForm({
      ...reservaForm,
      espacio: espacioId,
      personas: String(Math.min(personasActuales, tope)),
    });
  };

  const guardarReserva = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMensaje(null);

    const cantPersonas = Number(reservaForm.personas);
    if (espacioSeleccionadoReserva && (cantPersonas < 1 || cantPersonas > maxPersonasReserva)) {
      setSaving(false);
      setMensaje({
        tipo: "error",
        texto: `El máximo permitido para ${espacioSeleccionadoReserva.nombre} es de ${maxPersonasReserva} personas.`,
      });
      return;
    }

    const payload = {
      usuario: Number(reservaForm.usuario),
      espacio: Number(reservaForm.espacio),
      fecha: reservaForm.fecha,
      hora_inicio: reservaForm.hora_inicio,
      hora_fin: reservaForm.hora_fin,
      estado: reservaForm.estado,
    };

    try {
      if (editingReservaId) {
        await api.put(`/reservas/${editingReservaId}/`, payload);
        setMensaje({ tipo: "ok", texto: "Reserva actualizada." });
      } else {
        await api.post("/reservas/", payload);
        setMensaje({ tipo: "ok", texto: "Reserva registrada." });
      }
      setReservaForm(INITIAL_RESERVA);
      setEditingReservaId(null);
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: "error", texto: formatApiError(err, "Error al guardar reserva.") });
    } finally {
      setSaving(false);
    }
  };

  const editarReserva = (r) => {
    const esp = espacios.find((e) => Number(e.id) === Number(r.espacio));
    setEditingReservaId(r.id);
    setReservaForm({
      usuario: String(r.usuario ?? ""),
      espacio: String(r.espacio ?? ""),
      fecha: r.fecha || "",
      hora_inicio: (r.hora_inicio || "").slice(0, 5),
      hora_fin: (r.hora_fin || "").slice(0, 5),
      personas: String(esp ? esp.capacidad : 10),
      estado: r.estado || "CONFIRMADA",
    });
  };

  const eliminarReserva = async (id) => {
    if (!window.confirm("¿Eliminar esta reserva?")) return;
    setMensaje(null);
    try {
      await api.delete(`/reservas/${id}/`);
      setMensaje({ tipo: "ok", texto: "Reserva eliminada." });
      await cargarTodo();
    } catch (err) {
      setMensaje({ tipo: "error", texto: formatApiError(err, "Error al eliminar reserva.") });
    }
  };

  return (
    <div className="container">
      <header className="header">
        <h1>Reservas de Canchas y Salas</h1>
        <button type="button" onClick={cargarTodo} disabled={loading}>
          {loading ? "Cargando..." : "Refrescar"}
        </button>
      </header>

      <nav className="tabs">
        <button
          type="button"
          className={tab === "reservas" ? "active" : ""}
          onClick={() => {
            setTab("reservas");
            setMensaje(null);
          }}
        >
          Reservas ({reservas.length})
        </button>
        <button
          type="button"
          className={tab === "espacios" ? "active" : ""}
          onClick={() => {
            setTab("espacios");
            setMensaje(null);
          }}
        >
          Espacios ({espacios.length}/20)
        </button>
        <button
          type="button"
          className={tab === "usuarios" ? "active" : ""}
          onClick={() => {
            setTab("usuarios");
            setMensaje(null);
          }}
        >
          Usuarios ({usuarios.length})
        </button>
      </nav>

      {mensaje && <div className={`alert ${mensaje.tipo}`}>{mensaje.texto}</div>}

      {tab === "usuarios" && (
        <div className="grid">
          <form onSubmit={guardarUsuario} className="card">
            <h2>{editingUsuarioId ? "Editar usuario" : "Nuevo usuario"}</h2>

            <label>
              Nombre
              <input
                type="text"
                value={usuarioForm.nombre}
                onChange={(e) => setUsuarioForm({ ...usuarioForm, nombre: e.target.value })}
                placeholder="Carlos Pérez"
                required
              />
            </label>

            <label>
              Teléfono
              <input
                type="text"
                value={usuarioForm.telefono}
                onChange={(e) => setUsuarioForm({ ...usuarioForm, telefono: e.target.value })}
                placeholder="+56912345678"
                required
              />
            </label>

            <label>
              Correo (opcional)
              <input
                type="email"
                value={usuarioForm.email}
                onChange={(e) => setUsuarioForm({ ...usuarioForm, email: e.target.value })}
                placeholder="carlos@correo.cl"
              />
            </label>

            <div className="actions">
              <button type="submit" disabled={saving}>
                {saving ? "Guardando..." : editingUsuarioId ? "Actualizar" : "Guardar"}
              </button>
              {editingUsuarioId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingUsuarioId(null);
                    setUsuarioForm(INITIAL_USUARIO);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="card">
            <h2>Listado de usuarios</h2>
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Teléfono</th>
                  <th>Correo</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.length === 0 ? (
                  <tr>
                    <td colSpan="4">Sin usuarios registrados.</td>
                  </tr>
                ) : (
                  usuarios.map((u) => (
                    <tr key={u.id}>
                      <td>{u.nombre}</td>
                      <td>{u.telefono}</td>
                      <td>{u.email || "-"}</td>
                      <td className="btns">
                        <button type="button" onClick={() => editarUsuario(u)}>
                          Editar
                        </button>
                        <button type="button" onClick={() => eliminarUsuario(u.id)}>
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "espacios" && (
        <div className="grid">
          <form onSubmit={guardarEspacio} className="card">
            <h2>{editingEspacioId ? "Configurar espacio" : "Habilitar espacio del catálogo"}</h2>
            <p className="hint">
              Cupo máximo: <strong>10 canchas</strong> ({totalCanchas}/10) y{" "}
              <strong>10 salas</strong> ({totalSalas}/10). Tarifas fijas automáticas.
            </p>

            <label>
              Seleccionar Cancha o Sala
              <select
                value={espacioForm.nombre}
                onChange={(e) => seleccionarCatalogoEspacio(e.target.value)}
              >
                <optgroup label="Canchas Fútbol 11 (Máx. 40 pers. — $40.000/h)">
                  {CATALOGO_ESPACIOS.filter((c) => c.nombre.includes("Fútbol 11")).map((c) => {
                    const yaExiste =
                      !editingEspacioId && espacios.some((e) => e.nombre === c.nombre);
                    return (
                      <option key={c.nombre} value={c.nombre} disabled={yaExiste}>
                        {c.nombre} {yaExiste ? "[Ya registrada]" : ""}
                      </option>
                    );
                  })}
                </optgroup>

                <optgroup label="Canchas Futbolito (Máx. 20 pers. — $20.000/h)">
                  {CATALOGO_ESPACIOS.filter((c) => c.nombre.includes("Futbolito")).map((c) => {
                    const yaExiste =
                      !editingEspacioId && espacios.some((e) => e.nombre === c.nombre);
                    return (
                      <option key={c.nombre} value={c.nombre} disabled={yaExiste}>
                        {c.nombre} {yaExiste ? "[Ya registrada]" : ""}
                      </option>
                    );
                  })}
                </optgroup>

                <optgroup label="Salas 50 personas (Máx. 50 pers. — $70.000/h)">
                  {CATALOGO_ESPACIOS.filter((c) => c.nombre.includes("Capacidad 50")).map((c) => {
                    const yaExiste =
                      !editingEspacioId && espacios.some((e) => e.nombre === c.nombre);
                    return (
                      <option key={c.nombre} value={c.nombre} disabled={yaExiste}>
                        {c.nombre} {yaExiste ? "[Ya registrada]" : ""}
                      </option>
                    );
                  })}
                </optgroup>

                <optgroup label="Salas 100 personas (Máx. 100 pers. — $120.000/h)">
                  {CATALOGO_ESPACIOS.filter((c) => c.nombre.includes("Capacidad 100")).map((c) => {
                    const yaExiste =
                      !editingEspacioId && espacios.some((e) => e.nombre === c.nombre);
                    return (
                      <option key={c.nombre} value={c.nombre} disabled={yaExiste}>
                        {c.nombre} {yaExiste ? "[Ya registrada]" : ""}
                      </option>
                    );
                  })}
                </optgroup>
              </select>
            </label>

            <div className="row">
              <label>
                Capacidad máxima (tope: {reglaCatalogoEspacio.maxCapacidad})
                <input
                  type="number"
                  min="1"
                  max={reglaCatalogoEspacio.maxCapacidad}
                  value={espacioForm.capacidad}
                  onChange={(e) => setEspacioForm({ ...espacioForm, capacidad: e.target.value })}
                  required
                />
              </label>

              <label>
                Tarifa fija por hora
                <input
                  type="text"
                  value={`$${reglaCatalogoEspacio.tarifa.toLocaleString("es-CL")} / hora`}
                  readOnly
                />
              </label>
            </div>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={espacioForm.activo}
                onChange={(e) => setEspacioForm({ ...espacioForm, activo: e.target.checked })}
              />
              Disponible / Activo
            </label>

            <div className="actions">
              <button type="submit" disabled={saving}>
                {saving ? "Guardando..." : editingEspacioId ? "Actualizar" : "Guardar"}
              </button>
              {editingEspacioId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEspacioId(null);
                    setEspacioForm(INITIAL_ESPACIO);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="card">
            <h2>Listado de espacios</h2>
            <table>
              <thead>
                <tr>
                  <th>Espacio</th>
                  <th>Tipo</th>
                  <th>Capacidad</th>
                  <th>Tarifa/h</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {espacios.length === 0 ? (
                  <tr>
                    <td colSpan="6">Sin espacios registrados.</td>
                  </tr>
                ) : (
                  espacios.map((esp) => (
                    <tr key={esp.id}>
                      <td>{esp.nombre}</td>
                      <td>{esp.tipo}</td>
                      <td>{esp.capacidad} pers.</td>
                      <td>${Number(esp.tarifa_hora).toLocaleString("es-CL")}</td>
                      <td>{esp.activo ? "Activo" : "Inactivo"}</td>
                      <td className="btns">
                        <button type="button" onClick={() => editarEspacio(esp)}>
                          Editar
                        </button>
                        <button type="button" onClick={() => eliminarEspacio(esp.id)}>
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "reservas" && (
        <div className="grid">
          <form onSubmit={guardarReserva} className="card">
            <h2>{editingReservaId ? "Editar reserva" : "Nueva reserva"}</h2>
            <p className="hint">
              Horario permitido: <strong>10:00 a 02:00 hrs</strong>. Disponibles en este bloque:{" "}
              <strong>{canchasLibres}/{canchasActivas.length} canchas</strong> y{" "}
              <strong>{salasLibres}/{salasActivas.length} salas</strong>.
            </p>

            <label>
              Usuario
              <select
                value={reservaForm.usuario}
                onChange={(e) => setReservaForm({ ...reservaForm, usuario: e.target.value })}
                required
              >
                <option value="">Selecciona usuario...</option>
                {usuarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Fecha
              <input
                type="date"
                value={reservaForm.fecha}
                onChange={(e) => setReservaForm({ ...reservaForm, fecha: e.target.value })}
                required
              />
            </label>

            <div className="row">
              <label>
                Hora inicio
                <input
                  type="time"
                  value={reservaForm.hora_inicio}
                  onChange={(e) =>
                    setReservaForm({ ...reservaForm, hora_inicio: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Hora fin
                <input
                  type="time"
                  value={reservaForm.hora_fin}
                  onChange={(e) => setReservaForm({ ...reservaForm, hora_fin: e.target.value })}
                  required
                />
              </label>
            </div>

            <label>
              Espacio disponible (Cancha / Sala)
              <select
                value={reservaForm.espacio}
                onChange={(e) => seleccionarEspacioReserva(e.target.value)}
                required
              >
                <option value="">Selecciona cancha o sala...</option>

                <optgroup label={`Canchas disponibles (${canchasLibres} de ${canchasActivas.length})`}>
                  {espacios
                    .filter((esp) => esp.tipo === "CANCHA")
                    .map((esp) => {
                      const ocupado = espaciosOcupadosIds.has(Number(esp.id));
                      const noDisponible = !esp.activo || ocupado;
                      return (
                        <option key={esp.id} value={esp.id} disabled={noDisponible}>
                          {esp.nombre} (máx. {esp.capacidad} pers.) — $
                          {Number(esp.tarifa_hora).toLocaleString("es-CL")}/h
                          {!esp.activo ? " [Inactiva]" : ocupado ? " [Ocupada en este horario]" : ""}
                        </option>
                      );
                    })}
                </optgroup>

                <optgroup label={`Salas disponibles (${salasLibres} de ${salasActivas.length})`}>
                  {espacios
                    .filter((esp) => esp.tipo === "SALA")
                    .map((esp) => {
                      const ocupado = espaciosOcupadosIds.has(Number(esp.id));
                      const noDisponible = !esp.activo || ocupado;
                      return (
                        <option key={esp.id} value={esp.id} disabled={noDisponible}>
                          {esp.nombre} (máx. {esp.capacidad} pers.) — $
                          {Number(esp.tarifa_hora).toLocaleString("es-CL")}/h
                          {!esp.activo ? " [Inactiva]" : ocupado ? " [Ocupada en este horario]" : ""}
                        </option>
                      );
                    })}
                </optgroup>
              </select>
            </label>

            <div className="row">
              <label>
                Cantidad de personas{" "}
                {espacioSeleccionadoReserva ? `(máx. ${maxPersonasReserva})` : ""}
                <input
                  type="number"
                  min="1"
                  max={maxPersonasReserva}
                  value={reservaForm.personas}
                  onChange={(e) => setReservaForm({ ...reservaForm, personas: e.target.value })}
                  required
                />
              </label>

              <label>
                Tarifa automática
                <input
                  type="text"
                  value={
                    resumenPrecioReserva
                      ? `$${resumenPrecioReserva.total.toLocaleString("es-CL")} (${resumenPrecioReserva.horas}h × $${resumenPrecioReserva.tarifa.toLocaleString("es-CL")})`
                      : espacioSeleccionadoReserva
                      ? `$${Number(espacioSeleccionadoReserva.tarifa_hora).toLocaleString("es-CL")} / hora`
                      : "Selecciona un espacio"
                  }
                  readOnly
                />
              </label>
            </div>

            <label>
              Estado
              <select
                value={reservaForm.estado}
                onChange={(e) => setReservaForm({ ...reservaForm, estado: e.target.value })}
              >
                <option value="CONFIRMADA">Confirmada</option>
                <option value="COMPLETADA">Completada</option>
                <option value="CANCELADA">Cancelada</option>
              </select>
            </label>

            <div className="actions">
              <button type="submit" disabled={saving}>
                {saving ? "Guardando..." : editingReservaId ? "Actualizar" : "Guardar"}
              </button>
              {editingReservaId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingReservaId(null);
                    setReservaForm(INITIAL_RESERVA);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="card">
            <h2>Listado de reservas</h2>
            <table>
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Espacio</th>
                  <th>Fecha</th>
                  <th>Horario</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {reservas.length === 0 ? (
                  <tr>
                    <td colSpan="6">Sin reservas registradas.</td>
                  </tr>
                ) : (
                  reservas.map((r) => (
                    <tr key={r.id}>
                      <td>{r.usuario_nombre || r.usuario}</td>
                      <td>{r.espacio_nombre || r.espacio}</td>
                      <td>{r.fecha}</td>
                      <td>
                        {(r.hora_inicio || "").slice(0, 5)} - {(r.hora_fin || "").slice(0, 5)}
                      </td>
                      <td>{r.estado}</td>
                      <td className="btns">
                        <button type="button" onClick={() => editarReserva(r)}>
                          Editar
                        </button>
                        <button type="button" onClick={() => eliminarReserva(r.id)}>
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}