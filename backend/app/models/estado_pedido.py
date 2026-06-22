from typing import Optional, TYPE_CHECKING, List
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.pedido import Pedido
    from app.models.historial_estado_pedido import HistorialEstadoPedido


class EstadoPedido(SQLModel, table=True):
    __tablename__ = "estados_pedido"

    codigo: str = Field(primary_key=True, max_length=20)

    descripcion: str = Field(nullable=False, max_length=80)

    orden: int = Field(nullable=False)

    es_terminal: bool = Field(nullable=False)

    # ✔ 1 a N con Pedido
    pedidos: List["Pedido"] = Relationship(
        back_populates="estado"
    )

    # ✔ 1 a N con Historial (estado_desde)
    historial_desde: List["HistorialEstadoPedido"] = Relationship(
        back_populates="estado_desde_rel",
        sa_relationship_kwargs={
            "foreign_keys": "[HistorialEstadoPedido.estado_desde]"
        }
    )

    # ✔ 1 a N con Historial (estado_hacia)
    historial_hacia: List["HistorialEstadoPedido"] = Relationship(
        back_populates="estado_hacia_rel",
        sa_relationship_kwargs={
            "foreign_keys": "[HistorialEstadoPedido.estado_hacia]"
        }
    )