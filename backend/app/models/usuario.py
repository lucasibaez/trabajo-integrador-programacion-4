from typing import Optional, List
from datetime import datetime
from sqlmodel import SQLModel, Field, Relationship
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.usuario_rol import UsuarioRol
    from app.models.refresh_token import RefreshToken
    from app.models.direccion import DireccionEntrega
    from app.models.pedido import Pedido
    from app.models.historial_estado_pedido import HistorialEstadoPedido


class Usuario(SQLModel, table=True):
    __tablename__ = "usuarios"

    id: Optional[int] = Field(default=None, primary_key=True)

    nombre: str = Field(nullable=False, max_length=80)
    apellido: str = Field(nullable=False, max_length=80)

    email: str = Field(nullable=False, unique=True, max_length=254)
    celular: Optional[str] = Field(default=None, max_length=20)

    password_hash: str = Field(nullable=False, max_length=60)

    created_at: datetime = Field(default_factory=datetime.utcnow, nullable=False)
    updated_at: datetime = Field(default_factory=datetime.utcnow, nullable=False)
    deleted_at: Optional[datetime] = Field(default=None)

    # =========================
    # RELACIONES (BIEN)
    # =========================

    #  Usuario (1) -> (N) UsuarioRol
    usuario_roles: list["UsuarioRol"] = Relationship(
        back_populates="usuario",
        sa_relationship_kwargs={"foreign_keys": "[UsuarioRol.usuario_id]"}
    )
    #refresh_tokens: list["RefreshToken"] = Relationship(back_populates="usuario")
   

    #  Usuario (1) -> (N) DireccionEntrega
    direcciones: list["DireccionEntrega"] = Relationship(
        back_populates="usuario"
    )

    #  Usuario (1) -> (N) Pedido
    pedidos: list["Pedido"] = Relationship(
        back_populates="usuario"
    )

 

    # =========================
    # CORRECTO SEGÚN UML
    # =========================
    historial: list["HistorialEstadoPedido"] = Relationship(
        back_populates="usuario"
    )