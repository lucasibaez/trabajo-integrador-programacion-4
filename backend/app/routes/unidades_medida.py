from fastapi import APIRouter, Depends
from sqlmodel import Session
from app.core.db import get_session
from app.schemas.unidad_medida import UnidadMedidaRead
from app.services.unidad_medida import listar_unidades_medida_service

router = APIRouter(prefix="/unidades-medida", tags=["Unidades de Medida"])


@router.get("/", response_model=list[UnidadMedidaRead])
def listar_unidades_medida(
    session: Session = Depends(get_session)
):
    return listar_unidades_medida_service(session)