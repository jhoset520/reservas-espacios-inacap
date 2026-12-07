---

### Paso 3: Crear `BITACORA_IA.md` en la raíz (`reservas_espacios\BITACORA_IA.md`)

Crea `BITACORA_IA.md` en la carpeta raíz `reservas_espacios` documentando el proceso real que seguimos:

```markdown
# Bitácora de Uso de Inteligencia Artificial — Proyecto TI3041

## 1. Propósito del uso de IA
Se utilizó asistencia de IA como apoyo técnico durante el desarrollo, depuración, contenedorización y despliegue del Sistema de Reservas de Canchas y Salas, manteniendo la revisión manual, pruebas funcionales y comprensión de cada componente implementado.

## 2. Etapas en las que se utilizó apoyo de IA

### Diseño de arquitectura y API REST (Django + DRF)
- **Apoyo recibido:** Estructuración de modelos relacionales (`Usuario`, `Espacio`, `Reserva`), serializadores, `ModelViewSet` y enrutamiento mediante `DefaultRouter` bajo `/api/`.
- **Validación humana:** Pruebas de endpoints CRUD en navegador y verificación de validaciones de negocio (evitar solapamiento de reservas y cálculo de tarifas).

### Desarrollo de interfaz en React + Vite
- **Apoyo recibido:** Estructura de pestañas (`Usuarios`, `Espacios`, `Reservas`), formularios controlados, manejo de estados de carga/error y ajuste de estilos CSS Grid (`index.css`) para alinear inputs y checkboxes en dispositivos móviles y escritorio.
- **Validación humana:** Pruebas de flujo completo de creación, edición y eliminación desde el navegador.

### Contenedorización con Docker y despliegue en Render
- **Apoyo recibido:** Configuración de `Dockerfile` con `python:3.12-slim` y **Gunicorn**, creación de `.dockerignore` y `.gitignore`, y adaptación de `settings.py` para alternar entre SQLite en local y PostgreSQL mediante `DATABASE_URL` en producción.
- **Resolución de incidencias:** Diagnóstico de conflictos de procesos locales en puertos (`5173`), gestión de cuotas de servicios/bases de datos en el plan Free de Render y verificación de la URL asignada por Render (`https://reservas-api-byiw.onrender.com/api/`).

## 3. Aprendizajes y criterio técnico aplicado
- Cada archivo generado fue integrado, probado localmente y verificado en los logs de despliegue antes de realizar los commits finales en GitHub.