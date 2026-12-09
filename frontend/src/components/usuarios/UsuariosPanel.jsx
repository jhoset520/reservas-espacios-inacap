import { useState } from "react";
import api from "../../api/axios";
import { formatApiError } from "../../utils/formato";
import DataTable from "../common/DataTable";
import UsuarioForm from "./UsuarioForm";

const INITIAL_USUARIO = {
  nombre: "",
  telefono: "",
  email: "",
};

// Columnas del listado de usuarios
const COLUMNAS = [
  { titulo: "Nombre", render: (u) => u.nombre },
  { titulo: "Teléfono", render: (u) => u.telefono },
  { titulo: "Correo", render: (u) => u.email || "-" },
];

// Vista de la pestaña Usuarios: maneja el CRUD contra /api/usuarios/.
// onRecargar vuelve a pedir los datos a la API; onMensaje muestra la alerta en App.
export default function UsuariosPanel({ usuarios, onRecargar, onMensaje }) {
  const [form, setForm] = useState(INITIAL_USUARIO);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const limpiarFormulario = () => {
    setEditingId(null);
    setForm(INITIAL_USUARIO);
  };

  // POST si es nuevo, PUT si se está editando
  const guardar = async (e) => {
    e.preventDefault();
    setSaving(true);
    onMensaje(null);
    try {
      if (editingId) {
        await api.put(`/usuarios/${editingId}/`, form);
        onMensaje({ tipo: "ok", texto: "Usuario actualizado." });
      } else {
        await api.post("/usuarios/", form);
        onMensaje({ tipo: "ok", texto: "Usuario creado." });
      }
      limpiarFormulario();
      await onRecargar();
    } catch (err) {
      onMensaje({ tipo: "error", texto: formatApiError(err, "Error al guardar usuario.") });
    } finally {
      setSaving(false);
    }
  };

  // Copia el usuario seleccionado al formulario para editarlo
  const editar = (u) => {
    setEditingId(u.id);
    setForm({
      nombre: u.nombre || "",
      telefono: u.telefono || "",
      email: u.email || "",
    });
  };

  // DELETE con confirmación previa
  const eliminar = async (id) => {
    if (!window.confirm("¿Eliminar este usuario?")) return;
    onMensaje(null);
    try {
      await api.delete(`/usuarios/${id}/`);
      onMensaje({ tipo: "ok", texto: "Usuario eliminado." });
      await onRecargar();
    } catch (err) {
      onMensaje({ tipo: "error", texto: formatApiError(err, "Error al eliminar usuario.") });
    }
  };

  return (
    <div className="grid">
      <UsuarioForm
        form={form}
        onChange={setForm}
        onSubmit={guardar}
        editando={Boolean(editingId)}
        saving={saving}
        onCancelar={limpiarFormulario}
      />
      <DataTable
        titulo="Listado de usuarios"
        columnas={COLUMNAS}
        filas={usuarios}
        textoVacio="Sin usuarios registrados."
        onEditar={editar}
        onEliminar={eliminar}
      />
    </div>
  );
}
