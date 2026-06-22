from fastapi import APIRouter, Depends
from sqlmodel import Session
from app.core.dependencies import require_roles
from app.core.db import get_session
from app.schemas.rol import RolCreate, RolResponse

from app.services.rol import RolService


router = APIRouter(
    prefix="/roles",
    tags=["Roles"]
) 


# =========================
# DEPENDENCY SERVICE
# =========================
def get_rol_service(db: Session = Depends(get_session)):
    return RolService(db)


# =========================
# GET ALL ROLES
# =========================
@router.get(
    "/",
    response_model=list[RolResponse]
)
def get_roles(
    service: RolService = Depends(get_rol_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    return service.get_roles()


# =========================
# GET ROLE BY CODIGO
# =========================
@router.get(
    "/{codigo}",
    response_model=RolResponse
)
def get_rol_by_codigo(
    codigo: str,
    service: RolService = Depends(get_rol_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    return service.get_rol_by_codigo(codigo)


# =========================
# CREATE ROLE ELMINAR ESTO LOGIGA EN ALGUNOS SERVICE
# =========================
@router.post(
    "/",
    response_model=RolResponse,
    status_code=201
)
def create_rol(
    rol_data: RolCreate,
    service: RolService = Depends(get_rol_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    return service.create_rol(rol_data)