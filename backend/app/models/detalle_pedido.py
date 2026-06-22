from typing import Optional, List, TYPE_CHECKING
from datetime import datetime
from sqlmodel import Field
from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column, ForeignKey
from sqlalchemy.dialects.postgresql import ARRAY, INTEGER

if TYPE_CHECKING:
    from app.models.pedido import Pedido
    from app.models.producto import Producto


class DetallePedido(SQLModel, table=True):
    __tablename__ = "detalles_pedido"
    created_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
    # =========================
    # PK
    # =========================
    id: Optional[int] = Field(default=None, primary_key=True)

    # =========================
    # FK
    # =========================
    pedido_id: int = Field(
        sa_column=Column(ForeignKey("pedidos.id", ondelete="CASCADE"), nullable=False)
    )

    producto_id: int = Field(
        sa_column=Column(ForeignKey("producto.id", ondelete="RESTRICT"), nullable=False)
    )

    # =========================
    # CANTIDAD
    # =========================
    cantidad: int = Field(nullable=False, ge=1)

    # =========================
    # SNAPSHOT (lo que se guarda en el momento de compra)
    # =========================
    nombre_snapshot: Optional[str] = Field(default=None, max_length=200)

    precio_snapshot: Optional[float] = Field(default=None, ge=0)

    subtotal_snapshot: Optional[float] = Field(default=None, ge=0)

    # =========================
    # PERSONALIZACIÓN
    # =========================
    personalizacion: Optional[List[int]] = Field(
        default=None,
        sa_column=Column(ARRAY(INTEGER))
    )

    # =========================
    # RELACIONES
    # =========================
    pedido: "Pedido" = Relationship(back_populates="detalles")
    producto: "Producto" = Relationship(back_populates="detalles")