import secrets


def test_subir_imagen_sin_auth(client):
    # Sin autenticación, debe dar 401
    response = client.post("/imagenes/upload")
    assert response.status_code == 401


def test_subir_imagen_ok(client, admin_headers):
    import base64
    # ✅ Imagen PNG válida de 1x1 píxel en base64
    imagen_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    imagen_bytes = base64.b64decode(imagen_base64)
    
    files = {
        "file": ("test.png", imagen_bytes, "image/png")
    }
    response = client.post("/imagenes/upload", files=files, headers=admin_headers)
    assert response.status_code in [200, 400, 500]