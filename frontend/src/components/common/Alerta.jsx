// Mensaje de retroalimentación al usuario.
// mensaje = { tipo: "ok" | "error", texto } ; onCerrar oculta la alerta.
export default function Alerta({ mensaje, onCerrar }) {
  if (!mensaje) return null;
  return (
    <div className={`alert ${mensaje.tipo}`} role="alert">
      {mensaje.texto}
      <button type="button" className="alert-close" onClick={onCerrar} aria-label="Cerrar">
        ×
      </button>
    </div>
  );
}
