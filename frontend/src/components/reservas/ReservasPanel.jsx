import { useMemo, useState } from "react";
import api from "../../api/axios";
import { formatApiError } from "../../utils/formato";
import { hayChoque, rangoReservaMinutos, rangoValido } from "../../utils/horarios";
import DataTable from "../common/DataTable";
import ReservaForm from "./ReservaForm";

const INITIAL_RESERVA = {
  usuario: "",
  espacio: "",
  fecha: "",
  hora_inicio: "10:00",
  hora_fin: "11:00",
  personas: "10",
  estado: "CONFIRMADA",
};

// Columnas del listado; usuario_nombre y espacio_nombre vienen del serializer
const COLUMNAS = [
  { titulo: "Usuario", render: (r) => r.usuario_nombre || r.usuario },
  { titulo: "Espacio", render: (r) => r.espacio_nombre || r.espacio },
  { titulo: "Fecha", render: (r) => r.fecha },
  {
    titulo: "Horario",
    render: (r) => `${(r.hora_inicio || "").slice(0, 5)} - ${(r.hora_fin || "").slice(0, 5)}`,
  },
  { titulo: "Estado", render: (r) => r.estado },
];

// Vista de la pestaña Reservas: CRUD contra /api/reservas/ con cálculo de
// disponibilidad, tope de personas y monto antes de enviar a la API.
export default function ReservasPanel({ usuarios, espacios, reservas, onRecargar, onMensaje }) {
  const [form, setForm] = useState(INITIAL_RESERVA);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Espacio elegido en el formulario (o null)
  const espacioSeleccionado = useMemo(
    () => espacios.find((e) => Number(e.id) === Number(form.espacio)) || null,
    [espacios, form.espacio]
  );

  // El tope de personas es la capacidad del espacio elegido
  const maxPersonas = espacioSeleccionado ? Number(espacioSeleccionado.capacidad) : 100;

  // Cálculo automático de horas y monto total
  const resumenPrecio = useMemo(() => {
    if (!espacioSeleccionado) return null;
    const rango = rangoReservaMinutos(form.fecha || "2026-01-01", form.hora_inicio, form.hora_fin);
    if (!rangoValido(rango)) return null;
    const horas = (rango.fin - rango.ini) / 60;
    const tarifa = Number(espacioSeleccionado.tarifa_hora);
    return { horas, tarifa, total: Math.round(horas * tarifa) };
  }, [espacioSeleccionado, form.fecha, form.hora_inicio, form.hora_fin]);

  // IDs de espacios ocupados en el bloque elegido (las canceladas no ocupan;
  // se ignora la propia reserva cuando se está editando)
  const ocupadosIds = useMemo(() => {
    const rangoActual = rangoReservaMinutos(form.fecha, form.hora_inicio, form.hora_fin);
    if (!rangoValido(rangoActual)) return new Set();

    const ocupados = new Set();
    for (const r of reservas) {
      if (editingId && r.id === editingId) continue;
      if (r.estado === "CANCELADA") continue;
      const rangoExistente = rangoReservaMinutos(r.fecha, r.hora_inicio, r.hora_fin);
      if (hayChoque(rangoActual, rangoExistente)) ocupados.add(Number(r.espacio));
    }
    return ocupados;
  }, [reservas, form.fecha, form.hora_inicio, form.hora_fin, editingId]);

  // Disponibilidad del bloque elegido: espacios activos del tipo que no estén ocupados
  const canchasActivas = espacios.filter((e) => e.tipo === "CANCHA" && e.activo);
  const salasActivas = espacios.filter((e) => e.tipo === "SALA" && e.activo);
  const disponibilidad = {
    canchasActivas: canchasActivas.length,
    salasActivas: salasActivas.length,
    canchasLibres: canchasActivas.filter((e) => !ocupadosIds.has(Number(e.id))).length,
    salasLibres: salasActivas.filter((e) => !ocupadosIds.has(Number(e.id))).length,
  };

  const limpiarFormulario = () => {
    setEditingId(null);
    setForm(INITIAL_RESERVA);
  };

  // Al cambiar de espacio, la cantidad de personas se ajusta al nuevo tope
  const seleccionarEspacio = (espacioId) => {
    const esp = espacios.find((e) => Number(e.id) === Number(espacioId));
    const tope = esp ? Number(esp.capacidad) : 100;
    const personasActuales = Number(form.personas) || 1;
    setForm({ ...form, espacio: espacioId, personas: String(Math.min(personasActuales, tope)) });
  };

  // Valida en el cliente (el backend vuelve a validar todo y responde 400 si falla)
  // y luego hace POST (nueva) o PUT (edición)
  const guardar = async (e) => {
    e.preventDefault();
    setSaving(true);
    onMensaje(null);

    const rango = rangoReservaMinutos(form.fecha, form.hora_inicio, form.hora_fin);
    if (!rangoValido(rango)) {
      setSaving(false);
      onMensaje({
        tipo: "error",
        texto: "Horario inválido: debe estar entre 10:00 y 02:00 hrs y la hora fin debe ser posterior al inicio.",
      });
      return;
    }

    const cantPersonas = Number(form.personas);
    if (
      espacioSeleccionado &&
      (!Number.isInteger(cantPersonas) || cantPersonas < 1 || cantPersonas > maxPersonas)
    ) {
      setSaving(false);
      onMensaje({
        tipo: "error",
        texto: `El máximo permitido para ${espacioSeleccionado.nombre} es de ${maxPersonas} personas.`,
      });
      return;
    }

    const payload = {
      usuario: Number(form.usuario),
      espacio: Number(form.espacio),
      fecha: form.fecha,
      hora_inicio: form.hora_inicio,
      hora_fin: form.hora_fin,
      cantidad_personas: cantPersonas,
      estado: form.estado,
    };

    try {
      if (editingId) {
        await api.put(`/reservas/${editingId}/`, payload);
        onMensaje({ tipo: "ok", texto: "Reserva actualizada." });
      } else {
        await api.post("/reservas/", payload);
        onMensaje({ tipo: "ok", texto: "Reserva registrada." });
      }
      limpiarFormulario();
      await onRecargar();
    } catch (err) {
      onMensaje({ tipo: "error", texto: formatApiError(err, "Error al guardar reserva.") });
    } finally {
      setSaving(false);
    }
  };

  // Carga la reserva seleccionada en el formulario (horas recortadas a HH:MM)
  const editar = (r) => {
    const esp = espacios.find((e) => Number(e.id) === Number(r.espacio));
    setEditingId(r.id);
    setForm({
      usuario: String(r.usuario ?? ""),
      espacio: String(r.espacio ?? ""),
      fecha: r.fecha || "",
      hora_inicio: (r.hora_inicio || "").slice(0, 5),
      hora_fin: (r.hora_fin || "").slice(0, 5),
      personas: String(r.cantidad_personas ?? (esp ? esp.capacidad : 1)),
      estado: r.estado || "CONFIRMADA",
    });
  };

  // DELETE con confirmación previa
  const eliminar = async (id) => {
    if (!window.confirm("¿Eliminar esta reserva?")) return;
    onMensaje(null);
    try {
      await api.delete(`/reservas/${id}/`);
      onMensaje({ tipo: "ok", texto: "Reserva eliminada." });
      await onRecargar();
    } catch (err) {
      onMensaje({ tipo: "error", texto: formatApiError(err, "Error al eliminar reserva.") });
    }
  };

  return (
    <div className="grid">
      <ReservaForm
        form={form}
        onChange={setForm}
        onSeleccionarEspacio={seleccionarEspacio}
        onSubmit={guardar}
        usuarios={usuarios}
        espacios={espacios}
        ocupadosIds={ocupadosIds}
        disponibilidad={disponibilidad}
        espacioSeleccionado={espacioSeleccionado}
        maxPersonas={maxPersonas}
        resumenPrecio={resumenPrecio}
        editando={Boolean(editingId)}
        saving={saving}
        onCancelar={limpiarFormulario}
      />
      <DataTable
        titulo="Listado de reservas"
        columnas={COLUMNAS}
        filas={reservas}
        textoVacio="Sin reservas registradas."
        onEditar={editar}
        onEliminar={eliminar}
      />
    </div>
  );
}
