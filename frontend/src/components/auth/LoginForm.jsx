import { useState } from "react";
import { iniciarSesion } from "../../api/axios";
import { formatApiError } from "../../utils/formato";
import Alerta from "../common/Alerta";
import Spinner from "../common/Spinner";

// Pantalla de inicio de sesión. Envía usuario y contraseña a POST /api/token/;
// si son correctos, la API devuelve los tokens JWT y se avisa a App con onLogin.
export default function LoginForm({ onLogin, aviso }) {
  const [form, setForm] = useState({ username: "", password: "" });
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(aviso);

  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setMensaje(null);
    try {
      await iniciarSesion(form.username.trim(), form.password);
      onLogin();
    } catch (err) {
      // 401 = usuario o contraseña incorrectos (no se muestra el detalle en inglés de la API)
      const texto =
        err.response?.status === 401
          ? "Usuario o contraseña incorrectos."
          : formatApiError(err, "No se pudo iniciar sesión.");
      setMensaje({ tipo: "error", texto });
      setEnviando(false);
    }
  };

  return (
    <div className="container login">
      <form onSubmit={enviar} className="card">
        <h2>Reservas de Canchas y Salas</h2>
        <p className="hint">Inicia sesión para administrar usuarios, espacios y reservas.</p>

        <Alerta mensaje={mensaje} onCerrar={() => setMensaje(null)} />

        <label>
          Usuario
          <input
            type="text"
            value={form.username}
            onChange={cambiar("username")}
            autoComplete="username"
            required
            autoFocus
          />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            value={form.password}
            onChange={cambiar("password")}
            autoComplete="current-password"
            required
          />
        </label>

        <div className="actions">
          <button type="submit" disabled={enviando}>
            {enviando ? (
              <>
                <Spinner /> Ingresando...
              </>
            ) : (
              "Ingresar"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
