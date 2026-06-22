from sqlmodel import Session, select
from app.models.direccion import DireccionEntrega


class DireccionRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================
    # CREATE
    # =========================
    def crear(self, direccion: DireccionEntrega):
        self.session.add(direccion)

    # =========================
    # LISTAR POR USUARIO
    # =========================
    def listar_por_usuario(self, user_id: int):

        statement = select(DireccionEntrega).where(
            DireccionEntrega.usuario_id == user_id,
            DireccionEntrega.deleted_at == None
        )

        return self.session.exec(statement).all()

    # =========================
    # GET BY ID
    # =========================
    def obtener_por_id(self, direccion_id: int):

        return self.session.get(DireccionEntrega, direccion_id)
    
    # =========================
    # DELETE SOFT
    # =========================
    def eliminar(self, direccion: DireccionEntrega):

       self.session.add(direccion)
    def listar_todas(self):
        return self.session.query(DireccionEntrega).where(
        DireccionEntrega.deleted_at.is_(None)
    ).all()