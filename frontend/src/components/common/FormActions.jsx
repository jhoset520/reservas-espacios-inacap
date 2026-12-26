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
