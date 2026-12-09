// Botones Guardar/Actualizar y Cancelar comunes a los tres formularios.
// editando: true si el formulario está modificando un registro existente.
export default function FormActions({ saving, editando, onCancelar }) {
  return (
    <div className="actions">
      <button type="submit" disabled={saving}>
        {saving ? "Guardando..." : editando ? "Actualizar" : "Guardar"}
      </button>
      {editando && (
        <button type="button" onClick={onCancelar}>
          Cancelar
        </button>
      )}
    </div>
  );
}
