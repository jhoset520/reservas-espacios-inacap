"""
Serializers: convierten modelos <-> JSON y reutilizan las reglas de negocio
definidas en Model.clean() para que la API responda 400 con mensajes claros.
"""
import copy

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import Espacio, Reserva, Usuario


def errores_django_a_dict(exc):
    """Traduce ValidationError de Django a dict; los errores generales (__all__) van a non_field_errors."""
    if not hasattr(exc, "error_dict"):
        return {"non_field_errors": exc.messages}
    data = exc.message_dict
    if "__all__" in data:
        data["non_field_errors"] = data.pop("__all__")
    return data


def _copia_para_validar(instance, modelo):
    """
    Copia de la instancia que se edita (o una nueva al crear) para validar sin
    modificar el objeto real. copy.copy conserva _state.adding=False, así Django
    sabe que es un registro existente y no lo compara consigo mismo al revisar
    campos únicos (id, nombre).
    """
    if instance is None:
        return modelo()
    copia = copy.copy(instance)
    copia._state = copy.copy(instance._state)
    return copia


def _validar_con_modelo(instance, attrs):
    """
    Copia los datos recibidos en una instancia (nueva o existente) y ejecuta
    full_clean(). Si el modelo lanza ValidationError de Django, se traduce a
    ValidationError de DRF, que la vista devuelve como 400 Bad Request.
    """
    for attr, value in attrs.items():
        setattr(instance, attr, value)
    try:
        instance.full_clean()
    except DjangoValidationError as exc:
        raise serializers.ValidationError(errores_django_a_dict(exc))
    return instance


class UsuarioSerializer(serializers.ModelSerializer):
    """CRUD de usuarios: nombre, teléfono y email opcional."""

    class Meta:
        model = Usuario
        fields = ["id", "nombre", "telefono", "email"]


class EspacioSerializer(serializers.ModelSerializer):
    """CRUD de espacios. Tipo y tarifa se fijan automáticamente según el catálogo."""

    class Meta:
        model = Espacio
        fields = ["id", "nombre", "tipo", "capacidad", "tarifa_hora", "activo"]
        # El cliente no decide tipo ni tarifa: los impone el catálogo en Espacio.clean()
        read_only_fields = ["tipo", "tarifa_hora"]

    def validate(self, attrs):
        # Se valida sobre una copia para no alterar la instancia real antes de guardar
        copia = _copia_para_validar(self.instance, Espacio)
        _validar_con_modelo(copia, attrs)
        # clean() calculó tipo y tarifa desde el catálogo: se propagan al guardado
        attrs["tipo"] = copia.tipo
        attrs["tarifa_hora"] = copia.tarifa_hora
        return attrs


class ReservaSerializer(serializers.ModelSerializer):
    """CRUD de reservas con nombres legibles y monto total calculado."""

    # Campos de solo lectura obtenidos a través de las llaves foráneas
    usuario_nombre = serializers.CharField(source="usuario.nombre", read_only=True)
    espacio_nombre = serializers.CharField(source="espacio.nombre", read_only=True)
    monto_total = serializers.IntegerField(read_only=True)

    class Meta:
        model = Reserva
        fields = [
            "id",
            "usuario",
            "usuario_nombre",
            "espacio",
            "espacio_nombre",
            "fecha",
            "hora_inicio",
            "hora_fin",
            "cantidad_personas",
            "monto_total",
            "estado",
        ]

    def validate(self, attrs):
        copia = _copia_para_validar(self.instance, Reserva)
        _validar_con_modelo(copia, attrs)
        return attrs
