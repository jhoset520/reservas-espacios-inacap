from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(request):
    """Endpoint de salud: Render y el docente pueden verificar que la API responde."""
    return JsonResponse({"status": "ok", "api": "/api/"})


urlpatterns = [
    path("", health),
    path("admin/", admin.site.urls),
    # Todas las rutas REST quedan bajo /api/ (usuarios, espacios, reservas)
    path("api/", include("reservas.urls")),
]

# Respuestas JSON (no HTML) para rutas inexistentes y errores del servidor
handler404 = "core.views.not_found"
handler500 = "core.views.server_error"