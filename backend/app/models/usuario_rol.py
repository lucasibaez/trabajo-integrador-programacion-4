from datetime import datetime
from typing import Optional, TYPE_CHECKING

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import PrimaryKeyConstraint

if TYPE_CHECKING:
    from app.models.usuario import Usuario
    from app.models.rol import Rol


class UsuarioRol(SQLModel, table=True):
    __tablename__ = "usuario_rol"

    # -------------------------
    # CAMPOS (FKs)
    # -------------------------
    usuario_id: int = Field(
        foreign_key="usuarios.id",
        nullable=False
    )

    rol_codigo: str = Field(
        foreign_key="roles.codigo",
        nullable=False
    )

    asignado_por_id: Optional[int] = Field(
        default=None,
        foreign_key="usuarios.id"
    )

    expires_at: Optional[datetime] = Field(default=None)

    created_at: datetime = Field(
        default_factory=datetime.utcnow,
        nullable=False
    )

    # -------------------------
    # PK COMPUESTA (UML)
    # -------------------------
    __table_args__ = (
        PrimaryKeyConstraint("usuario_id", "rol_codigo"),
    )

    # -------------------------
    # RELACIONES
    # -------------------------
    usuario: "Usuario" = Relationship(
        back_populates="usuario_roles",
        sa_relationship_kwargs={
            "foreign_keys": "[UsuarioRol.usuario_id]"
        }
    )

    rol: "Rol" = Relationship(
        back_populates="usuario_roles",
        sa_relationship_kwargs={
            "foreign_keys": "[UsuarioRol.rol_codigo]"
        }
    )