# =========================================================
# categoria_service.py
# =========================================================
from sqlalchemy.orm import selectinload
from sqlmodel import Session, select
from datetime import datetime
from fastapi import HTTPException
from sqlmodel import Session, select

from app.core.unit_of_work import UnitOfWork

from app.models.categoria import Categoria
from app.models.producto_categoria import ProductoCategoria
from app.models.producto import Producto

from app.repositorios.categoria_repository import CategoriaRepository
from app.schemas.categoria import CategoriaCreate, CategoriaUpdate


class CategoriaService:

    def __init__(self):
        pass

    # =========================================================
    # CREATE
    # =========================================================
    def crear_categoria(self, session: Session, data: CategoriaCreate):

        repo = CategoriaRepository(session)

        # ✅ VALIDACIÓN: Verificar si ya existe una categoría con ese nombre
        existe = session.exec(
            select(Categoria).where(
                Categoria.nombre == data.nombre,
                Categoria.deleted_at.is_(None)
            )
        ).first()

        if existe:
            raise HTTPException(
                status_code=400,
                detail=f"Ya existe una categoría con el nombre '{data.nombre}'"
            )

        # validar padre
        if data.parent_id is not None:

            parent = repo.obtener_por_id(data.parent_id)

            if not parent or parent.deleted_at is not None:
                raise HTTPException(
                    status_code=404,
                    detail="Categoría padre no encontrada"
                )

        with UnitOfWork(session) as uow:

            repo = CategoriaRepository(uow.session)

            categoria = Categoria(
                nombre=data.nombre,
                descripcion=data.descripcion,
                imagen_url=data.imagen_url,
                parent_id=data.parent_id
            )

            repo.crear(categoria)

            uow.session.flush()
            uow.session.refresh(categoria)

            return {
                "id": categoria.id,
                "nombre": categoria.nombre,
                "descripcion": categoria.descripcion,
                "imagen_url": categoria.imagen_url,
                "parent_id": categoria.parent_id,
                "created_at": categoria.created_at,
                "updated_at": categoria.updated_at
            }

    # =========================================================
    # LISTAR
    # =========================================================
    def listar_categorias(self, session: Session, nombre=None, offset=0, limit=10):

        repo = CategoriaRepository(session)

        return repo.listar(nombre, offset, limit)

    # =========================================================
    # GET BY ID
    # =========================================================
    def obtener_categoria(self, session: Session, categoria_id: int):

        repo = CategoriaRepository(session)

        categoria = repo.obtener_por_id(categoria_id)

        if not categoria or categoria.deleted_at is not None:
            raise HTTPException(404, "Categoría no encontrada")

        # =========================================
        # FILTRAR SUBCATEGORIAS ELIMINADAS
        # =========================================
        categoria.subcategorias = [
            sub for sub in categoria.subcategorias
            if sub.deleted_at is None
        ]

        return categoria

    # =========================================================
    # UPDATE
    # =========================================================
    def actualizar_categoria(
        self,
        session: Session,
        categoria_id: int,
        data: CategoriaUpdate
    ):

        repo = CategoriaRepository(session)

        categoria = repo.obtener_por_id(categoria_id)

        if not categoria or categoria.deleted_at is not None:
            raise HTTPException(404, "Categoría no encontrada")

        # ✅ VALIDACIÓN: Verificar si el nombre ya existe en OTRA categoría
        if data.nombre is not None:
            existe = session.exec(
                select(Categoria).where(
                    Categoria.nombre == data.nombre,
                    Categoria.id != categoria_id,  # Excluir la categoría actual
                    Categoria.deleted_at.is_(None)
                )
            ).first()

            if existe:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otra categoría con el nombre '{data.nombre}'"
                )

        if data.parent_id is not None:

            if data.parent_id == categoria_id:
                raise HTTPException(
                    400,
                    "No puede ser su propia categoría padre"
                )

            parent = repo.obtener_por_id(data.parent_id)

            if not parent or parent.deleted_at is not None:
                raise HTTPException(
                    404,
                    "Categoría padre no encontrada"
                )

        with UnitOfWork(session) as uow:

            if data.nombre is not None:
                categoria.nombre = data.nombre

            if data.descripcion is not None:
                categoria.descripcion = data.descripcion

            if data.imagen_url is not None:
                categoria.imagen_url = data.imagen_url

            if data.parent_id is not None:
                categoria.parent_id = data.parent_id

            categoria.updated_at = datetime.utcnow()

            uow.session.add(categoria)

            uow.session.flush()
            uow.session.refresh(categoria)

            response = {
                "id": categoria.id,
                "nombre": categoria.nombre,
                "descripcion": categoria.descripcion,
                "imagen_url": categoria.imagen_url,
                "parent_id": categoria.parent_id,
                "created_at": categoria.created_at,
                "updated_at": categoria.updated_at
            }

            return response

    # =========================================================
    # DELETE (SOFT DELETE)
    # =========================================================
    def eliminar_categoria(self, session: Session, categoria_id: int):

        repo = CategoriaRepository(session)

        categoria = repo.obtener_por_id(categoria_id)

        if not categoria or categoria.deleted_at is not None:
            raise HTTPException(404, "Categoría no encontrada")

        # =====================================================
        # VALIDAR PRODUCTOS ACTIVOS
        # =====================================================
        relacion = (
            session.query(ProductoCategoria)
            .join(
                Producto,
                Producto.id == ProductoCategoria.producto_id
            )
            .filter(
                ProductoCategoria.categoria_id == categoria_id,
                Producto.deleted_at == None
            )
            .first()
        )

        if relacion:
            raise HTTPException(
                status_code=409,
                detail="Tiene productos asociados"
            )

        with UnitOfWork(session):

            categoria.deleted_at = datetime.utcnow()
            categoria.updated_at = datetime.utcnow()

            session.add(categoria)

            return {"ok": True}

    # =========================================================
    # RESTORE
    # =========================================================
    def restaurar_categoria(self, session: Session, categoria_id: int):

        repo = CategoriaRepository(session)

        categoria = repo.obtener_por_id(categoria_id)

        if not categoria or categoria.deleted_at is None:
            raise HTTPException(404, "Categoría no eliminada")

        with UnitOfWork(session):

            categoria.deleted_at = None
            categoria.updated_at = datetime.utcnow()

            session.add(categoria)

            session.flush()
            session.refresh(categoria)

            return categoria


# =========================================================
# WRAPPERS COMPATIBILIDAD ROUTER
# =========================================================

_service = CategoriaService()


def crear_categoria_service(session, data):
    return _service.crear_categoria(session, data)


def listar_categorias_service(
    session,
    nombre=None,
    offset=0,
    limit=10
):
    return _service.listar_categorias(
        session,
        nombre,
        offset,
        limit
    )


def obtener_categoria_service(session, categoria_id: int):
    return _service.obtener_categoria(session, categoria_id)


def actualizar_categoria_service(
    session,
    categoria_id: int,
    data
):
    return _service.actualizar_categoria(
        session,
        categoria_id,
        data
    )


def eliminar_categoria_service(session, categoria_id: int):
    return _service.eliminar_categoria(session, categoria_id)

def listar_todas_categorias_service(session: Session):
    repo = CategoriaRepository(session)
    return repo.listar_todas()
def restaurar_categoria_service(session, categoria_id: int):
    return _service.restaurar_categoria(session, categoria_id)
 