import { useEffect, useState } from "react";
import api from "../api/axios";
import Alerta from "./common/Alerta";
import Spinner from "./common/Spinner";
import Tabs from "./common/Tabs";
import EspaciosPanel from "./espacios/EspaciosPanel";
import ReservasPanel from "./reservas/ReservasPanel";
import UsuariosPanel from "./usuarios/UsuariosPanel";
import { formatApiError } from "../utils/formato";

// Pide las 3 colecciones en paralelo con Promise.all
async function obtenerDatos() {
  const [resU, resE, resR] = await Promise.all([
    api.get("/usuarios/"),
    api.get("/espacios/"),
    api.get("/reservas/"),
  ]);
  return [resU.data, resE.data, resR.data];
}

// Vista principal (solo se muestra con sesión iniciada): carga los datos de la API,
// maneja la pestaña activa y la alerta, y entrega los datos a cada vista
// (UsuariosPanel, EspaciosPanel, ReservasPanel).
export default function PanelPrincipal({ usuario, onCerrarSesion }) {
  const [tab, setTab] = useState("reservas");

  const [usuarios, setUsuarios] = useState([]);
  const [espacios, setEspacios] = useState([]);
  const [reservas, setReservas] = useState([]);

  // loading parte en true porque la primera carga ocurre al montar el componente
  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState(null);

  // Guarda los datos en el estado; soporta respuesta paginada (results) o arreglo directo
  const aplicarDatos = ([dataU, dataE, dataR]) => {
    setUsuarios(dataU.results ?? dataU);
    setEspacios(dataE.results ?? dataE);
    setReservas(dataR.results ?? dataR);
  };

  const errorDeCarga = (err) =>
    setMensaje({ tipo: "error", texto: formatApiError(err, "No se pudieron cargar los datos.") });

  // Recarga manual (botón Refrescar y después de cada operación CRUD)
  const cargarTodo = async () => {
    setLoading(true);
    try {
      aplicarDatos(await obtenerDatos());
    } catch (err) {
      errorDeCarga(err);
    } finally {
      setLoading(false);
    }
  };

  // Carga inicial al montar. La bandera "activo" evita actualizar el estado
  // si el componente se desmonta antes de que responda la API.
  useEffect(() => {
    let activo = true;
    obtenerDatos()
      .then((datos) => activo && aplicarDatos(datos))
      .catch((err) => activo && errorDeCarga(err))
      .finally(() => activo && setLoading(false));
    return () => {
      activo = false;
    };
  }, []);

  // Al cambiar de pestaña se oculta el mensaje anterior
  const cambiarTab = (id) => {
    setTab(id);
    setMensaje(null);
  };

  // Props comunes que reciben las tres vistas
  const accionesPanel = { onRecargar: cargarTodo, onMensaje: setMensaje };

  return (
    <div className="container">
      <header className="header">
        <h1>Reservas de Canchas y Salas</h1>
        <div className="header-acciones">
          {usuario && <span className="sesion-usuario">Sesión: {usuario}</span>}
          <button type="button" onClick={cargarTodo} disabled={loading}>
            {loading ? (
              <>
                <Spinner /> Cargando...
              </>
            ) : (
              "Refrescar"
            )}
          </button>
          <button type="button" onClick={onCerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <Tabs
        activa={tab}
        onCambiar={cambiarTab}
        opciones={[
          { id: "reservas", etiqueta: `Reservas (${reservas.length})` },
          { id: "espacios", etiqueta: `Espacios (${espacios.length}/20)` },
          { id: "usuarios", etiqueta: `Usuarios (${usuarios.length})` },
        ]}
      />

      <Alerta mensaje={mensaje} onCerrar={() => setMensaje(null)} />

      {loading && (
        <div className="loading" role="status">
          <Spinner /> Cargando datos desde la API...
        </div>
      )}

      {tab === "usuarios" && <UsuariosPanel usuarios={usuarios} {...accionesPanel} />}

      {tab === "espacios" && <EspaciosPanel espacios={espacios} {...accionesPanel} />}

      {tab === "reservas" && (
        <ReservasPanel
          usuarios={usuarios}
          espacios={espacios}
          reservas={reservas}
          {...accionesPanel}
        />
      )}
    </div>
  );
}
