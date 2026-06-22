from typing import Optional
from datetime import date, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlmodel import Session

from app.core.db import get_session
from app.core.dependencies import get_current_user, require_roles

from app.schemas.estadisticas import (
    ResumenResponse,
    VentasPeriodoItem,
    ProductoTopItem,
    PedidosEstadoItem,
    IngresosFormaPagoItem
)

from app.services.estadistica_service import (
    get_resumen_service,
    get_ventas_periodo_service,
    get_productos_top_service,
    get_pedidos_por_estado_service,
    get_ingresos_por_forma_pago_service
)

router = APIRouter(
    prefix="/estadisticas",
    tags=["Estadísticas"]
)


# =========================================================
# RESUMEN (KPIs)
# =========================================================
@router.get("/resumen", response_model=ResumenResponse)
def get_resumen(
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    """KPIs: ventas hoy, ticket promedio, pedidos activos, mes actual"""
    return get_resumen_service(session)


# =========================================================
# VENTAS POR PERIODO
# =========================================================
@router.get("/ventas", response_model=list[VentasPeriodoItem])
def get_ventas_periodo(
    desde: date = Query(..., description="Fecha inicio (YYYY-MM-DD)"),
    hasta: date = Query(..., description="Fecha fin (YYYY-MM-DD)"),
    agrupacion: str = Query("day", description="day, week, month"),
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    if desde > hasta:
        raise HTTPException(400, "La fecha 'desde' no puede ser mayor que 'hasta'")
    
    # Limitar rango para evitar consultas muy grandes
    if (hasta - desde).days > 365:
        raise HTTPException(400, "El rango máximo es de 365 días")
    
    return get_ventas_periodo_service(session, desde, hasta, agrupacion)


# =========================================================
# TOP PRODUCTOS
# =========================================================
@router.get("/productos-top", response_model=list[ProductoTopItem])
def get_productos_top(
    limit: int = Query(5, ge=1, le=50, description="Cantidad de productos a mostrar"),
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    return get_productos_top_service(session, limit)


# =========================================================
# PEDIDOS POR ESTADO
# =========================================================
@router.get("/pedidos-por-estado", response_model=list[PedidosEstadoItem])
def get_pedidos_por_estado(
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    return get_pedidos_por_estado_service(session)


# =========================================================
# INGRESOS POR FORMA DE PAGO
# =========================================================
@router.get("/ingresos", response_model=list[IngresosFormaPagoItem])
def get_ingresos_por_forma_pago(
    desde: date = Query(..., description="Fecha inicio (YYYY-MM-DD)"),
    hasta: date = Query(..., description="Fecha fin (YYYY-MM-DD)"),
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    if desde > hasta:
        raise HTTPException(400, "La fecha 'desde' no puede ser mayor que 'hasta'")
    
    return get_ingresos_por_forma_pago_service(session, desde, hasta)