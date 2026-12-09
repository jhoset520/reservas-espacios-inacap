"""
Pruebas automatizadas de la API: reglas de negocio y códigos HTTP.
Ejecutar con:  python manage.py test reservas
"""
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Espacio, Reserva

USUARIO_PRUEBA = {"username": "docente", "password": "clave-de-prueba-123"}


class AutenticacionJwtTests(APITestCase):
    """Flujo JWT: sin token 401, login entrega tokens, el refresh renueva el access."""

    def setUp(self):
        get_user_model().objects.create_user(**USUARIO_PRUEBA)

    def test_sin_token_devuelve_401(self):
        res = self.client.get("/api/reservas/")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_credenciales_invalidas_devuelven_401(self):
        res = self.client.post("/api/token/", {"username": "docente", "password": "mala"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_entrega_tokens_y_permite_acceder(self):
        res = self.client.post("/api/token/", USUARIO_PRUEBA, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        self.assertEqual(self.client.get("/api/reservas/").status_code, status.HTTP_200_OK)

    def test_token_invalido_devuelve_401(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer token-falso")
        self.assertEqual(self.client.get("/api/reservas/").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_entrega_nuevo_access(self):
        refresh = self.client.post("/api/token/", USUARIO_PRUEBA, format="json").data["refresh"]
        res = self.client.post("/api/token/refresh/", {"refresh": refresh}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)

    def test_health_sigue_siendo_publico(self):
        self.assertEqual(self.client.get("/").status_code, status.HTTP_200_OK)


class ApiReservasTests(APITestCase):
    # Carga los mismos datos semilla que se usan en la demo
    fixtures = ["datos_iniciales"]

    def setUp(self):
        # Todas las pruebas de negocio usan un token JWT real, igual que el frontend
        get_user_model().objects.create_user(**USUARIO_PRUEBA)
        access = self.client.post("/api/token/", USUARIO_PRUEBA, format="json").data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def test_fixture_puebla_las_tres_tablas(self):
        self.assertEqual(Espacio.objects.count(), 20)
        self.assertGreater(Reserva.objects.count(), 0)
        self.assertEqual(self.client.get("/api/usuarios/").status_code, status.HTTP_200_OK)

    def test_get_por_id_inexistente_devuelve_404(self):
        res = self.client.get("/api/reservas/9999/")
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_crear_reserva_valida_devuelve_201_y_monto(self):
        res = self.client.post("/api/reservas/", {
            "usuario": 1, "espacio": 3, "fecha": "2026-12-20",
            "hora_inicio": "23:00", "hora_fin": "01:00", "cantidad_personas": 30,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data["monto_total"], 80000)  # 2 h x $40.000

    def test_reserva_solapada_devuelve_400(self):
        # La reserva semilla 1 ocupa Cancha 1 de 18:00 a 20:00 el 2026-12-15
        res = self.client.post("/api/reservas/", {
            "usuario": 2, "espacio": 1, "fecha": "2026-12-15",
            "hora_inicio": "19:00", "hora_fin": "21:00", "cantidad_personas": 10,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_choque_en_madrugada_devuelve_400(self):
        # Semilla 4: Sala 1/100 de 22:00 a 02:00 el 2026-12-16
        res = self.client.post("/api/reservas/", {
            "usuario": 2, "espacio": 16, "fecha": "2026-12-16",
            "hora_inicio": "00:30", "hora_fin": "01:30", "cantidad_personas": 10,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_fuera_de_horario_devuelve_400(self):
        res = self.client.post("/api/reservas/", {
            "usuario": 1, "espacio": 3, "fecha": "2026-12-20",
            "hora_inicio": "08:00", "hora_fin": "09:00", "cantidad_personas": 5,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_exceso_de_personas_devuelve_400(self):
        res = self.client.post("/api/reservas/", {
            "usuario": 1, "espacio": 6, "fecha": "2026-12-20",  # Futbolito: máx. 20
            "hora_inicio": "12:00", "hora_fin": "13:00", "cantidad_personas": 21,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("cantidad_personas", res.data)

    def test_no_se_permite_espacio_numero_21(self):
        Espacio.objects.filter(pk=20).delete()
        # Fuera del catálogo -> 400
        res = self.client.post("/api/espacios/", {"nombre": "Sala 6", "capacidad": 10}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        # Del catálogo: tipo y tarifa se asignan solos
        res = self.client.post("/api/espacios/", {
            "nombre": "Sala 5 / Capacidad 100", "capacidad": 80, "tarifa_hora": 1,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data["tipo"], "SALA")
        self.assertEqual(int(res.data["tarifa_hora"]), 120000)

    def test_capacidad_sobre_tope_devuelve_400(self):
        res = self.client.patch("/api/espacios/6/", {"capacidad": 25}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_put_y_delete(self):
        res = self.client.put("/api/usuarios/1/", {"nombre": "Carlos P.", "telefono": "+56900000000", "email": ""}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        res = self.client.delete("/api/reservas/5/")
        self.assertEqual(res.status_code, status.HTTP_204_NO_CONTENT)

    def test_editar_espacio_existente_devuelve_200(self):
        # Regresión: editar un espacio no debe chocar consigo mismo (id/nombre únicos)
        res = self.client.put("/api/espacios/11/", {
            "nombre": "Sala 1 / Capacidad 50", "capacidad": 45, "activo": False,
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertFalse(res.data["activo"])
        res = self.client.patch("/api/espacios/11/", {"activo": True}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)

    def test_editar_reserva_existente_devuelve_200(self):
        # Regresión: la reserva editada no debe chocar con su propio horario
        res = self.client.put("/api/reservas/1/", {
            "usuario": 1, "espacio": 1, "fecha": "2026-12-15",
            "hora_inicio": "18:00", "hora_fin": "20:00",
            "cantidad_personas": 30, "estado": "CANCELADA",
        }, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertEqual(res.data["estado"], "CANCELADA")


class VistaBaseDatosTests(APITestCase):
    """La página /admin/base-datos/ solo es visible para usuarios del admin."""

    fixtures = ["datos_iniciales"]

    def test_anonimo_es_redirigido_al_login(self):
        res = self.client.get("/admin/base-datos/")
        self.assertEqual(res.status_code, 302)
        self.assertIn("/admin/login/", res["Location"])

    def test_staff_ve_tablas_y_datos(self):
        get_user_model().objects.create_superuser("profe", password="clave-segura-123")
        self.client.login(username="profe", password="clave-segura-123")
        res = self.client.get("/admin/base-datos/")
        self.assertEqual(res.status_code, 200)
        html = res.content.decode()
        self.assertIn("reservas_reserva", html)
        self.assertIn("Cancha 1 / Fútbol 11", html)
