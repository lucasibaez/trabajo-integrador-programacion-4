from datetime import datetime
from typing import Optional
from sqlmodel import SQLModel, Field, Relationship

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.usuario import Usuario
    from app.models.pedido import Pedido
    


class DireccionEntrega(SQLModel, table=True):
    __tablename__ = "direcciones_entrega"

    # =========================
    # PK
    # =========================
    id: Optional[int] = Field(default=None, primary_key=True)

    # =========================
    # FK
    # =========================
    usuario_id: int = Field(
        foreign_key="usuarios.id",
        nullable=False
    )

    # =========================
    # DIRECCIÓN
    # =========================
    alias: str = Field(max_length=50, nullable=False)

    linea1: str = Field(nullable=False)  # calle, número, etc.
    linea2: Optional[str] = Field(default=None)

    ciudad: str = Field(max_length=100, nullable=False)
    provincia: Optional[str] = Field(max_length=100, default=None)
    codigo_postal: Optional[str] = Field(max_length=10, default=None)

    # =========================
    # GEOLOCALIZACIÓN
    # =========================
    latitud: Optional[float] = Field(default=None)
    longitud: Optional[float] = Field(default=None)

    # =========================
    # PRINCIPAL
    # =========================
    es_principal: bool = Field(default=False, nullable=False)

    # =========================
    # AUDITORÍA
    # =========================
    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        nullable=False
    )

    updated_at: datetime = Field(
        default_factory=datetime.utcnow,
        nullable=False
    )

    deleted_at: Optional[datetime] = Field(default=None)

    # =========================
    # RELACIÓN
    # =========================
    usuario: "Usuario" = Relationship(back_populates="direcciones")
    pedidos: list["Pedido"] = Relationship(back_populates="direccion")
