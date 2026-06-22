from typing import Optional
from sqlmodel import SQLModel


# =========================================================
# CREATE
# =========================================================
class DireccionCreate(SQLModel):

    alias: str
    linea1: str
    linea2: Optional[str] = None
    ciudad: str
    provincia: Optional[str] = None
    codigo_postal: Optional[str] = None
    latitud: Optional[float] = None
    longitud: Optional[float] = None
    es_principal: bool = False


# =========================================================
# UPDATE
# =========================================================
class DireccionUpdate(SQLModel):

    alias: str
    linea1: str
    linea2: Optional[str] = None
    ciudad: str
    provincia: Optional[str] = None
    codigo_postal: Optional[str] = None
    latitud: Optional[float] = None
    longitud: Optional[float] = None
    es_principal: bool = False


# =========================================================
# READ
# =========================================================
class DireccionRead(SQLModel):

    id: int
    usuario_id: int
    alias: str
    linea1: str
    linea2: Optional[str] = None
    ciudad: str
    provincia: Optional[str]
    codigo_postal: Optional[str]
    es_principal: bool