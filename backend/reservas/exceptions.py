"""
Manejador global de excepciones de la API.

DRF ya traduce sus propias excepciones (400 validación, 404 no encontrado, 405, etc.)
a JSON. Este manejador agrega dos casos:
- ValidationError de Django lanzada fuera del serializer -> 400 en JSON.
- Cualquier error inesperado -> 500 Internal Server Error en JSON (no HTML),
  para que el frontend siempre pueda leer `detail`.
"""
import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

from .serializers import errores_django_a_dict

logger = logging.getLogger(__name__)


def api_exception_handler(exc, context):
    # 1. Primero se deja actuar al manejador estándar de DRF
    response = exception_handler(exc, context)
    if response is not None:
        return response

    # 2. Validaciones del modelo que escaparon al serializer
    if isinstance(exc, DjangoValidationError):
        data = errores_django_a_dict(exc)
        return Response(data, status=status.HTTP_400_BAD_REQUEST)

    # 3. Error no controlado: se registra en logs y se responde 500 en JSON
    logger.exception("Error no controlado en la API", exc_info=exc)
    return Response(
        {"detail": "Error interno del servidor. Intente nuevamente más tarde."},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
