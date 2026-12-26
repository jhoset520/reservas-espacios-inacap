import { useEffect, useState } from "react";
import api from "../api/axios";
import Alerta from "./common/Alerta";
import Spinner from "./common/Spinner";
import Tabs from "./common/Tabs";
import EspaciosPanel from "./espacios/EspaciosPanel";
import ReservasPanel from "./reservas/ReservasPanel";
import UsuariosPanel from "./usuarios/UsuariosPanel";
import { formatApiError } from "../utils/formato";

async function obtenerDatos() {
  const [resU, resE, resR] = await Promise.all([
    api.get("/usuarios/"),
    api.get("/espacios/"),
    api.get("/reservas/"),
  ]);
  return [resU.data, resE.data, resR.data];
}

export default function PanelPrincipal({ usuario, onCerrarSesion }) {
  const [tab, setTab] = useState("reservas");

  const [usuarios, setUsuarios] = useState([]);
  const [espacios, setEspacios] = useState([]);
  const [reservas, setReservas] = useState([]);

  const [loading, setLoading] = useState(true);
  const [mensaje, setMensaje] = useState(null);

  const aplicarDatos = ([dataU, dataE, dataR]) => {
    setUsuarios(dataU.results ?? dataU);
    setEspacios(dataE.results ?? dataE);
    setReservas(dataR.results ?? dataR);
  };

  const errorDeCarga = (err) =>
    setMensaje({ tipo: "error", texto: formatApiError(err, "No se pudieron cargar los datos.") });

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

  const cambiarTab = (id) => {
    setTab(id);
    setMensaje(null);
  };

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
