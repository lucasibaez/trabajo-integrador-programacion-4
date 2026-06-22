from pydantic import BaseModel
from typing import Optional


# ======================
# CREATE
# ======================
class IngredienteCreate(BaseModel):
    nombre: str
    descripcion: Optional[str] = None
    es_alergeno: bool = False
    stock_cantidad: int = 0
    unidad_medida_id: Optional[int] = None  # ✅ AGREGADO


# ======================
# READ
# ======================
class IngredienteRead(BaseModel):
    id: int
    nombre: str
    descripcion: Optional[str]
    es_alergeno: bool
    stock_cantidad: int
    unidad_medida_id: Optional[int] = None  # ✅ AGREGADO

    class Config:
        from_attributes = True


# ======================
# UPDATE
# ======================
class IngredienteUpdate(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    es_alergeno: Optional[bool] = None
    stock_cantidad: Optional[int] = None
    unidad_medida_id: Optional[int] = None  # ✅ AGREGADO