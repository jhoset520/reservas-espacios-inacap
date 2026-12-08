from django.http import JsonResponse


def not_found(request, exception=None):
    """404 en JSON para cualquier ruta que no exista (con DEBUG=False)."""
    return JsonResponse({"detail": "Recurso no encontrado."}, status=404)


def server_error(request):
    """500 en JSON para errores fuera de DRF (con DEBUG=False)."""
    return JsonResponse({"detail": "Error interno del servidor."}, status=500)
