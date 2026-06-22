# app/schemas/rol.py

from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class RolBase(BaseModel):
    codigo: str = Field(
        ...,
        max_length=20,
        description="Código único del rol"
    )

    nombre: str = Field(
        ...,
        max_length=50,
        description="Nombre del rol"
    )

    descripcion: Optional[str] = Field(
        default=None,
        description="Descripción del rol"
    )


class RolCreate(RolBase):
    pass


class RolResponse(RolBase):
    model_config = ConfigDict(from_attributes=True)