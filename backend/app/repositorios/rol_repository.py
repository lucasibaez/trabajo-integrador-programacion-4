from sqlmodel import Session, select
from app.models.rol import Rol


class RolRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================
    # GET ALL
    # =========================
    def get_all(self):
        statement = select(Rol)
        return self.session.exec(statement).all()

    # =========================
    # GET BY CODIGO
    # =========================
    def get_by_codigo(self, codigo: str):

        statement = select(Rol).where(Rol.codigo == codigo)
        return self.session.exec(statement).first()

    # =========================
    # GET BY NOMBRE
    # =========================
    def get_by_nombre(self, nombre: str):

        statement = select(Rol).where(Rol.nombre == nombre)
        return self.session.exec(statement).first()

    # =========================
    # CREATE (SIN COMMIT)
    # =========================
    def crear(self, rol: Rol):
        self.session.add(rol)

    # =========================
    # EXISTS HELPERS
    # =========================
    def exists_by_codigo(self, codigo: str) -> bool:

        statement = select(Rol).where(Rol.codigo == codigo)
        return self.session.exec(statement).first() is not None

    def exists_by_nombre(self, nombre: str) -> bool:

        statement = select(Rol).where(Rol.nombre == nombre)
        return self.session.exec(statement).first() is not None