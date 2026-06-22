# archivo: app/repositorios/pedido_repository.py

from sqlmodel import Session, select
from sqlalchemy.orm import selectinload

from app.models.pedido import Pedido
from app.models.detalle_pedido import DetallePedido
from app.models.historial_estado_pedido import HistorialEstadoPedido


class PedidoRepository:

    def __init__(self, session: Session):
        self.session = session

    def crear(self, pedido: Pedido):
        self.session.add(pedido)
        return pedido

    def obtener_por_id(self, pedido_id: int):
        statement = (
            select(Pedido)
            .where(Pedido.id == pedido_id)
            .options(
                selectinload(Pedido.detalles),
                selectinload(Pedido.historial),
                selectinload(Pedido.direccion)   
            )
        )
        return self.session.exec(statement).first()

    def agregar_detalle(self, detalle: DetallePedido):
        self.session.add(detalle)
        return detalle

    def agregar_historial(self, historial: HistorialEstadoPedido):
        self.session.add(historial)
        return historial

    def listar(self, usuario_id: int | None = None):
        statement = (
            select(Pedido)
            .options(
                selectinload(Pedido.detalles),
                selectinload(Pedido.historial),
                selectinload(Pedido.direccion)  
            )
            .order_by(Pedido.created_at.desc())
        )

        if usuario_id is not None:
            statement = statement.where(Pedido.usuario_id == usuario_id)

        return self.session.exec(statement).all()

    def obtener_historial(self, pedido_id: int):
        statement = (
            select(HistorialEstadoPedido)
            .where(HistorialEstadoPedido.pedido_id == pedido_id)
            .order_by(HistorialEstadoPedido.created_at.asc())
        )
        return self.session.exec(statement).all()