from sqlmodel import Session, select

from app.models.detalle_pedido import DetallePedido


class DetallePedidoRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================
    # CREATE
    # =========================
    def crear(self, detalle: DetallePedido):
        self.session.add(detalle)
        return detalle

    # =========================
    # LISTAR POR PEDIDO
    # =========================
    def listar_por_pedido(self, pedido_id: int):
        statement = select(DetallePedido).where(
            DetallePedido.pedido_id == pedido_id
        )

        return self.session.exec(statement).all()

    # =========================
    # GET BY ID
    # =========================
    def obtener_por_id(self, detalle_id: int):
        return self.session.get(DetallePedido, detalle_id)