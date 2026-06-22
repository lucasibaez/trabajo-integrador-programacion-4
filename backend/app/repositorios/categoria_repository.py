# =========================================================
# categoria_repository.py
# =========================================================

from sqlalchemy.orm import selectinload
from sqlmodel import Session, select

from app.models.categoria import Categoria
from app.models.producto_categoria import ProductoCategoria


class CategoriaRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================================================
    # CREATE
    # =========================================================
    def crear(self, categoria: Categoria):
        self.session.add(categoria)
        return categoria

    # =========================================================
    # GET BY ID
    # =========================================================
    def obtener_por_id(self, categoria_id: int):
        statement = (
            select(Categoria)
            .where(Categoria.id == categoria_id)
            .options(
                selectinload(Categoria.subcategorias.and_(
                    Categoria.deleted_at.is_(None)
                ))
            )
        )
        return self.session.exec(statement).first()

    # =========================================================
    # LISTAR (SOLO PADRES)
    # =========================================================
    def listar(self, nombre=None, offset: int = 0, limit: int = 10):
        statement = (
            select(Categoria)
            .where(Categoria.deleted_at.is_(None))
            .where(Categoria.parent_id.is_(None))
            .options(
                selectinload(Categoria.subcategorias.and_(
                    Categoria.deleted_at.is_(None)
                ))
            )
        )

        if nombre:
            statement = statement.where(Categoria.nombre.contains(nombre))

        statement = statement.offset(offset).limit(limit)
        return self.session.exec(statement).all()

    # =========================================================
    # LISTAR TODAS (INCLUYE SUBCATEGORÍAS)
    # =========================================================
    # =========================================================
# LISTAR TODAS (INCLUYE SUBCATEGORÍAS)
# =========================================================
    def listar_todas(self):
        statement = (
        select(Categoria)
        .where(Categoria.deleted_at.is_(None))
        .where(Categoria.parent_id.is_(None))  # ← SOLO CATEGORÍAS PADRE
        .options(
            selectinload(Categoria.subcategorias.and_(
                Categoria.deleted_at.is_(None)
            ))
        )
    )
        return self.session.exec(statement).all()

    # =========================================================
    # DELETE RELACIONES PRODUCTO-CATEGORIA
    # =========================================================
    def eliminar_relaciones_producto(self, categoria_id: int):
        self.session.query(ProductoCategoria).filter(
            ProductoCategoria.categoria_id == categoria_id
        ).delete()