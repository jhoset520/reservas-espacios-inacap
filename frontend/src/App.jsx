import { useEffect, useState } from "react";
import { EVENTO_SESION_EXPIRADA, cerrarSesion, haySesion, obtenerUsuario } from "./api/auth";
import LoginForm from "./components/auth/LoginForm";
import PanelPrincipal from "./components/PanelPrincipal";

export default function App() {
  const [autenticado, setAutenticado] = useState(haySesion);
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    const alExpirar = () => {
      setAviso({ tipo: "error", texto: "Tu sesión expiró. Vuelve a iniciar sesión." });
      setAutenticado(false);
    };
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  const salir = () => {
    cerrarSesion();
    setAviso(null);
    setAutenticado(false);
  };

  if (!autenticado) {
    return <LoginForm aviso={aviso} onLogin={() => setAutenticado(true)} />;
  }

  return <PanelPrincipal usuario={obtenerUsuario()} onCerrarSesion={salir} />;
}
