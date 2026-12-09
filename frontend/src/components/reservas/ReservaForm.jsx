import { clp } from "../../utils/formato";
import FormActions from "../common/FormActions";

// Grupo de opciones del <select> de espacios (se usa una vez para canchas y otra para salas).
// Deshabilita los espacios inactivos o ya ocupados en el bloque horario elegido.
function GrupoEspacios({ etiqueta, espacios, ocupadosIds }) {
  return (
    <optgroup label={etiqueta}>
      {espacios.map((esp) => {
        const ocupado = ocupadosIds.has(Number(esp.id));
        return (
          <option key={esp.id} value={esp.id} disabled={!esp.activo || ocupado}>
            {esp.nombre} (máx. {esp.capacidad} pers.) — {clp(esp.tarifa_hora)}/h
            {!esp.activo ? " [Inactiva]" : ocupado ? " [Ocupada en este horario]" : ""}
          </option>
        );
      })}
    </optgroup>
  );
}

// Texto del campo "Tarifa automática" según el espacio y horario elegidos
function textoTarifa(resumen, espacio) {
  if (resumen) {
    return `${clp(resumen.total)} (${resumen.horas.toLocaleString("es-CL")} h × ${clp(resumen.tarifa)})`;
  }
  if (espacio) return `${clp(espacio.tarifa_hora)} / hora (ajusta el horario)`;
  return "Selecciona un espacio";
}

// Formulario de reserva. Los cálculos (disponibilidad, tope de personas, monto)
// los hace ReservasPanel y llegan como props ya resueltos.
export default function ReservaForm({
  form,
  onChange,
  onSeleccionarEspacio,
  onSubmit,
  usuarios,
  espacios,
  ocupadosIds,
  disponibilidad,
  espacioSeleccionado,
  maxPersonas,
  resumenPrecio,
  editando,
  saving,
  onCancelar,
}) {
  // Actualiza un solo campo manteniendo el resto del formulario
  const cambiar = (campo) => (e) => onChange({ ...form, [campo]: e.target.value });
  const { canchasLibres, canchasActivas, salasLibres, salasActivas } = disponibilidad;

  return (
    <form onSubmit={onSubmit} className="card">
      <h2>{editando ? "Editar reserva" : "Nueva reserva"}</h2>
      <p className="hint">
        Horario permitido: <strong>10:00 a 02:00 hrs</strong>. Disponibles en este bloque:{" "}
        <strong>{canchasLibres}/{canchasActivas} canchas</strong> y{" "}
        <strong>{salasLibres}/{salasActivas} salas</strong>.
      </p>

      <label>
        Usuario
        <select value={form.usuario} onChange={cambiar("usuario")} required>
          <option value="">Selecciona usuario...</option>
          {usuarios.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nombre}
            </option>
          ))}
        </select>
      </label>

      <label>
        Fecha
        <input type="date" value={form.fecha} onChange={cambiar("fecha")} required />
      </label>

      <div className="row">
        <label>
          Hora inicio
          <input type="time" value={form.hora_inicio} onChange={cambiar("hora_inicio")} required />
        </label>

        <label>
          Hora fin
          <input type="time" value={form.hora_fin} onChange={cambiar("hora_fin")} required />
        </label>
      </div>

      <label>
        Espacio disponible (Cancha / Sala)
        <select value={form.espacio} onChange={(e) => onSeleccionarEspacio(e.target.value)} required>
          <option value="">Selecciona cancha o sala...</option>
          <GrupoEspacios
            etiqueta={`Canchas disponibles (${canchasLibres} de ${canchasActivas})`}
            espacios={espacios.filter((esp) => esp.tipo === "CANCHA")}
            ocupadosIds={ocupadosIds}
          />
          <GrupoEspacios
            etiqueta={`Salas disponibles (${salasLibres} de ${salasActivas})`}
            espacios={espacios.filter((esp) => esp.tipo === "SALA")}
            ocupadosIds={ocupadosIds}
          />
        </select>
      </label>

      <div className="row">
        <label>
          Cantidad de personas {espacioSeleccionado ? `(máx. ${maxPersonas})` : ""}
          <input
            type="number"
            min="1"
            max={maxPersonas}
            value={form.personas}
            onChange={cambiar("personas")}
            required
          />
        </label>

        <label>
          Tarifa automática
          <input type="text" value={textoTarifa(resumenPrecio, espacioSeleccionado)} readOnly />
        </label>
      </div>

      <label>
        Estado
        <select value={form.estado} onChange={cambiar("estado")}>
          <option value="CONFIRMADA">Confirmada</option>
          <option value="COMPLETADA">Completada</option>
          <option value="CANCELADA">Cancelada</option>
        </select>
      </label>

      <FormActions saving={saving} editando={editando} onCancelar={onCancelar} />
    </form>
  );
}
