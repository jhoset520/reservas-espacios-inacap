import FormActions from "../common/FormActions";

export default function UsuarioForm({ form, onChange, onSubmit, editando, saving, onCancelar }) {
  const cambiar = (campo) => (e) => onChange({ ...form, [campo]: e.target.value });

  return (
    <form onSubmit={onSubmit} className="card">
      <h2>{editando ? "Editar usuario" : "Nuevo usuario"}</h2>

      <label>
        Nombre
        <input
          type="text"
          value={form.nombre}
          onChange={cambiar("nombre")}
          placeholder="Carlos Pérez"
          required
        />
      </label>

      <label>
        Teléfono
        <input
          type="text"
          value={form.telefono}
          onChange={cambiar("telefono")}
          placeholder="+56912345678"
          required
        />
      </label>

      <label>
        Correo (opcional)
        <input
          type="email"
          value={form.email}
          onChange={cambiar("email")}
          placeholder="carlos@correo.cl"
        />
      </label>

      <FormActions saving={saving} editando={editando} onCancelar={onCancelar} />
    </form>
  );
}
