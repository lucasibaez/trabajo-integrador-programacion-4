from fastapi import HTTPException
from sqlmodel import Session

from app.core.unit_of_work import UnitOfWork

from app.models.detalle_pedido import DetallePedido

from app.repositorios.detalle_pedido_repository import DetallePedidoRepository
from app.repositorios.producto_repository import ProductoRepository

from app.schemas.detalle_pedido import DetallePedidoCreate


class DetallePedidoService:

    def __init__(self):
        self.repo = None
        self.producto_repo = None

    # =====================================
    # CREATE DETALLE (CORE DEL SISTEMA)
    # =====================================
    def crear_detalle(self, session: Session, data: DetallePedidoCreate):

        self.repo = DetallePedidoRepository(session)
        self.producto_repo = ProductoRepository(session)

        with UnitOfWork(session):

            # 1. buscar producto
            producto = self.producto_repo.obtener_por_id(data.producto_id)

            if not producto or producto.deleted_at is not None:
                raise HTTPException(
                    status_code=404,
                    detail="Producto no encontrado"
                )

            # 2. validar stock
            if producto.stock_cantidad < data.cantidad:
                raise HTTPException(
                    status_code=400,
                    detail="Stock insuficiente"
                )

            # 3. SNAPSHOT (OBLIGATORIO PARA PARCIAL)
            nombre_snapshot = producto.nombre
            precio_snapshot = producto.precio_base
            subtotal_snapshot = precio_snapshot * data.cantidad

            # 4. crear detalle INMUTABLE
            detalle = DetallePedido(
                pedido_id=data.pedido_id,
                producto_id=data.producto_id,
                cantidad=data.cantidad,

                # SNAPSHOTS (CLAVE DEL PARCIAL)
                nombre_snapshot=nombre_snapshot,
                precio_snapshot=precio_snapshot,
                subtotal_snapshot=subtotal_snapshot,

                # si no existe personalización, queda lista vacía
                personalizacion=getattr(data, "personalizacion", [])
            )

            self.repo.crear(detalle)

            session.flush()

            return detalle