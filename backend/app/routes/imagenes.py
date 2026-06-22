from typing import List

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    HTTPException,
    Path
)

from sqlmodel import Session

from app.core.db import get_session
from app.core.dependencies import get_current_user

from app.schemas.imagenes import ImageRead

from app.services.imagenes import (
    listar_imagenes_service,
    obtener_imagen_service,
    subir_imagenes_service,
    eliminar_imagen_service
)

# ================================================================
# ✅ CAMBIADO: prefix /api/v1/uploads según PDF (Sección 5.5)
# ================================================================
router = APIRouter(
    prefix="/api/v1/uploads",
    tags=["Uploads"]
)


# =========================
# RBAC helper
# =========================
def has_role(user, role: str) -> bool:
    return any(
        ur.rol.codigo == role
        for ur in user.usuario_roles
    )


# =========================
# LISTAR
# =========================
@router.get(
    "/",
    response_model=List[ImageRead]
)
def listar_imagenes(
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):
    return listar_imagenes_service(session)


# =========================
# OBTENER POR ID
# =========================
@router.get(
    "/{imagen_id}",
    response_model=ImageRead
)
def obtener_imagen(
    imagen_id: int,
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):
    return obtener_imagen_service(session, imagen_id)


# ================================================================
# ✅ CAMBIADO: POST /api/v1/uploads/imagen según PDF (Sección 5.5)
# ================================================================
@router.post("/imagen")
async def subir_imagen(
    file: UploadFile = File(...),
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    if not has_role(user, "ADMIN"):
        raise HTTPException(
            status_code=403,
            detail="Solo ADMIN"
        )

    return await subir_imagenes_service(session, [file])


# ================================================================
# ✅ MANTENIDO: DELETE /api/v1/uploads/imagen/{public_id} según PDF
# ================================================================
@router.delete("/imagen/{public_id}", status_code=204)
async def eliminar_imagen(
    public_id: str = Path(...),
    session: Session = Depends(get_session),
    user=Depends(get_current_user)
):

    if not has_role(user, "ADMIN"):
        raise HTTPException(
            status_code=403,
            detail="Solo ADMIN"
        )

    await eliminar_imagen_service(session, public_id)

    return