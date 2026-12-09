from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView


def health(request):
    """Endpoint de salud: Render y el docente pueden verificar que la API responde."""
    return JsonResponse({"status": "ok", "api": "/api/"})


urlpatterns = [
    path("", health),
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