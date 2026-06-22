from fastapi import HTTPException, status
from datetime import datetime

from sqlmodel import Session

from app.core.unit_of_work import UnitOfWork
from app.models.rol import Rol
from app.schemas.rol import RolCreate
from app.repositorios.rol_repository import RolRepository


class RolService:
    #guardar dependencias dentro de la clase,prepara herramientas para usarlas aca 
    #sin esto tendrías que hacer esto TODO EL TIEMPO:self.repo = RolRepository(session)
    def __init__(self, session: Session):
        self.session = session
        self.repo = RolRepository(session)

    # =========================
    # GET ALL:traes directamente del repo
    # =========================
    def get_roles(self):
        return self.repo.get_all()

    # =========================
    # GET BY CODIGO:directamente del repo tambien 
    # =========================
    def get_rol_by_codigo(self, codigo: str):

        rol = self.repo.get_by_codigo(codigo)

        if not rol:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Rol no encontrado"
            )

        return rol

    # =========================
    # CREATE
    # =========================
    def create_rol(self, rol_data: RolCreate):

        if self.repo.exists_by_codigo(rol_data.codigo):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ya existe un rol con ese código"
            )

        if self.repo.exists_by_nombre(rol_data.nombre):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ya existe un rol con ese nombre"
            )

        with UnitOfWork(self.session):

            nuevo_rol = Rol(
                codigo=rol_data.codigo,
                nombre=rol_data.nombre,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )

            self.repo.crear(nuevo_rol)

            self.session.flush()
            self.session.refresh(nuevo_rol)

            return nuevo_rol