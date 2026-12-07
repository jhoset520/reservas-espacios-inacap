from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import EspacioViewSet, ReservaViewSet, UsuarioViewSet

router = DefaultRouter()
router.register(r"usuarios", UsuarioViewSet)
router.register(r"espacios", EspacioViewSet)
router.register(r"reservas", ReservaViewSet)

urlpatterns = [
    path("", include(router.urls)),
]