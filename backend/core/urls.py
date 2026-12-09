from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.views import base_datos


def health(request):
    """Endpoint de salud: Render y el docente pueden verificar que la API responde."""
    return JsonResponse({"status": "ok", "api": "/api/"})


urlpatterns = [
    path("", health),
    # Vista de la base de datos real (solo staff). Va antes de admin/ para que no la capture el admin.
    path("admin/base-datos/", base_datos, name="base_datos"),
    path("admin/", admin.site.urls),
    # Autenticación JWT (públicas: son la puerta de entrada a la API)
    # POST {"username", "password"} -> {"access", "refresh"}
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtener"),
    # POST {"refresh"} -> {"access"} nuevo cuando el anterior expira
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_renovar"),
    # Todas las rutas REST quedan bajo /api/ (usuarios, espacios, reservas)
    path("api/", include("reservas.urls")),
]

# Respuestas JSON (no HTML) para rutas inexistentes y errores del servidor
handler404 = "core.views.not_found"
handler500 = "core.views.server_error"