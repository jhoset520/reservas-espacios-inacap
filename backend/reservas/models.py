"""
Modelos ORM del sistema de reservas.

Relaciones:
- Usuario 1 ── N Reserva   (un usuario puede tener muchas reservas)
- Espacio 1 ── N Reserva   (un espacio puede tener muchas reservas)
Reserva actúa como tabla intermedia con datos propios (fecha, horario, personas),
lo que en la práctica modela una relación N:M entre Usuario y Espacio.
"""
from datetime import time
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models

# Límites del negocio
MAX_POR_TIPO = 10            # máximo 10 canchas y 10 salas
APERTURA_MIN = 10 * 60       # 10:00 hrs expresado en minutos (600)
CIERRE_MIN = 26 * 60         # 02:00 hrs del día siguiente (1560)

# Catálogo cerrado de los 20 espacios: nombre -> (tipo, capacidad máxima, tarifa/hora CLP)
CATALOGO_ESPACIOS = {}
for _n in range(1, 6):
    CATALOGO_ESPACIOS[f"Cancha {_n} / Fútbol 11"] = ("CANCHA", 40, 40000)
    CATALOGO_ESPACIOS[f"Cancha {_n} / Futbolito"] = ("CANCHA", 20, 20000)
    CATALOGO_ESPACIOS[f"Sala {_n} / Capacidad 50"] = ("SALA", 50, 70000)
    CATALOGO_ESPACIOS[f"Sala {_n} / Capacidad 100"] = ("SALA", 100, 120000)


class Usuario(models.Model):
    """Cliente que realiza reservas. El email es opcional."""

    nombre = models.CharField(max_length=120)
    telefono = models.CharField(max_length=30)
    email = models.EmailField(blank=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.nombre


class Espacio(models.Model):
    """Cancha o sala del recinto. Solo se permiten los 20 espacios del catálogo."""

    TIPO_CHOICES = [
        ("CANCHA", "Cancha"),
        ("SALA", "Sala"),
    ]

    # unique=True impide registrar dos veces el mismo espacio del catálogo
    nombre = models.CharField(max_length=120, unique=True)
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default="CANCHA")
    capacidad = models.PositiveIntegerField(default=10, validators=[MinValueValidator(1)])
    tarifa_hora = models.DecimalField(max_digits=10, decimal_places=0, default=0)
    activo = models.BooleanField(default=True)

    class Meta:
        ordering = ["id"]

    def clean(self):
        """Reglas de negocio: catálogo cerrado, tope de capacidad, tarifa fija y máx. 10 por tipo."""
        regla = CATALOGO_ESPACIOS.get(self.nombre)
        if regla is None:
            raise ValidationError({"nombre": "El espacio debe pertenecer al catálogo oficial de 20 espacios."})

        tipo, cap_max, tarifa = regla
        # El tipo y la tarifa los impone el catálogo, no el cliente
        self.tipo = tipo
        self.tarifa_hora = Decimal(tarifa)

        if self.capacidad is not None and not (1 <= self.capacidad <= cap_max):
            raise ValidationError({"capacidad": f"La capacidad de {self.nombre} debe estar entre 1 y {cap_max} personas."})

        # Cuenta los espacios del mismo tipo, excluyendo el que se está editando
        qs = Espacio.objects.filter(tipo=self.tipo)
        if self.pk:
            qs = qs.exclude(pk=self.pk)
        if qs.count() >= MAX_POR_TIPO:
            etiqueta = "canchas" if self.tipo == "CANCHA" else "salas"
            raise ValidationError(f"Ya existe el máximo permitido de {MAX_POR_TIPO} {etiqueta}.")

    def save(self, *args, **kwargs):
        # full_clean() ejecuta validaciones de campos + clean() antes de guardar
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
    """Reserva de un espacio por un usuario en una fecha y bloque horario."""

    ESTADO_CHOICES = [
        ("CONFIRMADA", "Confirmada"),
        ("CANCELADA", "Cancelada"),
        ("COMPLETADA", "Completada"),
    ]

    # ForeignKey = integridad referencial; CASCADE borra las reservas del usuario/espacio eliminado
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name="reservas")
    espacio = models.ForeignKey(Espacio, on_delete=models.CASCADE, related_name="reservas")
    fecha = models.DateField()
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    cantidad_personas = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default="CONFIRMADA")

    class Meta:
        ordering = ["fecha", "hora_inicio"]

    @property
    def horas(self):
        """Duración del bloque en horas (soporta cruce de medianoche)."""
        ini, fin = _rango_minutos(self.hora_inicio, self.hora_fin)
        return Decimal(fin - ini) / Decimal(60)

    @property
    def monto_total(self):
        """Tarifa automática: horas reservadas x tarifa por hora del espacio."""
        return int(round(self.horas * self.espacio.tarifa_hora))

    def clean(self):
        """Valida horario 10:00-02:00, capacidad, espacio activo, choques y disponibilidad."""
        if not self.hora_inicio or not self.hora_fin:
            return

        ini, fin = _rango_minutos(self.hora_inicio, self.hora_fin)

        if ini < APERTURA_MIN or fin > CIERRE_MIN:
            raise ValidationError("El horario de reservas es únicamente entre las 10:00 y las 02:00 hrs.")

        if fin <= ini:
            raise ValidationError("La hora de fin debe ser posterior a la hora de inicio.")

        if not self.espacio_id:
            return

        if not self.espacio.activo:
            raise ValidationError("Este espacio no se encuentra activo para reservas.")

        # Tope de personas = capacidad del espacio reservado
        if self.cantidad_personas and self.cantidad_personas > self.espacio.capacidad:
            raise ValidationError({
                "cantidad_personas": f"El máximo permitido para {self.espacio.nombre} es de {self.espacio.capacidad} personas."
            })

        if self.estado != "CANCELADA" and self.fecha:
            # Reservas vigentes del mismo día (las canceladas no ocupan espacio)
            reservas_dia = Reserva.objects.filter(
                fecha=self.fecha,
                estado__in=["CONFIRMADA", "COMPLETADA"],
            )
            if self.pk:
                reservas_dia = reservas_dia.exclude(pk=self.pk)

            # 1. Verificar choque en el mismo espacio (dos rangos se solapan si ini1 < fin2 y ini2 < fin1)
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
