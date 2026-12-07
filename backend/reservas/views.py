from rest_framework import viewsets
from .models import Espacio, Reserva, Usuario
from .serializers import EspacioSerializer, ReservaSerializer, UsuarioSerializer


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all().order_by("id")
    serializer_class = UsuarioSerializer


class EspacioViewSet(viewsets.ModelViewSet):
    queryset = Espacio.objects.all().order_by("id")
    serializer_class = EspacioSerializer


class ReservaViewSet(viewsets.ModelViewSet):
    queryset = Reserva.objects.select_related("usuario", "espacio").all()
    serializer_class = ReservaSerializer