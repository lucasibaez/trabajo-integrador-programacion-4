# =========================================================
# ingrediente_service.py
# =========================================================

from datetime import datetime
from typing import Optional

from fastapi import HTTPException
from sqlmodel import Session, select

from app.core.unit_of_work import UnitOfWork

from app.models.ingrediente import Ingrediente
from app.repositorios.ingrediente_repository import IngredienteRepository

from app.schemas.ingrediente import (
    IngredienteCreate,
    IngredienteUpdate
)


class IngredienteService:

    def __init__(self):
        self.repo: IngredienteRepository | None = None

    # =========================================================
    # CREATE
    # =========================================================
    def crear_ingrediente_service(self, session: Session, data: IngredienteCreate):

        self.repo = IngredienteRepository(session)

        # ✅ VALIDACIÓN: Verificar si ya existe un ingrediente con ese nombre
        existe = session.exec(
            select(Ingrediente).where(
                Ingrediente.nombre == data.nombre,
                Ingrediente.deleted_at.is_(None)
            )
        ).first()

        if existe:
            raise HTTPException(
                status_code=400,
                detail=f"Ya existe un ingrediente con el nombre '{data.nombre}'"
            )

        with UnitOfWork(session):

            ingrediente = Ingrediente(
                nombre=data.nombre,
                descripcion=data.descripcion,
                es_alergeno=data.es_alergeno,
                stock_cantidad=data.stock_cantidad,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )

            self.repo.crear(ingrediente)

            session.flush()

            ingrediente_db = self.repo.obtener_por_id(ingrediente.id)

            return ingrediente_db

    # =========================================================
    # LISTAR
    # =========================================================
    def listar_ingredientes_service(
        self,
        session: Session,
        nombre: Optional[str] = None,
        es_alergeno: Optional[bool] = None,
        offset: int = 0,
        limit: int = 10
    ):

        self.repo = IngredienteRepository(session)

        return self.repo.listar(
            nombre=nombre,
            es_alergeno=es_alergeno,
            offset=offset,
            limit=limit
        )

    # =========================================================
    # GET BY ID
    # =========================================================
    def obtener_ingrediente_service(self, session: Session, ingrediente_id: int):

        self.repo = IngredienteRepository(session)

        ingrediente = self.repo.obtener_por_id(ingrediente_id)

        if not ingrediente or ingrediente.deleted_at is not None:
            raise HTTPException(
                status_code=404,
                detail="Ingrediente no encontrado"
            )

        session.refresh(ingrediente)
        return ingrediente

    # =========================================================
    # UPDATE
    # =========================================================
    def actualizar_ingrediente_service(
        self,
        session: Session,
        ingrediente_id: int,
        data: IngredienteUpdate
    ):

        self.repo = IngredienteRepository(session)

        ingrediente = self.repo.obtener_por_id(ingrediente_id)

        if not ingrediente or ingrediente.deleted_at is not None:
            raise HTTPException(
                status_code=404,
                detail="Ingrediente no encontrado"
            )

        # ✅ VALIDACIÓN: Verificar si el nombre ya existe en OTRO ingrediente
        if data.nombre is not None:
            existe = session.exec(
                select(Ingrediente).where(
                    Ingrediente.nombre == data.nombre,
                    Ingrediente.id != ingrediente_id,
                    Ingrediente.deleted_at.is_(None)
                )
            ).first()

            if existe:
                raise HTTPException(
                    status_code=400,
                    detail=f"Ya existe otro ingrediente con el nombre '{data.nombre}'"
                )

        with UnitOfWork(session):

            if data.nombre is not None:
                ingrediente.nombre = data.nombre

            if data.descripcion is not None:
                ingrediente.descripcion = data.descripcion

            if data.es_alergeno is not None:
                ingrediente.es_alergeno = data.es_alergeno

            if data.stock_cantidad is not None:
                ingrediente.stock_cantidad = data.stock_cantidad

            ingrediente.updated_at = datetime.utcnow()

            session.add(ingrediente)
            session.flush()

            return ingrediente

    # =========================================================
    # DELETE (SOFT)
    # =========================================================
    def eliminar_ingrediente_service(self, session: Session, ingrediente_id: int):

        self.repo = IngredienteRepository(session)

        ingrediente = self.repo.obtener_por_id(ingrediente_id)

        if not ingrediente or ingrediente.deleted_at is not None:
            raise HTTPException(
                status_code=404,
                detail="Ingrediente no encontrado"
            )

        with UnitOfWork(session):

            self.repo.eliminar_relaciones_producto(ingrediente_id)

            ingrediente.deleted_at = datetime.utcnow()
            ingrediente.updated_at = datetime.utcnow()

            session.add(ingrediente)
            session.flush()

            return {"ok": True, "message": "Ingrediente eliminado"}

    # =========================================================
    # RESTORE
    # =========================================================
    def restaurar_ingrediente_service(self, session: Session, ingrediente_id: int):

        self.repo = IngredienteRepository(session)

        ingrediente = self.repo.obtener_por_id(ingrediente_id)

        if not ingrediente or ingrediente.deleted_at is None:
            raise HTTPException(
                status_code=404,
                detail="Ingrediente no encontrado o no eliminado"
            )

        with UnitOfWork(session):

            ingrediente.deleted_at = None
            ingrediente.updated_at = datetime.utcnow()

            session.add(ingrediente)
            session.flush()

            return ingrediente


# =========================================================
# WRAPPERS COMPATIBILIDAD
# =========================================================

def crear_ingrediente_service(session, data):
    return IngredienteService().crear_ingrediente_service(session, data)


def listar_ingredientes_service(session, nombre=None, es_alergeno=None, offset=0, limit=10):
    return IngredienteService().listar_ingredientes_service(session, nombre, es_alergeno, offset, limit)


def obtener_ingrediente_service(session, ingrediente_id: int):
    return IngredienteService().obtener_ingrediente_service(session, ingrediente_id)


def actualizar_ingrediente_service(session, ingrediente_id: int, data):
    return IngredienteService().actualizar_ingrediente_service(session, ingrediente_id, data)


def eliminar_ingrediente_service(session, ingrediente_id: int):
    return IngredienteService().eliminar_ingrediente_service(session, ingrediente_id)


def restaurar_ingrediente_service(session, ingrediente_id: int):
    return IngredienteService().restaurar_ingrediente_service(session, ingrediente_id)