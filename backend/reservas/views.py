"""
Vistas de la API REST.

Cada ModelViewSet expone automáticamente (vía DefaultRouter en urls.py):
- GET    /api/<recurso>/        -> list      (200 OK)
- GET    /api/<recurso>/<id>/   -> retrieve  (200 OK / 404 Not Found)
- POST   /api/<recurso>/        -> create    (201 Created / 400 Bad Request)
- PUT    /api/<recurso>/<id>/   -> update    (200 OK / 400 / 404)
- PATCH  /api/<recurso>/<id>/   -> partial_update
- DELETE /api/<recurso>/<id>/   -> destroy   (204 No Content / 404) — borrado físico
Los errores no controlados se devuelven como JSON 500 (ver exceptions.py).
"""
from rest_framework import viewsets

from .models import Espacio, Reserva, Usuario
from .serializers import EspacioSerializer, ReservaSerializer, UsuarioSerializer


class UsuarioViewSet(viewsets.ModelViewSet):
    """CRUD completo de usuarios."""

    queryset = Usuario.objects.all().order_by("id")
    serializer_class = UsuarioSerializer


class EspacioViewSet(viewsets.ModelViewSet):
    """CRUD de espacios. Filtros opcionales: ?tipo=CANCHA|SALA y ?activo=true|false."""

    serializer_class = EspacioSerializer

    def get_queryset(self):
        qs = Espacio.objects.all().order_by("id")
        tipo = self.request.query_params.get("tipo")
        activo = self.request.query_params.get("activo")
        if tipo:
            qs = qs.filter(tipo=tipo.upper())
        if activo in ("true", "false"):
            qs = qs.filter(activo=(activo == "true"))
        return qs


class ReservaViewSet(viewsets.ModelViewSet):
    """CRUD de reservas. Filtros opcionales: ?fecha=AAAA-MM-DD, ?usuario=<id>, ?espacio=<id>."""

    serializer_class = ReservaSerializer

    def get_queryset(self):
        # select_related evita una consulta extra por cada usuario/espacio (problema N+1)
        qs = Reserva.objects.select_related("usuario", "espacio").all()
        for campo in ("fecha", "usuario", "espacio", "estado"):
            valor = self.request.query_params.get(campo)
            if valor:
                qs = qs.filter(**{campo: valor})
        return qs
