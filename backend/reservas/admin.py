from django.contrib import admin

from .models import Espacio, Reserva, Usuario


# Registro de modelos en el panel /admin/ para inspeccionar los datos en producción
@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "telefono", "email")
    search_fields = ("nombre", "email")


@admin.register(Espacio)
class EspacioAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "tipo", "capacidad", "tarifa_hora", "activo")
    list_filter = ("tipo", "activo")


@admin.register(Reserva)
class ReservaAdmin(admin.ModelAdmin):
    list_display = ("id", "fecha", "hora_inicio", "hora_fin", "espacio", "usuario", "cantidad_personas", "estado")
    list_filter = ("estado", "fecha", "espacio__tipo")
    list_select_related = ("usuario", "espacio")
