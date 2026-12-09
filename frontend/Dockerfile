# ---------- Etapa 1: compilar React con Node ----------
FROM node:22-alpine AS build
WORKDIR /app

# Primero solo las dependencias, para aprovechar la caché de capas de Docker
COPY package.json package-lock.json ./
RUN npm ci

# Código fuente + .env.production (trae VITE_API_URL con la URL de la API en Render)
COPY . .
RUN npm run build

# ---------- Etapa 2: servir los archivos estáticos con Nginx ----------
# La imagen final NO contiene Node ni node_modules: solo Nginx y la carpeta dist (más liviana)
FROM nginx:1.27-alpine

# Plantilla de configuración: Nginx reemplaza ${PORT} al arrancar el contenedor
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Render asigna el puerto en la variable PORT; en local se usa 80 por defecto
ENV PORT=80
EXPOSE 80
