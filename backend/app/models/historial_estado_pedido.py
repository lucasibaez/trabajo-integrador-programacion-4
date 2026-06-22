from datetime import datetime
from typing import Optional, TYPE_CHECKING

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column, ForeignKey

if TYPE_CHECKING:
    from app.models.pedido import Pedido
    from app.models.estado_pedido import EstadoPedido
    from app.models.usuario import Usuario


class HistorialEstadoPedido(SQLModel, table=True):
    __tablename__ = "historial_estado_pedido"

    id: Optional[int] = Field(default=None, primary_key=True)

    #  FK a Pedido (1 Pedido -> N Historial)
    pedido_id: int = Field(
        sa_column=Column(
            ForeignKey("pedidos.id", ondelete="CASCADE"),
            nullable=False
        )
    )

    #  Estado anterior
    estado_desde: Optional[str] = Field(
        default=None,
        sa_column=Column(ForeignKey("estados_pedido.codigo"))
    )

    #  Estado nuevo
    estado_hacia: str = Field(
        sa_column=Column(
            ForeignKey("estados_pedido.codigo"),
            nullable=False
        )
    )

    # Usuario que hizo el cambio
    usuario_id: Optional[int] = Field(
        default=None,
        sa_column=Column(ForeignKey("usuarios.id"))
    )

    motivo: Optional[str] = None

    created_at: datetime = Field(default_factory=datetime.utcnow)

    # =========================
    # RELACIONES
    # =========================

    # 
    pedido: "Pedido" = Relationship(
        back_populates="historial"
    )

    #  Estado DESDE
    estado_desde_rel: "EstadoPedido" = Relationship(
        back_populates="historial_desde",
        sa_relationship_kwargs={
            "foreign_keys": "[HistorialEstadoPedido.estado_desde]"
        }
    )

    #  Estado HACIA
    estado_hacia_rel: "EstadoPedido" = Relationship(
        back_populates="historial_hacia",
        sa_relationship_kwargs={
            "foreign_keys": "[HistorialEstadoPedido.estado_hacia]"
        }
    )

    #  Usuario
    usuario: "Usuario" = Relationship(
        back_populates="historial"
    )