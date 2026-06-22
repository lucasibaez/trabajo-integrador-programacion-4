from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session, select
from datetime import datetime
from app.core.db import get_session
from app.core.dependencies import get_current_user

from app.services.pago_service import PagoService
from app.repositorios.pago_repository import PagoRepository
from app.models.pago import Pago

router = APIRouter(prefix="/pagos", tags=["Pagos"])

pago_service = PagoService()


# =========================================================
# CREAR PAGO
# =========================================================
@router.post("/")
def crear_pago(
    pedido_id: int,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):
    return pago_service.crear_pago(session, pedido_id, user)


# =========================================================
# LISTAR PAGOS DE UN PEDIDO
# =========================================================
@router.get("/pedido/{pedido_id}")
def listar_pagos(pedido_id: int, session: Session = Depends(get_session)):
    repo = PagoRepository(session)
    return repo.listar_por_pedido(pedido_id)


# =========================================================
# CAMBIAR ESTADO DE PAGO (SIMULACIÓN / WEBHOOK)
# =========================================================
@router.put("/{pago_id}/estado")
def cambiar_estado_pago(
    pago_id: int,
    estado: str,
    session: Session = Depends(get_session)
):
    return pago_service.cambiar_estado_pago(session, pago_id, estado)


# =========================================================
# WEBHOOK DE MERCADO PAGO
# =========================================================
@router.post("/webhooks/mercadopago")
async def webhook_mercadopago(request: Request, session: Session = Depends(get_session)):
    try:
        body_text = await request.body()
        print("=" * 60)
        print("📥 WEBHOOK RECIBIDO")
        print(f"📄 Body (text): {body_text.decode('utf-8') if body_text else 'VACÍO'}")
        
        if not body_text:
            print("⚠️ Body vacío - ignorando")
            return {"status": "ignored_empty_body"}
        
        try:
            body = await request.json()
        except Exception as e:
            print(f"⚠️ Body no es JSON válido: {e}")
            return {"status": "ignored_invalid_json"}
        
        query_params = request.query_params
        topic = query_params.get("topic")
        payment_id = query_params.get("id")
        
        print(f"🔍 topic: {topic}, id: {payment_id}")
        
        # Procesar merchant_order
        if topic == "merchant_order":
            import mercadopago
            import os
            sdk = mercadopago.SDK(os.getenv("MP_ACCESS_TOKEN"))
            order_response = sdk.merchant_order().get(payment_id)
            
            if order_response.get("status") == 200:
                order_data = order_response.get("response", {})
                payments = order_data.get("payments", [])
                if payments:
                    payment_id = payments[0].get("id")
                    topic = "payment"
                    print(f"🔄 Payment ID: {payment_id}")
        
        # Procesar pago
        if topic == "payment" and payment_id:
            import mercadopago
            import os
            sdk = mercadopago.SDK(os.getenv("MP_ACCESS_TOKEN"))
            payment_response = sdk.payment().get(payment_id)
            
            if payment_response.get("status") == 200:
                payment_data = payment_response.get("response", {})
                external_reference = payment_data.get("external_reference")
                status = payment_data.get("status")
                
                print(f"🔑 external_reference: {external_reference}")
                print(f"📊 status: {status}")
                
                if external_reference and status == "approved":
                    await pago_service.procesar_webhook_pago(
                        session,
                        payment_id,
                        external_reference
                    )
                    print(f"✅ Pedido procesado correctamente")
                else:
                    print(f"❌ external_reference vacío o status no es approved")
            else:
                print(f"❌ Error obteniendo pago: {payment_response}")
        else:
            print("⚠️ Notificación ignorada")
        
        return {"status": "ok"}
        
    except Exception as e:
        print(f"❌ Error en webhook: {e}")
        import traceback
        traceback.print_exc()
        return {"status": "error"}