import { useMemo, useState } from "react";
import api from "../../api/axios";
import { CATALOGO_ESPACIOS, MAX_POR_TIPO } from "../../constants/catalogo";
import { clp, formatApiError } from "../../utils/formato";
import DataTable from "../common/DataTable";
import EspacioForm from "./EspacioForm";

const INITIAL_ESPACIO = {
  nombre: CATALOGO_ESPACIOS[0].nombre,
  tipo: CATALOGO_ESPACIOS[0].tipo,
  capacidad: String(CATALOGO_ESPACIOS[0].maxCapacidad),
  tarifa_hora: String(CATALOGO_ESPACIOS[0].tarifa),
  activo: true,
};

// Columnas del listado de espacios
const COLUMNAS = [
  { titulo: "Espacio", render: (esp) => esp.nombre },
  { titulo: "Tipo", render: (esp) => esp.tipo },
  { titulo: "Capacidad", render: (esp) => `${esp.capacidad} pers.` },
  { titulo: "Tarifa/h", render: (esp) => clp(esp.tarifa_hora) },
  { titulo: "Estado", render: (esp) => (esp.activo ? "Activo" : "Inactivo") },
];

// Vista de la pestaña Espacios: CRUD contra /api/espacios/ respetando el catálogo de 20 espacios.
export default function EspaciosPanel({ espacios, onRecargar, onMensaje }) {
  const [form, setForm] = useState(INITIAL_ESPACIO);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Conteo de espacios registrados por tipo (para el tope de 10)
  const totalCanchas = useMemo(() => espacios.filter((e) => e.tipo === "CANCHA").length, [espacios]);
  const totalSalas = useMemo(() => espacios.filter((e) => e.tipo === "SALA").length, [espacios]);

  // Regla del ítem del catálogo seleccionado en el formulario
  const regla = useMemo(
    () => CATALOGO_ESPACIOS.find((item) => item.nombre === form.nombre) || CATALOGO_ESPACIOS[0],
    [form.nombre]
  );

  const limpiarFormulario = () => {
    setEditingId(null);
    setForm(INITIAL_ESPACIO);
  };

  // Una opción del catálogo se deshabilita si ya está registrada (salvo el espacio
  // que se edita) o si su tipo ya alcanzó el tope de 10.
  const estadoOpcion = (item) => {
    const registrado = espacios.find((e) => e.nombre === item.nombre);
    if (registrado && Number(registrado.id) !== Number(editingId)) {
      return { disabled: true, nota: " [Ya registrada]" };
    }
    const espacioEditado = espacios.find((e) => Number(e.id) === Number(editingId));
    const mismoTipoQueEditado = espacioEditado && espacioEditado.tipo === item.tipo;
    const totalTipo = item.tipo === "CANCHA" ? totalCanchas : totalSalas;
    if (!registrado && !mismoTipoQueEditado && totalTipo >= MAX_POR_TIPO) {
      return { disabled: true, nota: ` [Tope de ${MAX_POR_TIPO} ${item.tipo === "CANCHA" ? "canchas" : "salas"}]` };
    }
    return { disabled: false, nota: "" };
  };

  // Al elegir un ítem del catálogo se asignan solos tipo, tarifa y tope de capacidad
  const seleccionarCatalogo = (nombreSeleccionado) => {
    const item = CATALOGO_ESPACIOS.find((c) => c.nombre === nombreSeleccionado);
    if (!item) return;
    setForm({
      ...form,
      nombre: item.nombre,
      tipo: item.tipo,
      capacidad: String(item.maxCapacidad),
      tarifa_hora: String(item.tarifa),
    });
  };

  // Valida en el cliente y luego hace POST (nuevo) o PUT (edición)
  const guardar = async (e) => {
    e.preventDefault();
    setSaving(true);
    onMensaje(null);

    if (!editingId && estadoOpcion(regla).disabled) {
      setSaving(false);
      onMensaje({ tipo: "error", texto: `${regla.nombre} no se puede habilitar: ya existe o se alcanzó el tope de su tipo.` });
      return;
    }

    const capNum = Number(form.capacidad);
    if (!Number.isInteger(capNum) || capNum < 1 || capNum > regla.maxCapacidad) {
      setSaving(false);
      onMensaje({
        tipo: "error",
        texto: `La capacidad para ${regla.nombre} debe estar entre 1 y ${regla.maxCapacidad} personas.`,
      });
      return;
    }

    // Tipo y tarifa salen del catálogo, no de lo que escriba el usuario
    const payload = {
      nombre: regla.nombre,
      tipo: regla.tipo,
      capacidad: capNum,
      tarifa_hora: regla.tarifa,
      activo: Boolean(form.activo),
    };

    try {
      if (editingId) {
        await api.put(`/espacios/${editingId}/`, payload);
        onMensaje({ tipo: "ok", texto: "Espacio actualizado." });
      } else {
        await api.post("/espacios/", payload);
        onMensaje({ tipo: "ok", texto: "Espacio agregado al recinto." });
      }
      setEditingId(null);
      await onRecargar();
      setForm(INITIAL_ESPACIO);
    } catch (err) {
      onMensaje({ tipo: "error", texto: formatApiError(err, "Error al guardar espacio.") });
    } finally {
      setSaving(false);
    }
  };

  // Carga el espacio seleccionado en el formulario
  const editar = (esp) => {
    const item = CATALOGO_ESPACIOS.find((c) => c.nombre === esp.nombre);
    setEditingId(esp.id);
    setForm({
      nombre: esp.nombre || CATALOGO_ESPACIOS[0].nombre,
      tipo: item ? item.tipo : esp.tipo || "CANCHA",
      capacidad: String(esp.capacidad ?? (item ? item.maxCapacidad : 20)),
      tarifa_hora: String(item ? item.tarifa : esp.tarifa_hora ?? 20000),
      activo: Boolean(esp.activo),
    });
  };

  // DELETE con confirmación previa
  const eliminar = async (id) => {
    if (!window.confirm("¿Eliminar este espacio?")) return;
    onMensaje(null);
    try {
      await api.delete(`/espacios/${id}/`);
      onMensaje({ tipo: "ok", texto: "Espacio eliminado." });
      await onRecargar();
    } catch (err) {
      onMensaje({ tipo: "error", texto: formatApiError(err, "Error al eliminar espacio.") });
    }
  };

  return (
    <div className="grid">
      <EspacioForm
        form={form}
        onChange={setForm}
        onSeleccionarCatalogo={seleccionarCatalogo}
        onSubmit={guardar}
        regla={regla}
        estadoOpcion={estadoOpcion}
        totalCanchas={totalCanchas}
        totalSalas={totalSalas}
        editando={Boolean(editingId)}
        saving={saving}
        onCancelar={limpiarFormulario}
      />
      <DataTable
        titulo="Listado de espacios"
        columnas={COLUMNAS}
        filas={espacios}
        textoVacio="Sin espacios registrados."
        onEditar={editar}
        onEliminar={eliminar}
      />
    </div>
  );
}
