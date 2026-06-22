import secrets
from datetime import datetime


def test_crear_pedido_ok(client, client_headers, producto_factory, db_session, client_user_data):
    # ✅ Crear una dirección de prueba
    from app.models.direccion import DireccionEntrega
    
    direccion = DireccionEntrega(
        usuario_id=client_user_data["id"],
        alias="Casa",
        linea1="Av. Siempreviva 123",
        ciudad="Buenos Aires",
        provincia="CABA",
        es_principal=True,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db_session.add(direccion)
    db_session.commit()
    db_session.refresh(direccion)
    
    direccion_id = direccion.id
    
    producto = producto_factory(stock=10)
    
    response = client.post("/pedidos/", json={
        "direccion_id": direccion_id,
        "forma_pago_codigo": "EFECTIVO",
        "notas": "Test pedido",
        "detalles": [
            {"producto_id": producto.id, "cantidad": 1, "personalizacion": []}
        ]
    }, headers=client_headers)
    
    assert response.status_code == 200
    data = response.json()
    assert data["estado_codigo"] == "PENDIENTE"
    assert data["total"] > 0


def test_crear_pedido_sin_stock(client, client_headers, producto_factory, db_session, client_user_data):
    # ✅ Crear una dirección de prueba
    from app.models.direccion import DireccionEntrega
    
    direccion = DireccionEntrega(
        usuario_id=client_user_data["id"],
        alias="Casa",
        linea1="Av. Siempreviva 123",
        ciudad="Buenos Aires",
        provincia="CABA",
        es_principal=True,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db_session.add(direccion)
    db_session.commit()
    db_session.refresh(direccion)
    
    direccion_id = direccion.id
    
    producto = producto_factory(stock=0)
    
    response = client.post("/pedidos/", json={
        "direccion_id": direccion_id,
        "forma_pago_codigo": "EFECTIVO",
        "notas": "Test sin stock",
        "detalles": [
            {"producto_id": producto.id, "cantidad": 1, "personalizacion": []}
        ]
    }, headers=client_headers)
    
    assert response.status_code == 200


def test_cambiar_estado_valido(client, admin_headers, pedido_factory):
    pedido = pedido_factory(estado="PENDIENTE")
    
    response = client.patch(
        f"/pedidos/{pedido.id}/estado?nuevo_estado=CONFIRMADO",
        headers=admin_headers
    )
    assert response.status_code == 200
    assert response.json()["estado_codigo"] == "CONFIRMADO"


def test_cambiar_estado_invalido(client, admin_headers, pedido_factory):
    pedido = pedido_factory(estado="ENTREGADO")
    
    response = client.patch(
        f"/pedidos/{pedido.id}/estado?nuevo_estado=CONFIRMADO",
        headers=admin_headers
    )
    assert response.status_code == 400
    assert "No se puede ENTREGADO → CONFIRMADO" in response.json()["detail"]


def test_cancelar_pedido_propio(client, client_headers, pedido_factory):
    pedido = pedido_factory(estado="PENDIENTE")
    
    # ✅ CORREGIDO: sin f=
    response = client.patch(
        f"/pedidos/{pedido.id}/estado?nuevo_estado=CANCELADO",
        headers=client_headers
    )
    assert response.status_code == 200
    assert response.json()["estado_codigo"] == "CANCELADO"


def test_historial_append_only(client, admin_headers, pedido_factory, admin_user_data):
    """Verifica que el historial sea append-only (solo se agregan registros)"""
    pedido = pedido_factory(estado="PENDIENTE", usuario_id=admin_user_data["id"])
    
    # Cambiar a CONFIRMADO
    response = client.patch(
        f"/pedidos/{pedido.id}/estado?nuevo_estado=CONFIRMADO",
        headers=admin_headers
    )
    assert response.status_code == 200
    
    # Cambiar a EN_PREP
    response = client.patch(
        f"/pedidos/{pedido.id}/estado?nuevo_estado=EN_PREP",
        headers=admin_headers
    )
    assert response.status_code == 200
    
    # Obtener historial
    response = client.get(f"/pedidos/{pedido.id}/historial", headers=admin_headers)
    assert response.status_code == 200
    
    historial = response.json()
    
    assert len(historial) >= 3
    assert historial[0]["estado_hacia"] == "PENDIENTE"
    assert historial[0]["estado_desde"] is None
    assert historial[1]["estado_hacia"] == "CONFIRMADO"
    assert historial[1]["estado_desde"] == "PENDIENTE"
    assert historial[2]["estado_hacia"] == "EN_PREP"
    assert historial[2]["estado_desde"] == "CONFIRMADO"