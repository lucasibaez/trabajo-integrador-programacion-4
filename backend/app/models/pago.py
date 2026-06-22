from datetime import datetime
from typing import Optional, TYPE_CHECKING

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column, Integer, BigInteger, String, Numeric, DateTime, ForeignKey  # ✅ AGREGAR ForeignKey

if TYPE_CHECKING:
    from app.models.pedido import Pedido


class Pago(SQLModel, table=True):
    __tablename__ = "pagos"

    # =====================================================
    # PK
    # =====================================================
    id: Optional[int] = Field(default=None, primary_key=True)

    # =====================================================
    # FK Pedido (1 pedido -> N pagos)
    # =====================================================
    pedido_id: int = Field(
        sa_column=Column(ForeignKey("pedidos.id"), nullable=False)
    )

    pedido: "Pedido" = Relationship(back_populates="pagos")

    # =====================================================
    # MERCADO PAGO
    # =====================================================
    mp_payment_id: Optional[int] = Field(default=None, sa_column=Column(BigInteger))
    external_reference: str = Field(index=True, unique=True)

    mp_status: str = Field(nullable=False)  # approved, pending, rejected...
    mp_status_detail: Optional[str] = None

    payment_method_id: Optional[str] = None
    transaction_amount: float = Field(nullable=False)

    # =====================================================
    # AUDITORÍA
    # =====================================================
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)