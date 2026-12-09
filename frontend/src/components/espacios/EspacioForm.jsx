import { CATALOGO_ESPACIOS, GRUPOS_CATALOGO, MAX_POR_TIPO } from "../../constants/catalogo";
import { clp } from "../../utils/formato";
import FormActions from "../common/FormActions";

// Formulario para habilitar o configurar un espacio del catálogo cerrado.
// regla = ítem del catálogo seleccionado (tipo, capacidad máxima y tarifa fija).
// estadoOpcion(item) indica si una opción del <select> debe aparecer deshabilitada.
export default function EspacioForm({
  form,
  onChange,
  onSeleccionarCatalogo,
  onSubmit,
  regla,
  estadoOpcion,
  totalCanchas,
  totalSalas,
  editando,
  saving,
  onCancelar,
}) {
  return (
    <form onSubmit={onSubmit} className="card">
      <h2>{editando ? "Configurar espacio" : "Habilitar espacio del catálogo"}</h2>
      <p className="hint">
        Cupo máximo: <strong>{MAX_POR_TIPO} canchas</strong> ({totalCanchas}/{MAX_POR_TIPO}) y{" "}
        <strong>{MAX_POR_TIPO} salas</strong> ({totalSalas}/{MAX_POR_TIPO}). Tarifas fijas automáticas.
      </p>

      <label>
        Seleccionar Cancha o Sala
        <select value={form.nombre} onChange={(e) => onSeleccionarCatalogo(e.target.value)}>
          {GRUPOS_CATALOGO.map((grupo) => (
            <optgroup key={grupo.filtro} label={grupo.label}>
              {CATALOGO_ESPACIOS.filter((c) => c.nombre.endsWith(grupo.filtro)).map((c) => {
                const { disabled, nota } = estadoOpcion(c);
                return (
                  <option key={c.nombre} value={c.nombre} disabled={disabled}>
                    {c.nombre}
                    {nota}
                  </option>
                );
              })}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="row">
        <label>
          Capacidad máxima (tope: {regla.maxCapacidad})
          <input
            type="number"
            min="1"
            max={regla.maxCapacidad}
            value={form.capacidad}
            onChange={(e) => onChange({ ...form, capacidad: e.target.value })}
            required
          />
        </label>

        <label>
          Tarifa fija por hora
          <input type="text" value={`${clp(regla.tarifa)} / hora`} readOnly />
        </label>
      </div>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={form.activo}
          onChange={(e) => onChange({ ...form, activo: e.target.checked })}
        />
        Disponible / Activo
      </label>

      <FormActions saving={saving} editando={editando} onCancelar={onCancelar} />
    </form>
  );
}
