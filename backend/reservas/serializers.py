from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from .models import Espacio, Reserva, Usuario


class UsuarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Usuario
        fields = ["id", "nombre", "telefono", "email"]


class EspacioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Espacio
        fields = ["id", "nombre", "tipo", "capacidad", "tarifa_hora", "activo"]

    def validate(self, attrs):
        instance = self.instance or Espacio()
        for attr, value in attrs.items():
            setattr(instance, attr, value)
        try:
            instance.full_clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict or exc.messages)
        return attrs


class ReservaSerializer(serializers.ModelSerializer):
    usuario_nombre = serializers.CharField(source="usuario.nombre", read_only=True)
    espacio_nombre = serializers.CharField(source="espacio.nombre", read_only=True)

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
            "estado",
        ]

    def validate(self, attrs):
        instance = self.instance or Reserva()
        for attr, value in attrs.items():
            setattr(instance, attr, value)
        try:
            instance.full_clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict or exc.messages)
        return attrs