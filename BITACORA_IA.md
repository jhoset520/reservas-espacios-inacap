# Bitácora de Uso de Inteligencia Artificial — Proyecto TI3041

**Proyecto:** Sistema de Gestión y Reserva de Espacios (Django REST + React + Docker + Render)
**Asignatura:** Programación Back End (TI3041)

> Esta bitácora registra cada interacción relevante con herramientas de IA generativa, los errores
> que produjeron, cómo los detectamos y qué cambiamos.

---

## 1. Herramientas utilizadas

| Herramienta | Uso principal |
|---|---|
| Asistente de IA conversacional (chat) | Generación inicial de modelos, vistas, Dockerfile y componentes React |
| Claude Code (Anthropic) | Auditoría final del repositorio contra la pauta de cotejo y corrección de brechas |

---

## 2. Justificación de arquitectura y flujo de datos

```
React (Vite, SPA)  ──axios──►  API Django REST (Gunicorn en Docker, Render)  ──ORM──►  PostgreSQL (Render)
   useState/useEffect            ModelViewSet + DefaultRouter (/api/...)
   validación en cliente         Model.clean() = única fuente de reglas de negocio
```

- **Tres modelos relacionados:** `Usuario 1─N Reserva N─1 Espacio`. `Reserva` es la entidad intermedia
  con datos propios (fecha, horario, personas, estado), modelando una relación N:M entre usuarios y espacios.
  Se usan `ForeignKey` con `on_delete=CASCADE` para mantener integridad referencial.
- **Reglas de negocio en el modelo (`clean()` + `full_clean()` en `save()`):** así se aplican igual desde la API,
  el admin o la consola. El serializer reutiliza esas reglas y las traduce a `400 Bad Request`.
- **Catálogo cerrado en backend y frontend:** el frontend usa el catálogo para guiar al usuario (desplegables),
  pero el backend es quien lo hace cumplir (nombre válido, tope de capacidad, tarifa fija, máx. 10 por tipo).
- **Horario 10:00–02:00:** todas las horas se convierten a minutos desde las 00:00 del día de la reserva;
  las horas entre 00:00 y 02:00 suman 24 h (00:30 → 1470). Así un bloque 22:00–02:00 se compara como 1320–1560.
- **ModelViewSet + DefaultRouter:** entrega CRUD completo con verbos y códigos HTTP semánticos con poco código.
- **SQLite local / PostgreSQL en producción:** `settings.py` usa `DATABASE_URL` (dj-database-url) si existe.
- **Docker + Gunicorn + Whitenoise:** imagen `python:3.12-slim`, migraciones al arrancar y estáticos servidos sin Nginx.

---

## 3. Registro de prompts

### 3.1 Etapa inicial (07-12-2026, commits `ed213bd` a `e47a291`)

> **Nota de transparencia:** el historial del chat de esta etapa no se conservó completo. Los prompts
> siguientes están **reconstruidos (no son textuales)** a partir de lo que pedimos y de los commits
> que resultaron de cada interacción.

| Hora | Prompt (reconstruido) | Resultado / commit |
|---|---|---|
| 02:06 | "Crea un proyecto Django REST con 3 modelos relacionados (Usuario, Espacio, Reserva) para reservar canchas y salas, con CRUD, un frontend en React con Vite y un Dockerfile para desplegar en Render con PostgreSQL." | `ed213bd` — estructura base: modelos, `ModelViewSet`, `DefaultRouter`, `App.jsx` con pestañas, `Dockerfile`. |
| 19:25 | "Agrega datos de prueba que se carguen con `loaddata`, un README y la bitácora de IA que pide la pauta." | `0447651` — fixture, README y bitácora. La IA mezcló sus instrucciones dentro de la bitácora (error #1). |
| 19:51 | "Limita a máximo 10 canchas y 10 salas, el horario de reservas debe ser de 10:00 a 02:00 (cruzando medianoche) y que el fixture tenga los 20 espacios." | `f79d941` / `ce7f0d5` — validaciones en `clean()` y conversión de horas a minutos. |
| 21:35 | "No quiero escribir el nombre ni el precio a mano: usa desplegables con el catálogo fijo (Fútbol 11 40 pers. $40.000, Futbolito 20 pers. $20.000, Sala 50 pers. $70.000, Sala 100 pers. $120.000), con tope de personas y tarifa automática." | `e47a291` — catálogo en React. La IA implementó las reglas **solo en el frontend** (errores #3 y #4). |

### 3.2 Auditoría final contra la pauta (Claude Code)

```text
Revísame el siguiente folder, todo el código. Necesito que construyas, completes o mantengas el
sistema de gestión y reserva de espacios deportivos y salas del proyecto académico TI3041 [...]
(catálogo fijo de 20 espacios, horario 10:00 a 02:00, bloqueo de solapamientos, requisitos de App.jsx [...])
Quiero que revises la rúbrica y me resuelvas cualquier fisura o brecha que haya.
```
(Se adjuntó además el HTML de la pauta de evaluación.)

Resultado: commit `e9abb71` (correcciones de la sección 4).

### 3.3 Despliegue del frontend y conexión (Claude Code)

```text
Prompt: "¿Esto tiene que estar en alguna nube o puede estar en local?"
Prompt: "Quiero esos +5 puntos."            -> .env.production, .nvmrc, pasos de Render Static Site
Prompt: "Haz todo lo que tengas que hacer." -> commit/push; se detectó que Render no desplegaba solo
Prompt: (capturas del panel de Render)      -> diagnóstico de SECRET_KEY débil y CORS faltante
```

Resultado: frontend publicado en https://reservas-espacios-inacap.onrender.com conectado a la API.

### 3.4 Modularización del frontend (Claude Code)

```text
Prompt: "¿Todo cumple con la rúbrica? No quiero que hagas cambios, solo dime sí o no."
Prompt: "¿Eso lo puedes corregir solo de acá? ¿Y lo otro, dónde tengo la base de datos?"
Prompt: "Sí."
```

Resultado: se dividió `App.jsx` (1013 líneas en un solo componente) en componentes modulares:
`components/common/` (`DataTable`, `FormActions`, `Alerta`, `Spinner`, `Tabs`, reutilizables),
`components/usuarios|espacios|reservas/` (un `*Panel` con el CRUD y un `*Form` por recurso),
`constants/catalogo.js` y `utils/` (`formato.js`, `horarios.js`). `App.jsx` solo carga los datos y elige la vista.

### 3.5 Autenticación JWT — bonificación +10 (Claude Code)

```text
Prompt: "¿Y tengo lo de los puntos extras?"   -> se confirmó +5 (frontend en Render), faltaba JWT (+10)
Prompt: "Sí, hazlo."
```

Resultado:
- **Backend:** `djangorestframework-simplejwt`; rutas `POST /api/token/` y `POST /api/token/refresh/`;
  `IsAuthenticated` por defecto en toda la API (sin token → 401). `access` 30 min, `refresh` 1 día.
- **Frontend:** `components/auth/LoginForm.jsx`, tokens en `localStorage` (`api/auth.js`) e interceptores de
  axios (`api/axios.js`) que agregan `Authorization: Bearer <token>` y renuevan el token ante un 401.
  `App.jsx` muestra el login o el `PanelPrincipal` según haya sesión.
- 6 pruebas nuevas del flujo JWT; las 12 pruebas existentes ahora se autentican con un token real.

---

### 3.6 Frontend como contenedor Docker en la nube (Claude Code)

```text
Prompt: "Haz el login con JWT, el frontend en Docker. El profe quiere ver los contenedores
         en la nube, no en local."
```

- Al subir los cambios, GitHub rechazó el push: el JWT ya estaba implementado en el repositorio
  (commits `cbaab4d` y `de9d321`). La IA había generado en paralelo una segunda versión del JWT.
  **Decisión:** se conservó la versión del repositorio (además modulariza `App.jsx`) y la versión
  duplicada quedó en la rama local `respaldo-jwt-local`, sin sobrescribir trabajo ajeno.
- Se agregó `frontend/Dockerfile` multi-etapa (Node 22 → Nginx 1.27), `nginx.conf.template` y
  `.dockerignore`. Probado en Docker local antes de desplegar: la página y sus assets responden 200.
- Se despliega en Render como **Web Service con runtime Docker**, igual que la API, para que ambos
  contenedores se vean en la nube.

### 3.7 Ver la base de datos desde el navegador (Claude Code)

```text
Prompt: "¿No hay forma de ver los datos de la base de datos, las tablas?"
Prompt: "Recuerda que lo voy a presentar en otro equipo de la sala de clases; el profe exige que
         todo esté en la nube y absolutamente nada en local."
```

- La primera propuesta de la IA (un script local en Python y el programa DBeaver) **no servía**:
  ambos requieren instalar cosas en el computador de la sala. Se descartó por el requisito de "todo en la nube".
- Solución: página `/admin/base-datos/` (solo usuarios staff) que ejecuta SQL directo sobre PostgreSQL en
  Render y muestra versión del motor, todas las tablas con su número de filas y el contenido de las tablas
  del negocio. Se abre solo con el navegador; muestra el host pero nunca la contraseña.

## 4. Bitácora de errores y alucinaciones detectadas

| # | Qué entregó la IA | Cómo se detectó | Corrección aplicada |
|---|---|---|---|
| 1 | Esta misma bitácora venía con el texto de instrucciones del chat ("### Paso 3: Crear `BITACORA_IA.md`...") y un bloque ```` ```markdown ```` sin cerrar: se pegó la respuesta del chat, no el documento. | Revisión del archivo renderizado en GitHub. | Se reescribió el documento completo con la estructura que pide la pauta. |
| 2 | El frontend calculaba la madrugada distinto que el backend: solo sumaba 24 h a la hora fin si "cruzaba medianoche". Una reserva 00:30–01:30 no se veía en conflicto con otra de 22:00–02:00, pero el backend sí la rechazaba. | Prueba manual del caso límite y test `test_choque_en_madrugada_devuelve_400`. | `hhmmToMinutos()` ahora aplica la misma regla que `_rango_minutos()` del backend (≤ 02:00 suma 24 h). |
| 3 | "Cantidad de personas" solo existía en el formulario React: nunca se enviaba ni se guardaba. La validación del tope se podía saltar llamando a la API directamente. | Comparar el `payload` de `guardarReserva` con los campos del serializer. | Nuevo campo `Reserva.cantidad_personas` (migración 0002), validado contra `espacio.capacidad` en `clean()`. |
| 4 | El commit decía "topes de capacidad y tarifas automáticas", pero el backend aceptaba cualquier nombre, capacidad o tarifa (ej. `POST {"nombre":"Sala 6","tarifa_hora":1}` → 201). | Prueba con la API navegable de DRF. | `CATALOGO_ESPACIOS` en `models.py`; `clean()` impone tipo y tarifa, valida tope de capacidad; `nombre` pasa a `unique=True`. |
| 5 | El fixture solo poblaba `Usuario` y `Espacio`; la tabla `Reserva` quedaba vacía (la pauta exige poblar todas las tablas). | Conteo por modelo del JSON. | Se agregaron 6 reservas (incluye una que cruza medianoche, una completada y una cancelada). |
| 6 | `SECRET_KEY` tenía un valor por defecto que se usaría silenciosamente en producción si faltaba la variable. | Revisión de `settings.py` contra la pauta (secretos). | Con `DEBUG=False` y sin `SECRET_KEY` la app ahora se niega a arrancar. |
| 7 | Dockerfile con `collectstatic ... \|\| true` (ocultaba errores) y `build-essential` innecesario (psycopg2-binary ya viene compilado). | Lectura del Dockerfile. | Se quitó `\|\| true`, se cambió a `libpq5`, se agregó usuario no-root y carga opcional de semillas (`LOAD_FIXTURES=true`). |
| 8 | `useEffect(() => { cargarTodo(); }, [])` disparaba error de ESLint `react-hooks/set-state-in-effect`. | `npx eslint src`. | Carga inicial con promesa y bandera `activo` para no actualizar el estado tras desmontar. |
| 9 | Los errores 500 y las rutas inexistentes se devolvían como HTML. | Pauta exige JSON en todas las respuestas. | `reservas/exceptions.py` (handler de DRF) y `handler404`/`handler500` en JSON. |
| 10 | La migración `0001_initial.py` dice "Generated by Django 6.1.4" pero `requirements.txt` fija `Django<6.0`. | Lectura del encabezado de la migración. | Se verificó que la migración es compatible con Django 5.2; la 0002 se generó con 5.2 (versión del entorno). |
| 11 | Al corregir los serializers, la IA (Claude Code) validaba sobre una **instancia nueva** con el mismo `pk`. Django la trató como registro nuevo y la comparó consigo misma: al editar cualquier espacio respondía 400 "Ya existe Espacio con este ID / Nombre" (lo mismo en reservas). | Prueba manual en producción: no se podía marcar/desmarcar "Activo". Los tests no lo detectaron porque solo probaban ediciones inválidas. | La copia se hace con `copy.copy()` conservando `_state.adding=False`; se agregaron 2 tests de regresión (editar espacio y reserva → 200). |
| 12 | El asistente generó todo el frontend como un único componente `App` de más de 1000 líneas (formularios, tablas y lógica CRUD mezclados), aunque la pauta exige componentes modulares y reutilizables. | Revisión del código contra el criterio 04 de la pauta. | Separación en componentes por recurso (`*Panel`, `*Form`) y comunes (`DataTable`, `FormActions`, `Alerta`, `Spinner`, `Tabs`); las tres tablas comparten `DataTable`. |
| 13 | Al probar JWT, la IA (Claude Code) ejecutó `rm -f db.sqlite3` en `backend/` para "limpiar" sin revisar antes si existía: borró la base SQLite local de desarrollo. | La propia IA lo notó al revisar el comando y lo informó. | No afectó a producción (PostgreSQL en Render). Se recreó con `migrate` + `loaddata datos_iniciales`. Lección: revisar antes de borrar. |

---

## 5. Refactorización aplicada (IA vs. versión final)

**Conversión de horas a minutos (frontend)**

```js
// Sugerencia original de la IA
const cruzaMedianoche = finBase <= iniBase;
const fin = hhmmToMinutos(horaFin, cruzaMedianoche); // el inicio nunca suma 24 h

// Versión final (idéntica a la regla del backend)
let total = h * 60 + m;
if (total <= 120) total += 24 * 60; // 00:00–02:00 es madrugada de la misma jornada
```

**Validación de espacios (backend)**

```python
# Original: solo contaba el máximo de 10 por tipo
def clean(self):
    if qs.count() >= 10: raise ValidationError(...)

# Final: catálogo cerrado + tope de capacidad + tarifa fija impuesta por el servidor
regla = CATALOGO_ESPACIOS.get(self.nombre)
tipo, cap_max, tarifa = regla
self.tipo = tipo
self.tarifa_hora = Decimal(tarifa)
if not (1 <= self.capacidad <= cap_max): raise ValidationError({"capacidad": ...})
```

---

## 6. Validación humana y pruebas

- `python manage.py test reservas` → 18 pruebas automáticas (201, 200, 400, 404, 204, choques, madrugada, topes, catálogo
  y flujo JWT: sin token 401, login, token inválido, refresh).
- `npx eslint src` y `npm run build` sin errores.
- 07-12-2026: pruebas manuales del CRUD completo (crear, editar, eliminar usuarios, espacios y reservas)
  desde el frontend publicado en Render contra la API en Render: funcionamiento correcto.
- Verificación de CORS con `curl` (cabecera `access-control-allow-origin` con la URL del frontend).

## 7. Lecciones aprendidas

- Validar en el frontend mejora la experiencia, pero **la regla real debe vivir en el backend**: la IA tendía a
  implementar reglas solo en React.
- Los casos límite (cruce de medianoche, edición de una reserva que se compara consigo misma) son donde más
  falló el código generado; hay que probarlos explícitamente.
- No confiar en el mensaje de commit ni en la explicación de la IA: leer el diff y probar.
- **Desplegar no es solo subir el código:** Render no tomó el commit nuevo solo; tuvimos que hacer
  *Manual Deploy* y revisar los Logs. Siempre verificar con una URL de salud (`/` → `{"status":"ok"}`).
- **CORS:** el navegador bloquea al frontend si su URL no está en `CORS_ALLOWED_ORIGINS` del backend,
  aunque la API funcione bien desde el navegador o `curl`.
- **Secretos:** una `SECRET_KEY` corta como `CcEe2026.` es insegura; se reemplazó por una aleatoria de 50+
  caracteres. Las capturas del panel de Render pueden exponer la contraseña de la base de datos.
- **Los tests también deben probar el caso que funciona:** solo probábamos ediciones inválidas, y por eso
  no vimos que ninguna edición válida funcionaba (error #11).
- **Guardar el historial de prompts desde el inicio:** reconstruirlo después es difícil.
