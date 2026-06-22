from sqlmodel import Session
from fastapi import APIRouter, Depends

from app.core.db import get_session
from app.schemas.usuario import (
    UsuarioCreate,
    UsuarioResponse,
    UsuarioUpdate
)
from app.services.usuario import UsuarioService

from app.core.dependencies import require_roles  

router = APIRouter(
    prefix="/usuarios",
    tags=["Usuarios"]
)

# =========================
# DEPENDENCY
# =========================
def get_usuario_service(db: Session = Depends(get_session)):
    return UsuarioService(db)


# =========================
# GET ALL (SOLO ADMIN)
# =========================
@router.get("/", response_model=list[UsuarioResponse])
def get_usuarios(
    service: UsuarioService = Depends(get_usuario_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    return service.get_usuarios(service.session)


# =========================
# GET BY ID
# =========================
@router.get(
    "/{usuario_id}",
    response_model=UsuarioResponse
)
def get_usuario_by_id(
    usuario_id: int,
    service: UsuarioService = Depends(get_usuario_service),
    admin=Depends(require_roles(["ADMIN"])) 
):
    return service.get_usuario_by_id(service.session, usuario_id)


# =========================
# CREATE
# =========================
@router.post(
    "/",
    response_model=UsuarioResponse,
    status_code=201
)
def create_usuario(
    usuario_data: UsuarioCreate,
    service: UsuarioService = Depends(get_usuario_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    return service.create_usuario(service.session, usuario_data)


# =========================
# UPDATE
# =========================
@router.put(
    "/{usuario_id}",
    response_model=UsuarioResponse
)
def update_usuario(
    usuario_id: int,
    usuario_data: UsuarioUpdate,
    service: UsuarioService = Depends(get_usuario_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    return service.update_usuario(service.session, usuario_id, usuario_data)


# =========================
# SOFT DELETE
# =========================
@router.delete("/{usuario_id}")
def delete_usuario(
    usuario_id: int,
    service: UsuarioService = Depends(get_usuario_service),
    admin=Depends(require_roles(["ADMIN"]))
):
    service.delete_usuario(service.session, usuario_id)

    return {
        "message": "Usuario eliminado correctamente"
    }