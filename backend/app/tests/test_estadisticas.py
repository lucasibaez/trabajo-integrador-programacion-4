import secrets


def test_resumen_ok(client, admin_headers):
    response = client.get("/estadisticas/resumen", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert "ventas_hoy" in data
    assert "ticket_promedio" in data
    assert "pedidos_activos" in data
    assert "mes_actual" in data
    assert "total_pedidos" in data


def test_resumen_solo_admin(client, client_headers):
    response = client.get("/estadisticas/resumen", headers=client_headers)
    assert response.status_code == 403


def test_ventas_periodo_ok(client, admin_headers):
    response = client.get(
        "/estadisticas/ventas?desde=2026-01-01&hasta=2026-12-31&agrupacion=day",
        headers=admin_headers
    )
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_productos_top_ok(client, admin_headers):
    response = client.get("/estadisticas/productos-top?limit=5", headers=admin_headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_pedidos_por_estado_ok(client, admin_headers):
    response = client.get("/estadisticas/pedidos-por-estado", headers=admin_headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)