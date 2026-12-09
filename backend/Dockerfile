# Imagen base oficial y liviana de Python
FROM python:3.12-slim

# Evita archivos .pyc y fuerza salida inmediata de logs en consola
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# libpq5: librería cliente de PostgreSQL usada por psycopg2 en tiempo de ejecución.
# (psycopg2-binary trae sus binarios, por eso no se necesita build-essential)
RUN apt-get update && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/*

# Se copian primero las dependencias para aprovechar la caché de capas de Docker:
# si solo cambia el código, no se reinstalan los paquetes.
COPY requirements.txt .
RUN pip install -r requirements.txt

# Copiar el código fuente del backend
COPY . .

# Recolectar archivos estáticos (admin y DRF) servidos por Whitenoise
RUN python manage.py collectstatic --noinput

# Usuario sin privilegios de root (buena práctica de seguridad en contenedores)
RUN useradd --create-home appuser && chown -R appuser /app
USER appuser

# Puerto por defecto en local; en Render se usa la variable $PORT
EXPOSE 8000

# Al iniciar: aplica migraciones, crea el superusuario desde variables de entorno,
# carga datos semilla si LOAD_FIXTURES=true
# (si la carga falla por datos existentes, solo avisa y el servidor arranca igual)
# y arranca Gunicorn (servidor WSGI de producción)
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py crear_admin && if [ \"$LOAD_FIXTURES\" = \"true\" ]; then python manage.py loaddata datos_iniciales || echo \"AVISO: no se cargaron los datos semilla (conflicto con datos existentes)\"; fi && gunicorn core.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2 --timeout 60 --access-logfile -"]
