from datetime import datetime
from typing import Optional, TYPE_CHECKING, List

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column, ForeignKey

if TYPE_CHECKING:
    from app.models.usuario import Usuario
    from app.models.direccion import DireccionEntrega
    from app.models.estado_pedido import EstadoPedido
    from app.models.detalle_pedido import DetallePedido
    from app.models.historial_estado_pedido import HistorialEstadoPedido
    from app.models.formas_pago import FormaPago
    from app.models.pago import Pago


class Pedido(SQLModel, table=True):
    __tablename__ = "pedidos"

    id: Optional[int] = Field(default=None, primary_key=True)

    usuario_id: int = Field(
        sa_column=Column(ForeignKey("usuarios.id"), nullable=False)
    )

    
    direccion_id: Optional[int] = Field(
        default=None,
        sa_column=Column(ForeignKey("direcciones_entrega.id", ondelete="SET NULL"))
    )

   
    estado_codigo: str = Field(
        sa_column=Column(ForeignKey("estados_pedido.codigo"), nullable=False)
    )

  
    forma_pago_codigo: str = Field(
        sa_column=Column(ForeignKey("formas_pago.codigo"), nullable=False)
    )

    subtotal: float
    descuento: float = 0.0
    costo_envio: float = 50.0
    total: float

    notas: Optional[str] = None

    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    deleted_at: Optional[datetime] = None

    # =========================
    # RELACIONES
    # =========================

   
    usuario: "Usuario" = Relationship(back_populates="pedidos")

    
    direccion: "DireccionEntrega" = Relationship(back_populates="pedidos")

    
    estado: "EstadoPedido" = Relationship(back_populates="pedidos")

    
    forma_pago: "FormaPago" = Relationship(back_populates="pedidos")

    
    detalles: List["DetallePedido"] = Relationship(
        back_populates="pedido"
    )

    
    historial: List["HistorialEstadoPedido"] = Relationship(
        back_populates="pedido"
    )
    pagos: List["Pago"] = Relationship(back_populates="pedido")
