from datetime import datetime
from fastapi import HTTPException
from passlib.context import CryptContext

from app.core.unit_of_work import UnitOfWork

from app.models.usuario import Usuario
from app.schemas.usuario import UsuarioCreate, UsuarioUpdate
from app.repositorios.usuario_repository import UsuarioRepository


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class UsuarioService:

    def __init__(self, session):
        self.session = session
        self.repo = UsuarioRepository(session)

    # =========================
    # GET ALL
    # =========================
    def get_usuarios(self, session):

        repo = UsuarioRepository(session)
        return repo.get_all()

    # =========================
    # GET BY ID
    # =========================
    def get_usuario_by_id(self, session, usuario_id: int):

        repo = UsuarioRepository(session)

        usuario = repo.get_by_id(usuario_id)

        if not usuario:
            raise HTTPException(
                status_code=404,
                detail="Usuario no encontrado"
            )

        return usuario

    # =========================
    # CREATE
    # =========================
    def create_usuario(self, session, usuario_data: UsuarioCreate):

        repo = UsuarioRepository(session)

        existing_user = repo.get_by_email(usuario_data.email)

        if existing_user:
            raise HTTPException(
                status_code=400,
                detail="El email ya está registrado"
            )

        hashed_password = pwd_context.hash(usuario_data.password)

        with UnitOfWork(session):

            nuevo_usuario = Usuario(
                nombre=usuario_data.nombre,
                apellido=usuario_data.apellido,
                email=usuario_data.email,
                celular=usuario_data.celular,
                password_hash=hashed_password,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )

            repo.create(nuevo_usuario)

            session.flush()
            session.refresh(nuevo_usuario)

            return nuevo_usuario

    # =========================
    # UPDATE
    # =========================
    def update_usuario(self, session, usuario_id: int, usuario_data: UsuarioUpdate):

        repo = UsuarioRepository(session)

        usuario = self.get_usuario_by_id(session, usuario_id)

        if usuario_data.email:

            existing_user = repo.get_by_email(usuario_data.email)

            if existing_user and existing_user.id != usuario.id:
                raise HTTPException(
                    status_code=400,
                    detail="El email ya está registrado"
                )

        update_data = usuario_data.model_dump(exclude_unset=True)

        with UnitOfWork(session):

            for key, value in update_data.items():
                setattr(usuario, key, value)

            usuario.updated_at = datetime.utcnow()

            repo.update(usuario)

            session.flush()

            return usuario

    # =========================
    # SOFT DELETE
    # =========================
    def delete_usuario(self, session, usuario_id: int):

        repo = UsuarioRepository(session)

        usuario = self.get_usuario_by_id(session, usuario_id)

        with UnitOfWork(session):

            usuario.deleted_at = datetime.utcnow()

            repo.delete(usuario)

            session.flush()

            return usuario