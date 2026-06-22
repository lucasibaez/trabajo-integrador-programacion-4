from backend.app.core.db import Session
from app.models.pago import Pago
from app.models.pedido import Pedido

session = Session()

# Ver últimos pagos
print("=== ÚLTIMOS PAGOS ===")
pagos = session.query(Pago).order_by(Pago.id.desc()).limit(5).all()
for pago in pagos:
    print(f"ID: {pago.id}, Pedido ID: {pago.pedido_id}, Estado: {pago.mp_status}, External Ref: {pago.external_reference}")

print("\n=== ÚLTIMOS PEDIDOS ===")
pedidos = session.query(Pedido).order_by(Pedido.id.desc()).limit(5).all()
for pedido in pedidos:
    print(f"ID: {pedido.id}, Estado: {pedido.estado_codigo}, Total: {pedido.total}")

session.close()