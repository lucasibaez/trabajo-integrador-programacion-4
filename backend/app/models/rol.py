from typing import Optional, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.usuario_rol import UsuarioRol


class Rol(SQLModel, table=True):
    __tablename__ = "roles"

    codigo: str = Field(primary_key=True, max_length=20)
    nombre: str = Field(nullable=False, unique=True, max_length=50)
    descripcion: Optional[str] = Field(default=None)

    usuario_roles: list["UsuarioRol"] = Relationship(
        back_populates="rol"
    )