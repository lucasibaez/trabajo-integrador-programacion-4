import os
import mercadopago

sdk = mercadopago.SDK(os.getenv("MP_ACCESS_TOKEN"))


def crear_preferencia(pedido_id: int, monto: float, external_reference: str = None):
    if not external_reference:
        external_reference = f"PED-{pedido_id}"
    
    # 👇 OBTIENE LA URL DEL FRONTEND DESDE .env
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
    NOTIFICATION_URL = os.getenv("MP_NOTIFICATION_URL")
    
    preference_data = {
        "items": [
            {
                "title": f"Pedido #{pedido_id}",
                "quantity": 1,
                "unit_price": float(monto),
                "currency_id": "ARS"
            }
        ],
        "external_reference": external_reference,
        "notification_url": NOTIFICATION_URL,
        "back_urls": {
            "success": f"{FRONTEND_URL}/pago/exito",
            "failure": f"{FRONTEND_URL}/pago/fallo",
            "pending": f"{FRONTEND_URL}/pago/pendiente"
        }
    }

    print("📤 Enviando a MP:", preference_data)
    
    result = sdk.preference().create(preference_data)
    
    print("📥 Respuesta MP:", result)
    
    if result.get("status") != 201:
        error = result.get("response", {}).get("message", result.get("message", "Error desconocido"))
        raise Exception(f"Mercado Pago: {error}")
    
    return result["response"]