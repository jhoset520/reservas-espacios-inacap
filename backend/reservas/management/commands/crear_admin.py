"""
Comando: python manage.py crear_admin

Crea (o actualiza) el superusuario del panel /admin/ a partir de variables de entorno,
para no guardar credenciales en el repositorio. Útil en Render plan gratuito (sin Shell).
Variables: DJANGO_SUPERUSER_USERNAME, DJANGO_SUPERUSER_PASSWORD, DJANGO_SUPERUSER_EMAIL (opcional).
"""
import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Crea o actualiza el superusuario desde variables de entorno."

    def handle(self, *args, **options):
        username = os.environ.get("DJANGO_SUPERUSER_USERNAME", "").strip()
        password = os.environ.get("DJANGO_SUPERUSER_PASSWORD", "")
        email = os.environ.get("DJANGO_SUPERUSER_EMAIL", "").strip()

        # Si no están definidas, no se hace nada (por ejemplo, en desarrollo local)
        if not username or not password:
            self.stdout.write("crear_admin: variables no definidas, se omite.")
            return

        User = get_user_model()
        user, creado = User.objects.get_or_create(username=username)
        user.email = email or user.email
        user.is_staff = True
        user.is_superuser = True
        # set_password guarda la contraseña cifrada (hash), nunca en texto plano.
        # Se actualiza en cada arranque: cambiar la variable en Render cambia la contraseña.
        user.set_password(password)
        user.save()
        accion = "creado" if creado else "actualizado"
        self.stdout.write(self.style.SUCCESS(f"crear_admin: superusuario '{username}' {accion}."))
