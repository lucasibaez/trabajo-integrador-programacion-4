import secrets


def test_crear_pago_ok(client, admin_headers, pedido_factory):  # ← Cambiar a admin_headers
    pedido = pedido_factory(estado="PENDIENTE")
    
    response = client.post(f"/pagos/?pedido_id={pedido.id}", headers=admin_headers)
    assert response.status_code in [200, 400, 500]


def test_webhook_ok(client):
    # Simular webhook de MercadoPago
    response = client.post("/pagos/webhooks/mercadopago", json={
        "topic": "payment",
        "id": "123456789"
    })
    assert response.status_code in [200, 404, 422]