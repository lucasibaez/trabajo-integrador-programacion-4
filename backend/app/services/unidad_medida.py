# app/services/unidad_medida.py
from sqlmodel import Session, select
from app.models.unidad_medida import UnidadMedida


def listar_unidades_medida_service(session: Session):
    unidades = session.exec(select(UnidadMedida)).all()
    return unidades