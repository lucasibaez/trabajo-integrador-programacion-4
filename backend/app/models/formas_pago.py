from typing import Optional, List
from sqlmodel import SQLModel, Field, Relationship


class FormaPago(SQLModel, table=True):
    __tablename__ = "formas_pago"

    codigo: str = Field(primary_key=True)
    descripcion: str
    habilitado: bool = Field(
        default=True,
        nullable=False
    )

    pedidos: List["Pedido"] = Relationship(back_populates="forma_pago")


from app.models.pedido import Pedido