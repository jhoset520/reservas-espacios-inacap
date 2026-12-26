import copy

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import Espacio, Reserva, Usuario


def errores_django_a_dict(exc):
    if not hasattr(exc, "error_dict"):
        return {"non_field_errors": exc.messages}
    data = exc.message_dict
    if "__all__" in data:
        data["non_field_errors"] = data.pop("__all__")
    return data


def _copia_para_validar(instance, modelo):
    if instance is None:
        return modelo()
    copia = copy.copy(instance)
    copia._state = copy.copy(instance._state)
    return copia


def _validar_con_modelo(instance, attrs):
    for attr, value in attrs.items():
        setattr(instance, attr, value)
    try:
        instance.full_clean()
    except DjangoValidationError as exc:
        raise serializers.ValidationError(errores_django_a_dict(exc))
    return instance


class UsuarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Usuario
        fields = ["id", "nombre", "telefono", "email"]


class EspacioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Espacio
        fields = ["id", "nombre", "tipo", "capacidad", "tarifa_hora", "activo"]
        read_only_fields = ["tipo", "tarifa_hora"]

    def validate(self, attrs):
        copia = _copia_para_validar(self.instance, Espacio)
        _validar_con_modelo(copia, attrs)
        attrs["tipo"] = copia.tipo
        attrs["tarifa_hora"] = copia.tarifa_hora
        return attrs


class ReservaSerializer(serializers.ModelSerializer):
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
