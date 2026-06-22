from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, TYPE_CHECKING
from datetime import datetime

if TYPE_CHECKING:
    from app.models.unidad_medida import UnidadMedida


class ProductoIngrediente(SQLModel, table=True):
    __tablename__ = "productoingrediente"

    producto_id: Optional[int] = Field(
        default=None, foreign_key="producto.id", primary_key=True
    )
    ingrediente_id: Optional[int] = Field(
        default=None, foreign_key="ingrediente.id", primary_key=True
    )
    es_removible: bool = False
    
   
    cantidad: Optional[float] = Field(default=None)
    unidad_medida_id: Optional[int] = Field(
        default=None,
        foreign_key="unidades_medida.id"
    )
    
    created_at: datetime = Field(default_factory=datetime.utcnow)

   
    unidad_medida: Optional["UnidadMedida"] = Relationship(back_populates="ingredientes")