# app/services/formas_pago.py
from sqlmodel import Session, select
from app.models.formas_pago import FormaPago


def listar_formas_pago_habilitadas_service(session: Session):
    formas = session.exec(
        select(FormaPago).where(FormaPago.habilitado == True)
    ).all()
    return formas