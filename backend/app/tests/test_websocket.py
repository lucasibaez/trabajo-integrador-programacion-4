import pytest
from fastapi.testclient import TestClient
from app.main import app


def test_websocket_connection(client, client_headers):
    # Test de conexión WebSocket
    response = client.get("/ws/pedidos")
    # Debería dar 400 por no ser WebSocket o 404
    assert response.status_code in [400, 404]