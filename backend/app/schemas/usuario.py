# app/schemas/usuario.py

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr


# =========================
# CREATE
# =========================
class UsuarioCreate(BaseModel):

    nombre: str
    apellido: str
    email: EmailStr
    celular: Optional[str] = None

    # Password PLANO
    password: str


# =========================
# RESPONSE
# =========================
class UsuarioResponse(BaseModel):

    id: int

    nombre: str
    apellido: str
    email: EmailStr
    celular: Optional[str]

    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


# =========================
# UPDATE
# =========================
class UsuarioUpdate(BaseModel):

    nombre: Optional[str] = None
    apellido: Optional[str] = None
    email: Optional[EmailStr] = None
    celular: Optional[str] = None