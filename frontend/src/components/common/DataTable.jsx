export default function DataTable({ titulo, columnas, filas, textoVacio, onEditar, onEliminar }) {
  return (
    <div className="card">
      <h2>{titulo}</h2>
      <table>
        <thead>
          <tr>
            {columnas.map((col) => (
              <th key={col.titulo}>{col.titulo}</th>
            ))}
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length + 1}>{textoVacio}</td>
            </tr>
          ) : (
            filas.map((fila) => (
              <tr key={fila.id}>
                {columnas.map((col) => (
                  <td key={col.titulo}>{col.render(fila)}</td>
                ))}
                <td className="btns">
                  <button type="button" onClick={() => onEditar(fila)}>
                    Editar
                  </button>
                  <button type="button" onClick={() => onEliminar(fila.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
