from typing import Optional, List, TYPE_CHECKING
from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.producto import Producto
    from app.models.producto_ingrediente import ProductoIngrediente


class UnidadMedida(SQLModel, table=True):
    __tablename__ = "unidades_medida"

    id: Optional[int] = Field(default=None, primary_key=True)

    nombre: str = Field(max_length=50, unique=True, nullable=False)
    simbolo: str = Field(max_length=10, unique=True, nullable=False)
    tipo: str = Field(max_length=20, nullable=False)  # peso, volumen, contable

    # Relaciones (con strings para evitar imports circulares)
    productos: List["Producto"] = Relationship(back_populates="unidad_medida")
    ingredientes: List["ProductoIngrediente"] = Relationship(back_populates="unidad_medida")