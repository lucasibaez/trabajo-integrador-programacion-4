from datetime import date, datetime
from fastapi import HTTPException
from sqlmodel import Session

from app.repositorios.estadistica_repository import EstadisticaRepository
from app.schemas.estadisticas import (
    ResumenResponse,
    VentasPeriodoItem,
    ProductoTopItem,
    PedidosEstadoItem,
    IngresosFormaPagoItem
)


class EstadisticaService:

    def __init__(self):
        pass

    def get_resumen(self, session: Session) -> ResumenResponse:
        repo = EstadisticaRepository(session)
        data = repo.get_resumen()
        return ResumenResponse(**data)

    def get_ventas_periodo(self, session: Session, desde: date, hasta: date, agrupacion: str = "day"):
        repo = EstadisticaRepository(session)
        data = repo.get_ventas_periodo(desde, hasta, agrupacion)
        return [VentasPeriodoItem(**item) for item in data]

    def get_productos_top(self, session: Session, limit: int = 5):
        repo = EstadisticaRepository(session)
        data = repo.get_productos_top(limit)
        return [ProductoTopItem(**item) for item in data]

    def get_pedidos_por_estado(self, session: Session):
        repo = EstadisticaRepository(session)
        data = repo.get_pedidos_por_estado()
        return [PedidosEstadoItem(**item) for item in data]

    def get_ingresos_por_forma_pago(self, session: Session, desde: date, hasta: date):
        repo = EstadisticaRepository(session)
        data = repo.get_ingresos_por_forma_pago(desde, hasta)
        return [IngresosFormaPagoItem(**item) for item in data]


_service = EstadisticaService()


def get_resumen_service(session: Session):
    return _service.get_resumen(session)


def get_ventas_periodo_service(session: Session, desde: date, hasta: date, agrupacion: str = "day"):
    return _service.get_ventas_periodo(session, desde, hasta, agrupacion)


def get_productos_top_service(session: Session, limit: int = 5):
    return _service.get_productos_top(session, limit)


def get_pedidos_por_estado_service(session: Session):
    return _service.get_pedidos_por_estado(session)


def get_ingresos_por_forma_pago_service(session: Session, desde: date, hasta: date):
    return _service.get_ingresos_por_forma_pago(session, desde, hasta)