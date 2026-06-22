from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime


# =========================================================
# KPI RESULTADOS
# =========================================================
class ResumenResponse(BaseModel):
    ventas_hoy: float = 0.0
    ticket_promedio: float = 0.0
    pedidos_activos: int = 0
    mes_actual: float = 0.0
    total_pedidos: int = 0
    total_ingresos: float = 0.0

    class Config:
        from_attributes = True


# =========================================================
# VENTAS POR PERIODO
# =========================================================
class VentasPeriodoItem(BaseModel):
    periodo: str  # '2025-01-15' o '2025-01' o '2025-W03'
    total_ventas: float = 0.0
    cantidad_pedidos: int = 0

    class Config:
        from_attributes = True


# =========================================================
# TOP PRODUCTOS
# =========================================================
class ProductoTopItem(BaseModel):
    producto_id: int
    nombre: str
    cantidad_vendida: int = 0
    ingresos: float = 0.0

    class Config:
        from_attributes = True


# =========================================================
# PEDIDOS POR ESTADO
# =========================================================
class PedidosEstadoItem(BaseModel):
    estado_codigo: str
    cantidad: int = 0

    class Config:
        from_attributes = True


# =========================================================
# INGRESOS POR FORMA DE PAGO
# =========================================================
class IngresosFormaPagoItem(BaseModel):
    forma_pago_codigo: str
    total: float = 0.0
    cantidad: int = 0

    class Config:
        from_attributes = True