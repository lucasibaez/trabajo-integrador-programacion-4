# =========================================================
# producto_repository.py
# =========================================================

from sqlmodel import Session, select, update

from app.models.producto import Producto
from app.models.producto_categoria import ProductoCategoria
from app.models.producto_ingrediente import ProductoIngrediente


class ProductoRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================
    # CREATE
    # =========================
    def crear(self, producto: Producto):
        self.session.add(producto)
        return producto

    # =========================
    # GET BY ID
    # =========================
    def obtener_por_id(self, producto_id: int):
        return self.session.get(Producto, producto_id)

    # =========================
    # DELETE RELACIONES
    # =========================
    def eliminar_relaciones_categoria(self, producto_id: int):
        self.session.query(ProductoCategoria).filter(
            ProductoCategoria.producto_id == producto_id
        ).delete(synchronize_session=False)

    def eliminar_relaciones_ingrediente(self, producto_id: int):
        self.session.query(ProductoIngrediente).filter(
            ProductoIngrediente.producto_id == producto_id
        ).delete(synchronize_session=False)

    # =========================
    # STOCK OPERATIONS
    # =========================
    def reducir_stock(self, producto_id: int, cantidad: int) -> bool:

        stmt = update(Producto).where(
            Producto.id == producto_id,
            Producto.stock_cantidad >= cantidad,
            Producto.deleted_at.is_(None)
        ).values(
            stock_cantidad=Producto.stock_cantidad - cantidad
        )

        result = self.session.exec(stmt)
        self.session.flush()

        return result.rowcount > 0

    def aumentar_stock(self, producto_id: int, cantidad: int):

        stmt = update(Producto).where(
            Producto.id == producto_id,
            Producto.deleted_at.is_(None)
        ).values(
            stock_cantidad=Producto.stock_cantidad + cantidad
        )

        self.session.exec(stmt)
        self.session.flush()