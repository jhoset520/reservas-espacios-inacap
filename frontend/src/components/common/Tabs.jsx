// Barra de pestañas reutilizable.
// opciones = [{ id, etiqueta }]; activa = id seleccionado; onCambiar(id) al hacer clic.
export default function Tabs({ opciones, activa, onCambiar }) {
  return (
    <nav className="tabs">
      {opciones.map((op) => (
        <button
          key={op.id}
          type="button"
          className={activa === op.id ? "active" : ""}
          onClick={() => onCambiar(op.id)}
        >
          {op.etiqueta}
        </button>
      ))}
    </nav>
  );
}
