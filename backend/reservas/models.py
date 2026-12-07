from django.core.exceptions import ValidationError
from django.db import models


class Usuario(models.Model):
    nombre = models.CharField(max_length=120)
    telefono = models.CharField(max_length=30)
    email = models.EmailField(blank=True)

    def __str__(self):
        return self.nombre


class Espacio(models.Model):
    TIPO_CHOICES = [
        ("CANCHA", "Cancha"),
        ("SALA", "Sala"),
    ]

    nombre = models.CharField(max_length=120)
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default="CANCHA")
    capacidad = models.PositiveIntegerField(default=10)
    tarifa_hora = models.DecimalField(max_digits=10, decimal_places=0, default=0)
    activo = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.nombre} ({self.get_tipo_display()})"


class Reserva(models.Model):
    ESTADO_CHOICES = [
        ("CONFIRMADA", "Confirmada"),
        ("CANCELADA", "Cancelada"),
        ("COMPLETADA", "Completada"),
    ]

    usuario = models.ForeignKey(
        Usuario,
        on_delete=models.CASCADE,
        related_name="reservas",
    )
    espacio = models.ForeignKey(
        Espacio,
        on_delete=models.CASCADE,
        related_name="reservas",
    )
    fecha = models.DateField()
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default="CONFIRMADA")

    class Meta:
        ordering = ["fecha", "hora_inicio"]

    def clean(self):
        if self.hora_fin <= self.hora_inicio:
            raise ValidationError("La hora de fin debe ser posterior a la hora de inicio.")

        if self.estado != "CANCELADA" and self.espacio_id and self.fecha:
            choques = Reserva.objects.filter(
                espacio=self.espacio,
                fecha=self.fecha,
                estado__in=["CONFIRMADA", "COMPLETADA"],
                hora_inicio__lt=self.hora_fin,
                hora_fin__gt=self.hora_inicio,
            )
            if self.pk:
                choques = choques.exclude(pk=self.pk)
            if choques.exists():
                raise ValidationError("Ya existe una reserva en ese espacio y bloque horario.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.espacio.nombre} - {self.usuario.nombre} ({self.fecha})"