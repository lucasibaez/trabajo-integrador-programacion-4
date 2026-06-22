from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_session
from app.core.dependencies import get_current_user

from app.services.direccion_service import DireccionService
from app.schemas.direccion import (
    DireccionCreate,
    DireccionRead,
    DireccionUpdate
)

router = APIRouter(prefix="/direcciones", tags=["Direcciones"])

service = DireccionService()


# =========================================================
# CREATE
# =========================================================
@router.post("/", response_model=DireccionRead)
def crear_direccion(
    data: DireccionCreate,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    return service.crear(session, data, user.id)


# =========================================================
# LISTAR
# =========================================================
@router.get("/", response_model=list[DireccionRead])
def listar_direcciones(
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):
    roles = [r.rol_codigo for r in user.usuario_roles]
    if "ADMIN" in roles:
        return service.listar_todas(session)   # ADMIN ve todo
        
    return service.listar_por_usuario(session, user.id)


# =========================================================
# GET BY ID
# =========================================================
@router.get("/{direccion_id}", response_model=DireccionRead)
def obtener_direccion(
    direccion_id: int,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    return service.obtener_por_id(
        session,
        direccion_id,
        user.id
    )


# =========================================================
# UPDATE
# =========================================================
@router.put("/{direccion_id}", response_model=DireccionRead)
def actualizar_direccion(
    direccion_id: int,
    data: DireccionUpdate,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    return service.actualizar(
        session,
        direccion_id,
        data,
        user.id
    )


# =========================================================
# SOFT DELETE
# =========================================================
@router.delete("/{direccion_id}")
def eliminar_direccion(
    direccion_id: int,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    return service.eliminar(
        session,
        direccion_id,
        user.id
    )
@router.patch("/{direccion_id}/principal")
def marcar_direccion_principal(
    direccion_id: int,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    return service.marcar_principal(
        session,
        direccion_id,
        user.id
    )