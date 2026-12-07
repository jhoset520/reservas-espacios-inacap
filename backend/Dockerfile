# Imagen base oficial y liviana de Python
FROM python:3.12-slim

# Evita archivos .pyc y fuerza salida inmediata de logs en consola
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Dependencias del sistema necesarias para compilar o conectar con PostgreSQL
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Instalar dependencias de Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiar el código fuente del backend
COPY . .

# Recolectar archivos estáticos (útil para admin y DRF en producción)
RUN python manage.py collectstatic --noinput || true

# Puerto por defecto en local; en Render se usa la variable $PORT
EXPOSE 8000

# Ejecutar migraciones automáticamente y arrancar con Gunicorn
CMD ["sh", "-c", "python manage.py migrate --noinput && gunicorn core.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2"]