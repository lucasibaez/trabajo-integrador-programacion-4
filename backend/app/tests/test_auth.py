import secrets
import pytest  # ← AGREGAR ESTE IMPORT


def test_register_ok(client):
    email = f"register_{secrets.token_hex(4)}@test.com"
    password = "MiPass123!"
    
    response = client.post("/auth/register", json={
        "nombre": "Test",
        "apellido": "User",
        "email": email,
        "password": password
    })
    assert response.status_code == 200
    assert response.json()["message"] == "Usuario creado correctamente"


def test_register_duplicate_email(client):
    email = f"duplicate_{secrets.token_hex(4)}@test.com"
    
    # Primer registro
    client.post("/auth/register", json={
        "nombre": "Test",
        "apellido": "User",
        "email": email,
        "password": "12345678"
    })
    
    # Segundo registro con mismo email
    response = client.post("/auth/register", json={
        "nombre": "Test2",
        "apellido": "User2",
        "email": email,
        "password": "12345678"
    })
    assert response.status_code == 400
    assert "Email ya registrado" in response.json()["detail"]


def test_login_ok(client):
    email = f"login_{secrets.token_hex(4)}@test.com"
    password = "MiPass123!"
    
    client.post("/auth/register", json={
        "nombre": "Login",
        "apellido": "Test",
        "email": email,
        "password": password
    })
    
    response = client.post("/auth/login", json={
        "email": email,
        "password": password
    })
    assert response.status_code == 200
    assert response.json()["message"] == "Login exitoso"
    assert "access_token" in response.cookies


def test_login_invalid(client):
    response = client.post("/auth/login", json={
        "email": "noexiste@test.com",
        "password": "cualquiercosa"
    })
    assert response.status_code == 401
    assert "Credenciales inválidas" in response.json()["detail"]


def test_logout(client, client_headers):
    response = client.post("/auth/logout", headers=client_headers)
    assert response.status_code == 200
    assert response.json()["message"] == "Logout exitoso"


def test_me_authenticated(client, client_user_data, client_headers):
    response = client.get("/auth/me", headers=client_headers)
    assert response.status_code == 200
    assert response.json()["email"] == client_user_data["email"]


def test_me_unauthenticated(client):
    response = client.get("/auth/me")
    assert response.status_code == 401


# =========================================================
# RATE LIMITING TESTS (SALTADOS PORQUE ESTÁN DESACTIVADOS EN TESTS)
# =========================================================
@pytest.mark.skip(reason="Rate limiting desactivado para tests")
def test_rate_limit_login_failures(client):
    """5 intentos fallidos en 15 minutos"""
    for i in range(5):
        response = client.post("/auth/login", json={
            "email": f"fail{i}@test.com",
            "password": "wrong"
        })
        assert response.status_code == 401
    
    response = client.post("/auth/login", json={
        "email": "fail5@test.com",
        "password": "wrong"
    })
    assert response.status_code == 429
    assert "Demasiados intentos" in response.json()["detail"]


@pytest.mark.skip(reason="Rate limiting desactivado para tests")
def test_rate_limit_register_failures(client):
    """5 intentos fallidos en 15 minutos (registro con email existente)"""
    email = f"rate_register_{secrets.token_hex(4)}@test.com"
    
    client.post("/auth/register", json={
        "nombre": "Rate",
        "apellido": "Test",
        "email": email,
        "password": "12345678"
    })
    
    for i in range(5):
        response = client.post("/auth/register", json={
            "nombre": "Rate2",
            "apellido": "Test2",
            "email": email,
            "password": "12345678"
        })
        assert response.status_code == 400
    
    response = client.post("/auth/register", json={
        "nombre": "Rate3",
        "apellido": "Test3",
        "email": email,
        "password": "12345678"
    })
    assert response.status_code == 429
    assert "Demasiados intentos" in response.json()["detail"]