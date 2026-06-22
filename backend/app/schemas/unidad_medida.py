from pydantic import BaseModel
from typing import Optional


class UnidadMedidaRead(BaseModel):
    id: int
    nombre: str
    simbolo: str
    tipo: str

    class Config:
        from_attributes = True


class UnidadMedidaCreate(BaseModel):
    nombre: str
    simbolo: str
    tipo: str