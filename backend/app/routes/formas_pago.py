from fastapi import APIRouter, Depends
from sqlmodel import Session
from app.core.db import get_session
from app.services.formas_pago import listar_formas_pago_habilitadas_service

router = APIRouter(
    prefix="/formas-pago",
    tags=["Formas Pago"]
)


@router.get("/habilitadas")
def listar_formas_pago_habilitadas(
    session: Session = Depends(get_session)
):
    return listar_formas_pago_habilitadas_service(session)