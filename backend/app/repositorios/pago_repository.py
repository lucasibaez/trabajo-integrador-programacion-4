from sqlmodel import Session, select

from app.models.pago import Pago


class PagoRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================================================
    # CREATE
    # =========================================================
    def crear(self, pago: Pago):
        self.session.add(pago)
        return pago

    # =========================================================
    # GET BY ID
    # =========================================================
    def obtener_por_id(self, pago_id: int):
        return self.session.get(Pago, pago_id)

    # =========================================================
    # LISTAR POR PEDIDO
    # =========================================================
    def listar_por_pedido(self, pedido_id: int):
        statement = select(Pago).where(Pago.pedido_id == pedido_id)
        return self.session.exec(statement).all()

    # =========================================================
    # GET POR EXTERNAL REFERENCE (CLAVE PARA MERCADOPAGO)
    # =========================================================
    def obtener_por_external_reference(self, external_reference: str):
        statement = select(Pago).where(Pago.external_reference == external_reference)
        return self.session.exec(statement).first()

    # =========================================================
    # ACTUALIZAR ESTADO (WEBHOOK FUTURO)
    # =========================================================
    def actualizar_estado(self, pago: Pago, status: str, detail: str = None):
        pago.mp_status = status
        pago.mp_status_detail = detail
        self.session.add(pago)
        return pago