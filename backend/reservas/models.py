from datetime import datetime, time, timedelta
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

    def clean(self):
        qs = Espacio.objects.filter(tipo=self.tipo)
        if self.pk:
            qs = qs.exclude(pk=self.pk)
        if qs.count() >= 10:
            etiqueta = "canchas" if self.tipo == "CANCHA" else "salas"
            raise ValidationError(f"Ya existe el máximo permitido de 10 {etiqueta}.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.nombre} ({self.get_tipo_display()})"


def _rango_minutos(hora_inicio: time, hora_fin: time):
    """
    Convierte un bloque dentro de la jornada 10:00 -> 02:00 (día siguiente)
    a minutos absolutos desde las 00:00 del día de inicio.
    Ejemplo: 10:00 = 600, 23:00 = 1380, 00:30 = 1470, 02:00 = 1560.
    """
    ini = hora_inicio.hour * 60 + hora_inicio.minute
    fin = hora_fin.hour * 60 + hora_fin.minute

    # Horas entre 00:00 y 02:00 corresponden a la madrugada de esa misma jornada
    if hora_inicio <= time(2, 0):
        ini += 24 * 60
    if hora_fin <= time(2, 0):
        fin += 24 * 60

    return ini, fin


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
        if not self.hora_inicio or not self.hora_fin:
            return

        ini, fin = _rango_minutos(self.hora_inicio, self.hora_fin)
        apertura = 10 * 60       # 10:00 AM (600 min)
        cierre = 26 * 60         # 02:00 AM del día siguiente (1560 min)

        if ini < apertura or fin > cierre:
            raise ValidationError("El horario de reservas es únicamente entre las 10:00 y las 02:00 hrs.")

        if fin <= ini:
            raise ValidationError("La hora de fin debe ser posterior a la hora de inicio.")

        if self.espacio_id and not self.espacio.activo:
            raise ValidationError("Este espacio no se encuentra activo para reservas.")

        if self.estado != "CANCELADA" and self.espacio_id and self.fecha:
            reservas_dia = Reserva.objects.filter(
                fecha=self.fecha,
                estado__in=["CONFIRMADA", "COMPLETADA"],
            )
            if self.pk:
                reservas_dia = reservas_dia.exclude(pk=self.pk)

            # 1. Verificar choque en el mismo espacio
            for r in reservas_dia.filter(espacio=self.espacio):
                r_ini, r_fin = _rango_minutos(r.hora_inicio, r.hora_fin)
                if r_ini < fin and r_fin > ini:
                    raise ValidationError("Ya existe una reserva en ese espacio y bloque horario.")

            # 2. Verificar si ya están ocupados TODOS los espacios de ese tipo en ese bloque
            tipo_espacio = self.espacio.tipo
            total_tipo = Espacio.objects.filter(tipo=tipo_espacio, activo=True).count()
            espacios_ocupados = set()
            for r in reservas_dia.filter(espacio__tipo=tipo_espacio):
                r_ini, r_fin = _rango_minutos(r.hora_inicio, r.hora_fin)
                if r_ini < fin and r_fin > ini:
                    espacios_ocupados.add(r.espacio_id)

            if total_tipo > 0 and len(espacios_ocupados) >= total_tipo:
                etiqueta = "canchas" if tipo_espacio == "CANCHA" else "salas"
                raise ValidationError(f"No quedan {etiqueta} disponibles en ese horario.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.espacio.nombre} - {self.usuario.nombre} ({self.fecha})"