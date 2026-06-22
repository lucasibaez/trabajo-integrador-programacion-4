
from sqlmodel import Session, select

from app.models.imagenes import Image


class ImageRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================
    # CREATE
    # =========================
    def crear(self, imagen: Image):
        self.session.add(imagen)
        return imagen

    # =========================
    # GET BY ID
    # =========================
    def obtener_por_id(self, imagen_id: int):
        return self.session.get(Image, imagen_id)

    # =========================
    # GET BY PUBLIC ID
    # =========================
    def obtener_por_public_id(self, public_id: str):

        statement = (
            select(Image)
            .where(Image.public_id == public_id)
        )

        return self.session.exec(statement).first()

    # =========================
    # LISTAR
    # =========================
    def listar(self):

        statement = (
            select(Image)
            .order_by(Image.created_at.desc())
        )

        return self.session.exec(statement).all()

    # =========================
    # DELETE
    # =========================
    def eliminar(self, imagen: Image):
        self.session.delete(imagen)