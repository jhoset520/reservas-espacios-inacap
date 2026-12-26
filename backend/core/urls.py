from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.views import base_datos


def health(request):
    return JsonResponse({"status": "ok", "api": "/api/"})


urlpatterns = [
    path("", health),
    path("admin/base-datos/", base_datos, name="base_datos"),
    path("admin/", admin.site.urls),
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtener"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_renovar"),
    path("api/", include("reservas.urls")),
]

handler404 = "core.views.not_found"
handler500 = "core.views.server_error"
