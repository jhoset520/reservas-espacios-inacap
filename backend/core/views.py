from django.contrib.admin.views.decorators import staff_member_required
from django.db import connection
from django.http import HttpResponse, JsonResponse
from django.utils.html import escape, format_html_join


def not_found(request, exception=None):
    """404 en JSON para cualquier ruta que no exista (con DEBUG=False)."""
    return JsonResponse({"detail": "Recurso no encontrado."}, status=404)


def server_error(request):
    """500 en JSON para errores fuera de DRF (con DEBUG=False)."""
    return JsonResponse({"detail": "Error interno del servidor."}, status=500)


# ---------------------------------------------------------------------------
# Página /admin/base-datos/: muestra la base de datos REAL desde el navegador.
# Consulta directamente el motor (PostgreSQL en Render) con SQL, sin pasar por
# los modelos de Django. Solo accesible para usuarios del panel admin (staff).
# ---------------------------------------------------------------------------
# Tablas propias del sistema; se muestra su contenido (últimas filas)
TABLAS_NEGOCIO = ["reservas_usuario", "reservas_espacio", "reservas_reserva"]


def _consultar(cursor, sql, params=None):
    """Ejecuta una consulta SQL y devuelve (columnas, filas)."""
    cursor.execute(sql, params or [])
    columnas = [c[0] for c in cursor.description]
    return columnas, cursor.fetchall()


def _tabla_html(columnas, filas):
    """Convierte columnas y filas en una tabla HTML (con los valores escapados)."""
    cabecera = format_html_join("", "<th>{}</th>", ((c,) for c in columnas))
    cuerpo = "".join(
        "<tr>" + "".join(f"<td>{escape('' if v is None else v)}</td>" for v in fila) + "</tr>"
        for fila in filas
    ) or f'<tr><td colspan="{len(columnas)}">(sin registros)</td></tr>'
    return f"<table><thead><tr>{cabecera}</tr></thead><tbody>{cuerpo}</tbody></table>"


@staff_member_required
def base_datos(request):
    """Muestra motor, versión, tablas con su cantidad de filas y el contenido de las tablas del negocio."""
    with connection.cursor() as cur:
        # 1. Motor y versión (prueba de que es PostgreSQL y no SQLite)
        if connection.vendor == "postgresql":
            cur.execute("SELECT version(), current_database()")
            version, base = cur.fetchone()
        else:
            cur.execute("SELECT sqlite_version()")
            version, base = f"SQLite {cur.fetchone()[0]}", "db.sqlite3 (desarrollo local)"

        # 2. Todas las tablas que existen en la base y cuántas filas tiene cada una
        tablas = sorted(connection.introspection.table_names(cur))
        conteos = []
        for nombre in tablas:
            cur.execute(f"SELECT COUNT(*) FROM {connection.ops.quote_name(nombre)}")
            conteos.append((nombre, cur.fetchone()[0]))

        # 3. Contenido de las tablas del negocio (máximo 50 filas cada una)
        secciones = []
        for nombre in TABLAS_NEGOCIO:
            if nombre in tablas:
                columnas, filas = _consultar(
                    cur, f"SELECT * FROM {connection.ops.quote_name(nombre)} ORDER BY id DESC LIMIT 50"
                )
                secciones.append(f"<h2>{escape(nombre)}</h2>{_tabla_html(columnas, filas)}")

    host = connection.settings_dict.get("HOST") or "local"  # solo el host: nunca la contraseña
    html = f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<title>Base de datos</title>
<style>
body{{font-family:system-ui,sans-serif;margin:24px;color:#18181b;background:#f4f4f5}}
table{{border-collapse:collapse;background:#fff;margin-bottom:24px;font-size:14px}}
th,td{{border:1px solid #d4d4d8;padding:6px 10px;text-align:left}}
th{{background:#18181b;color:#fff}} .info{{background:#fff;padding:12px 16px;border-radius:8px}}
</style></head><body>
<p><a href="/admin/">← Volver al admin</a></p>
<h1>Base de datos en la nube</h1>
<div class="info">
<p><strong>Motor:</strong> {escape(version)}</p>
<p><strong>Base:</strong> {escape(base)} &nbsp;·&nbsp; <strong>Host:</strong> {escape(host)}</p>
<p>Consulta SQL directa al motor (no pasa por los modelos de Django).</p>
</div>
<h2>Tablas ({len(tablas)})</h2>
{_tabla_html(["tabla", "filas"], conteos)}
{''.join(secciones)}
</body></html>"""
    return HttpResponse(html)
