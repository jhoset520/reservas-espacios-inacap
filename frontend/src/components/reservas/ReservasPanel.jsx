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

export default function ReservasPanel({ usuarios, espacios, reservas, onRecargar, onMensaje }) {
  const [form, setForm] = useState(INITIAL_RESERVA);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const espacioSeleccionado = useMemo(
    () => espacios.find((e) => Number(e.id) === Number(form.espacio)) || null,
    [espacios, form.espacio]
  );

  const maxPersonas = espacioSeleccionado ? Number(espacioSeleccionado.capacidad) : 100;

  const resumenPrecio = useMemo(() => {
    if (!espacioSeleccionado) return null;
    const rango = rangoReservaMinutos(form.fecha || "2026-01-01", form.hora_inicio, form.hora_fin);
    if (!rangoValido(rango)) return null;
    const horas = (rango.fin - rango.ini) / 60;
    const tarifa = Number(espacioSeleccionado.tarifa_hora);
    return { horas, tarifa, total: Math.round(horas * tarifa) };
  }, [espacioSeleccionado, form.fecha, form.hora_inicio, form.hora_fin]);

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

  const seleccionarEspacio = (espacioId) => {
    const esp = espacios.find((e) => Number(e.id) === Number(espacioId));
    const tope = esp ? Number(esp.capacidad) : 100;
    const personasActuales = Number(form.personas) || 1;
    setForm({ ...form, espacio: espacioId, personas: String(Math.min(personasActuales, tope)) });
  };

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
