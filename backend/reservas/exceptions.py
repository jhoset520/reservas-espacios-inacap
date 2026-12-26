import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

from .serializers import errores_django_a_dict

logger = logging.getLogger(__name__)


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        return response

    if isinstance(exc, DjangoValidationError):
        data = errores_django_a_dict(exc)
        return Response(data, status=status.HTTP_400_BAD_REQUEST)

    logger.exception("Error no controlado en la API", exc_info=exc)
    return Response(
        {"detail": "Error interno del servidor. Intente nuevamente más tarde."},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
