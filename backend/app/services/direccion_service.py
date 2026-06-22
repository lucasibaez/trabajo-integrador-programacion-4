from datetime import datetime
from sqlmodel import Session
from fastapi import HTTPException

from app.core.unit_of_work import UnitOfWork

from app.models.direccion import DireccionEntrega
from app.schemas.direccion import DireccionCreate

from app.repositorios.direccion_repository import DireccionRepository


class DireccionService:

    # =========================================================
    # CREATE
    # =========================================================
    def crear(self, session: Session, data: DireccionCreate, user_id: int):

        repo = DireccionRepository(session)

        with UnitOfWork(session):

            # 🔥 SOLO UNA DIRECCIÓN PRINCIPAL
            if data.es_principal:

                direcciones = repo.listar_por_usuario(user_id)

                for d in direcciones:
                    d.es_principal = False
                    session.add(d)

            direccion = DireccionEntrega(
                usuario_id=user_id,
                alias=data.alias,
                linea1=data.linea1,
                linea2=data.linea2,
                ciudad=data.ciudad,
                provincia=data.provincia,
                codigo_postal=data.codigo_postal,
                latitud=data.latitud,
                longitud=data.longitud,
                es_principal=data.es_principal,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )

            repo.crear(direccion)

            session.flush()
            session.refresh(direccion)

            response = {
                "id": direccion.id,
                "usuario_id": direccion.usuario_id,
                "alias": direccion.alias,
                "linea1": direccion.linea1,
                "linea2": direccion.linea2,
                "ciudad": direccion.ciudad,
                "provincia": direccion.provincia,
                "codigo_postal": direccion.codigo_postal,
                "latitud": direccion.latitud,
                "longitud": direccion.longitud,
                "es_principal": direccion.es_principal,
                "created_at": direccion.created_at,
                "updated_at": direccion.updated_at
            }

        return response

    # =========================================================
    # LISTAR POR USUARIO
    # =========================================================
    def listar_por_usuario(self, session: Session, user_id: int):

        repo = DireccionRepository(session)

        direcciones = repo.listar_por_usuario(user_id)

        return [
            {
                "id": d.id,
                "usuario_id": d.usuario_id,
                "alias": d.alias,
                "linea1": d.linea1,
                "linea2": d.linea2,
                "ciudad": d.ciudad,
                "provincia": d.provincia,
                "codigo_postal": d.codigo_postal,
                "latitud": d.latitud,
                "longitud": d.longitud,
                "es_principal": d.es_principal,
                "created_at": d.created_at,
                "updated_at": d.updated_at
            }
            for d in direcciones
        ]

    # =========================================================
    # OBTENER POR ID
    # =========================================================
    def obtener_por_id(self, session: Session, direccion_id: int, user_id: int):

        repo = DireccionRepository(session)

        direccion = repo.obtener_por_id(direccion_id)

        # no existe
        if not direccion:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # soft delete
        if direccion.deleted_at:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # ownership
        if direccion.usuario_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="No autorizado"
            )

        return {
            "id": direccion.id,
            "usuario_id": direccion.usuario_id,
            "alias": direccion.alias,
            "linea1": direccion.linea1,
            "linea2": direccion.linea2,
            "ciudad": direccion.ciudad,
            "provincia": direccion.provincia,
            "codigo_postal": direccion.codigo_postal,
            "latitud": direccion.latitud,
            "longitud": direccion.longitud,
            "es_principal": direccion.es_principal,
            "created_at": direccion.created_at,
            "updated_at": direccion.updated_at
        }

    # =========================================================
    # SOFT DELETE
    # =========================================================
    def eliminar(self, session: Session, direccion_id: int, user_id: int):

        repo = DireccionRepository(session)

        direccion = repo.obtener_por_id(direccion_id)

        # no existe
        if not direccion:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # ya eliminada
        if direccion.deleted_at:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # ownership
        if direccion.usuario_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="No autorizado"
            )

        with UnitOfWork(session):

            direccion.deleted_at = datetime.utcnow()
            direccion.updated_at = datetime.utcnow()

            repo.eliminar(direccion)

            session.flush()

        return {
            "message": "Dirección eliminada correctamente"
        }

    # =========================================================
    # UPDATE
    # =========================================================
    def actualizar(
        self,
        session: Session,
        direccion_id: int,
        data,
        user_id: int
    ):

        repo = DireccionRepository(session)

        direccion = repo.obtener_por_id(direccion_id)

        # no existe
        if not direccion:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # soft delete
        if direccion.deleted_at:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # ownership
        if direccion.usuario_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="No autorizado"
            )

        with UnitOfWork(session):

            # 🔥 SOLO UNA PRINCIPAL
            if data.es_principal:

                direcciones = repo.listar_por_usuario(user_id)

                for d in direcciones:

                    if d.id != direccion.id:
                        d.es_principal = False
                        session.add(d)

            direccion.alias = data.alias
            direccion.linea1 = data.linea1
            direccion.linea2 = data.linea2
            direccion.ciudad = data.ciudad
            direccion.provincia = data.provincia
            direccion.codigo_postal = data.codigo_postal
            direccion.latitud = data.latitud
            direccion.longitud = data.longitud
            direccion.es_principal = data.es_principal
            direccion.updated_at = datetime.utcnow()

            session.add(direccion)

            session.flush()
            session.refresh(direccion)

            return {
                "id": direccion.id,
                "usuario_id": direccion.usuario_id,
                "alias": direccion.alias,
                "linea1": direccion.linea1,
                "linea2": direccion.linea2,
                "ciudad": direccion.ciudad,
                "provincia": direccion.provincia,
                "codigo_postal": direccion.codigo_postal,
                "latitud": direccion.latitud,
                "longitud": direccion.longitud,
                "es_principal": direccion.es_principal,
                "created_at": direccion.created_at,
                "updated_at": direccion.updated_at
            }

    # =========================================================
    # MARCAR COMO PRINCIPAL
    # =========================================================
    def marcar_principal(
        self,
        session: Session,
        direccion_id: int,
        user_id: int
    ):

        repo = DireccionRepository(session)

        direccion = repo.obtener_por_id(direccion_id)

        # no existe
        if not direccion:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # soft delete
        if direccion.deleted_at:
            raise HTTPException(
                status_code=404,
                detail="Dirección no encontrada"
            )

        # ownership
        if direccion.usuario_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="No autorizado"
            )

        with UnitOfWork(session):

            # sacar principal a TODAS
            direcciones = repo.listar_por_usuario(user_id)

            for d in direcciones:
                d.es_principal = False
                session.add(d)

            # poner principal a ESTA
            direccion.es_principal = True
            direccion.updated_at = datetime.utcnow()

            session.add(direccion)

            session.flush()

        return {
            "message": "Dirección marcada como principal"
        }
    def listar_todas(self, session: Session):

        repo = DireccionRepository(session)

        direcciones = repo.listar_todas()

        return [
        {
            "id": d.id,
            "usuario_id": d.usuario_id,
            "alias": d.alias,
            "linea1": d.linea1,
            "linea2": d.linea2,
            "ciudad": d.ciudad,
            "provincia": d.provincia,
            "codigo_postal": d.codigo_postal,
            "latitud": d.latitud,
            "longitud": d.longitud,
            "es_principal": d.es_principal,
            "created_at": d.created_at,
            "updated_at": d.updated_at
        }
        for d in direcciones
    ]