from sqlmodel import Session, select
from app.models.usuario import Usuario


class UsuarioRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================
    # GET ALL
    # =========================
    def get_all(self):
        statement = select(Usuario).where( Usuario.deleted_at == None)
        return self.session.exec(statement).all()

    # =========================
    # GET BY ID
    # =========================
    def get_by_id(self, usuario_id: int):
         statement = select(Usuario).where(Usuario.id == usuario_id,Usuario.deleted_at == None )
         return self.session.exec(statement).first()

    # =========================
    # GET BY EMAIL
    # =========================
    def get_by_email(self, email: str):

        statement = select(Usuario).where(
            Usuario.email == email
        )

        return self.session.exec(statement).first()

    # =========================
    # CREATE
    # =========================
    def create(self, usuario: Usuario):
        self.session.add(usuario)

    # =========================
    # UPDATE
    # =========================
    def update(self, usuario: Usuario):
        self.session.add(usuario)

    # =========================
    # SOFT DELETE
    # =========================
    def delete(self, usuario: Usuario):
        self.session.add(usuario)