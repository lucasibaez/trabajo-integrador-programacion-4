from typing import List, Optional
from sqlmodel import SQLModel

from datetime import datetime
# =========================================================
# CREATE
# =========================================================
class DetallePedidoCreate(SQLModel):
    producto_id: int
    cantidad: int
    personalizacion: Optional[List[int]] = []


# =========================================================
# READ
# =========================================================
class DetallePedidoRead(SQLModel):
    id: int
    pedido_id: int
    producto_id: int

    cantidad: int

    nombre_snapshot: str
    precio_snapshot: float
    subtotal_snapshot: float

    personalizacion: List[int] = []

    created_at: datetime