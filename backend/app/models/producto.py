from typing import Optional, List, TYPE_CHECKING
from datetime import datetime
from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import ARRAY, TEXT

from app.models.producto_categoria import ProductoCategoria
from app.models.producto_ingrediente import ProductoIngrediente

if TYPE_CHECKING:
    from app.models.categoria import Categoria
    from app.models.ingrediente import Ingrediente
    from app.models.detalle_pedido import DetallePedido
    from app.models.unidad_medida import UnidadMedida


class Producto(SQLModel, table=True):
    __tablename__ = "producto"
    
    id: Optional[int] = Field(default=None, primary_key=True)

    nombre: str
    descripcion: Optional[str] = None
    precio_base: float
    stock_cantidad: int = 0  
    imagenes_url: Optional[List[str]] = Field(
        default=None,
        sa_column=Column(ARRAY(TEXT))
    )

    disponible: bool = True

    # ✅ NUEVO: Unidad de medida
    unidad_medida_id: Optional[int] = Field(
        default=None,
        foreign_key="unidades_medida.id"
    )

    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    deleted_at: Optional[datetime] = None

    # Relaciones (con strings para evitar imports circulares)
    categorias: List["Categoria"] = Relationship(
        back_populates="productos",
        link_model=ProductoCategoria
    )

    ingredientes: List["Ingrediente"] = Relationship(
        back_populates="productos",
        link_model=ProductoIngrediente
    )
    
    detalles: List["DetallePedido"] = Relationship(back_populates="producto")
    
    
    unidad_medida: Optional["UnidadMedida"] = Relationship(back_populates="productos")