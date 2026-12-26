# Sistema de Gestión y Reserva de Espacios (TI3041)

[![CI](https://github.com/jhoset520/reservas-espacios-inacap/actions/workflows/ci.yml/badge.svg)](https://github.com/jhoset520/reservas-espacios-inacap/actions/workflows/ci.yml)

Aplicación web full-stack con **Django + Django REST Framework** (backend) y **React + Vite** (frontend),
contenedorizada con **Docker** y desplegada en **Render.com** con **PostgreSQL**.

## URLs de despliegue

| Recurso | URL |
|---|---|
| API Backend (Render) | https://reservas-api-byiw.onrender.com/api/ |
| Panel admin | https://reservas-api-byiw.onrender.com/admin/ |
| Base de datos (Render PostgreSQL 18, `reservas-db`) | Conectada al backend mediante la variable de entorno `DATABASE_URL` |
| Frontend (contenedor Docker + Nginx en Render) | https://reservas-frontend-b4z7.onrender.com |
| Frontend (Render Static Site, alternativo) | https://reservas-espacios-inacap.onrender.com |
| Repositorio GitHub | https://github.com/jhoset520/reservas-espacios-inacap |

> El plan gratuito de Render "duerme" el servicio: la primera petición puede tardar ~30 s.

## Reglas de negocio

- **Catálogo cerrado de 20 espacios** (máximo 10 canchas y 10 salas):

  | Espacio | Tipo | Capacidad máx. | Tarifa/hora |
  |---|---|---|---|
  | Cancha 1–5 / Fútbol 11 | CANCHA | 40 | $40.000 |
  | Cancha 1–5 / Futbolito | CANCHA | 20 | $20.000 |
  | Sala 1–5 / Capacidad 50 | SALA | 50 | $70.000 |
  | Sala 1–5 / Capacidad 100 | SALA | 100 | $120.000 |

- Horario de reservas **10:00 a 02:00** (se permiten bloques que cruzan medianoche, ej. 22:00–02:00).
- No se permiten reservas solapadas en el mismo espacio; las `CANCELADA` no ocupan espacio.
- Si todos los espacios activos de un tipo están ocupados en el bloque, se rechaza la reserva.
- `cantidad_personas` no puede superar la capacidad del espacio. El monto (`monto_total`) = horas × tarifa.

Todas las reglas se validan en el backend (`Model.clean()`); el frontend las replica para guiar al usuario.

## Modelo de datos

```
Usuario (nombre, telefono, email?) 1 ──── N Reserva N ──── 1 Espacio (nombre único, tipo, capacidad, tarifa_hora, activo)
                                           (fecha, hora_inicio, hora_fin, cantidad_personas, estado)
```

## Autenticación JWT

Toda la API exige un token (`djangorestframework-simplejwt`); sin él responde **401 Unauthorized**.
Solo `/` (health) y las rutas de token son públicas.

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| POST | `/api/token/` | `{"username", "password"}` | `{"access", "refresh"}` (200) · credenciales inválidas → 401 |
| POST | `/api/token/refresh/` | `{"refresh"}` | `{"access"}` nuevo (200) |

- El token `access` dura **30 min** y se envía en cada petición: `Authorization: Bearer <access>`.
- El `refresh` dura **1 día** y solo sirve para pedir un `access` nuevo.
- Las cuentas son usuarios de Django (`auth_user`). En Render se usa el superusuario creado por `crear_admin`.
- **Frontend:** pantalla de login → tokens en `localStorage` (`src/api/auth.js`). Un interceptor de axios
  (`src/api/axios.js`) agrega la cabecera a cada petición; ante un 401 intenta renovar con el `refresh`
  y, si no puede, cierra la sesión y vuelve al login.
- Tras entrar al `/admin/`, la API también se puede navegar en el navegador (autenticación por sesión).

```bash
curl -X POST https://reservas-api-byiw.onrender.com/api/token/ -H "Content-Type: application/json" -d "{\"username\":\"admin\",\"password\":\"...\"}"
curl https://reservas-api-byiw.onrender.com/api/reservas/ -H "Authorization: Bearer <access>"
```

## Endpoints

Base: `/api/` (todas requieren `Authorization: Bearer <access>`)

| Método | Ruta | Descripción | Códigos |
|---|---|---|---|
| GET | `/usuarios/` · `/espacios/` · `/reservas/` | Listado | 200 |
| GET | `/<recurso>/<id>/` | Detalle por ID | 200, 404 |
| POST | `/<recurso>/` | Crear (con validación) | 201, 400 |
| PUT / PATCH | `/<recurso>/<id>/` | Editar total / parcial | 200, 400, 404 |
| DELETE | `/<recurso>/<id>/` | Eliminar (físico) | 204, 404 |

Filtros: `/espacios/?tipo=CANCHA&activo=true`, `/reservas/?fecha=2026-12-15&estado=CONFIRMADA&usuario=1&espacio=3`.
Errores no controlados → `500` en JSON `{"detail": "..."}`.

Ejemplo `POST /api/reservas/`:

```json
{ "usuario": 1, "espacio": 3, "fecha": "2026-12-20", "hora_inicio": "23:00", "hora_fin": "01:00", "cantidad_personas": 30, "estado": "CONFIRMADA" }
```

## Integración continua (GitHub Actions)

Cada push a `main` ejecuta [`.github/workflows/ci.yml`](.github/workflows/ci.yml) con tres jobs en paralelo:

| Job | Qué revisa |
|---|---|
| Backend | Migraciones al día, 20 pruebas automáticas (`manage.py test`) y dependencias vulnerables con `pip-audit` |
| Frontend | ESLint, build de producción con Vite y dependencias vulnerables con `npm audit` |
| Gitleaks | Búsqueda de secretos (claves, tokens, contraseñas) en todo el historial de Git |

Las contraseñas ficticias usadas en los tests están registradas como falsos positivos en `.gitleaksignore`.

## Ejecución local

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows  (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt
python manage.py migrate
python manage.py loaddata datos_iniciales   # 3 usuarios, 20 espacios, 6 reservas
python manage.py createsuperuser            # cuenta para iniciar sesión en el frontend (JWT)
python manage.py test reservas              # pruebas automáticas
python manage.py runserver                  # http://127.0.0.1:8000/api/
```

### Frontend

```bash
cd frontend
npm install
copy .env.example .env      # ajustar VITE_API_URL (local: http://127.0.0.1:8000/api)
npm run dev                 # http://localhost:5173
```

### Docker (local)

```bash
cd backend
docker build -t reservas-api .
docker run -p 8000:8000 -e SECRET_KEY=dev -e DEBUG=True -e LOAD_FIXTURES=true reservas-api
```

## Despliegue en Render

1. **PostgreSQL:** New → PostgreSQL. Copiar la *Internal Database URL*.
2. **Web Service:** New → Web Service → repositorio → *Runtime: Docker*, *Root Directory: `backend`*.
3. **Variables de entorno** (ver `backend/.env.example`): `SECRET_KEY`, `DEBUG=False`, `DATABASE_URL`,
   `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` (URL del frontend). `LOAD_FIXTURES=true` solo en el primer deploy.
4. Al iniciar, el contenedor ejecuta `migrate`, `crear_admin` (superusuario desde `DJANGO_SUPERUSER_USERNAME` /
   `DJANGO_SUPERUSER_PASSWORD`), opcionalmente `loaddata` y arranca **Gunicorn**.
5. **Frontend como contenedor Docker (Render Web Service):**
   - New → Web Service → mismo repositorio → *Language: Docker*, *Root Directory:* `frontend`.
   - `frontend/Dockerfile` es multi-etapa: compila React con **Node** y sirve `dist/` con **Nginx**
     (`nginx.conf.template`). Nginx escucha en el puerto de la variable `PORT` que asigna Render.
     La imagen final solo contiene Nginx y los archivos estáticos (~74 MB).
   - Agregar su URL a `CORS_ALLOWED_ORIGINS` del backend.
6. **Frontend alternativo (Render Static Site, HTTPS):**
   - New → Static Site → mismo repositorio.
   - *Root Directory:* `frontend` · *Build Command:* `npm ci && npm run build` · *Publish Directory:* `dist`.
   - La URL de la API se toma de `frontend/.env.production` (es pública, no es un secreto).
     Opcionalmente se puede sobrescribir con la variable `VITE_API_URL` en Render.
   - La versión de Node se fija con `frontend/.nvmrc` (Vite 8 requiere Node ≥ 20.19).
   - En el Web Service del backend, agregar la URL del sitio a `CORS_ALLOWED_ORIGINS`
     (ej. `https://reservas-frontend.onrender.com,http://localhost:5173`) y redeploy.

Ningún secreto se guarda en el repositorio (`.env` está en `.gitignore`).
