from rest_framework import viewsets

from .models import Espacio, Reserva, Usuario
from .serializers import EspacioSerializer, ReservaSerializer, UsuarioSerializer


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all().order_by("id")
    serializer_class = UsuarioSerializer


class EspacioViewSet(viewsets.ModelViewSet):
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
    serializer_class = ReservaSerializer

    def get_queryset(self):
        qs = Reserva.objects.select_related("usuario", "espacio").all()
        for campo in ("fecha", "usuario", "espacio", "estado"):
            valor = self.request.query_params.get(campo)
            if valor:
                qs = qs.filter(**{campo: valor})
        return qs
