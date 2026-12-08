from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import EspacioViewSet, ReservaViewSet, UsuarioViewSet

# DefaultRouter genera las rutas REST (lista y detalle) de cada ViewSet.
# basename es obligatorio porque los ViewSets definen get_queryset() en vez de queryset.
router = DefaultRouter()
router.register(r"usuarios", UsuarioViewSet, basename="usuario")
router.register(r"espacios", EspacioViewSet, basename="espacio")
router.register(r"reservas", ReservaViewSet, basename="reserva")

urlpatterns = [
    path("", include(router.urls)),
]
