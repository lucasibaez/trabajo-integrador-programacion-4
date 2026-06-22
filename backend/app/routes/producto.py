from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session
from app.core.ws_manager import ws_manager
from app.core.db import get_session
from app.core.dependencies import get_current_user, require_roles

from app.schemas.producto import (
    ProductoCreate,
    ProductoRead,
    ProductoUpdate,
    ProductoUpdateStock,
    ProductoListResponse
)

from app.services.producto import (
    listar_productos_service,
    obtener_producto_service,
    crear_producto_service,
    actualizar_producto_service,
    eliminar_producto_service,
    restaurar_producto_service,
    actualizar_disponibilidad_service,
    actualizar_stock_service
)

router = APIRouter(
    prefix="/productos",
    tags=["Productos"]
)


# =========================
# LISTAR (PUBLICO)
# =========================
@router.get("/", response_model=ProductoListResponse)
def listar_productos(
    nombre: Annotated[str | None, Query()] = None,
    disponible: Annotated[bool | None, Query()] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 10,
    session: Session = Depends(get_session),
    user=Depends(get_current_user),
    categoria_id: Annotated[int | None, Query()] = None
):
    # si es CLIENT, forzamos solo disponibles
    user_roles = [r.rol_codigo for r in user.usuario_roles]
    if "CLIENT" in user_roles and "ADMIN" not in user_roles and "STOCK" not in user_roles:
        disponible = True

    return listar_productos_service(
        session=session,
        nombre=nombre,
        disponible=disponible,
        offset=offset,
        limit=limit,
        categoria_id=categoria_id
    )


# =========================
# OBTENER POR ID
# =========================
@router.get("/{producto_id}", response_model=ProductoRead)
def obtener_producto(
    producto_id: int,
    incluir_relaciones: Annotated[bool, Query()] = True,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN", "STOCK", "CLIENT"]))
):
    return obtener_producto_service(
        session=session,
        producto_id=producto_id,
        incluir_relaciones=incluir_relaciones
    )


# =========================
# CREATE (ADMIN)
# =========================
@router.post("/")
async def crear_producto(
    data: ProductoCreate,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    producto = crear_producto_service(session=session, data=data)

    try:
        await ws_manager.broadcast_role(
            "admin",
            {
                "type": "PRODUCTO_CREADO",
                "message": "Se creó un nuevo producto",
                "producto": {
                    "id": producto.id,
                    "nombre": producto.nombre,
                    "precio_base": producto.precio_base
                }
            }
        )
    except Exception as e:
        print("ERROR WS:", e)

    return producto


# =========================
# UPDATE (ADMIN)
# =========================
@router.put("/{producto_id}")
def actualizar_producto(
    producto_id: int,
    data: ProductoUpdate,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    return actualizar_producto_service(
        session=session,
        producto_id=producto_id,
        data=data
    )


# =========================
# DELETE (ADMIN)
# =========================
@router.delete("/{producto_id}")
def eliminar_producto(
    producto_id: int,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    return eliminar_producto_service(
        session=session,
        producto_id=producto_id
    )


# =========================
# RESTORE (ADMIN)
# =========================
@router.post("/{producto_id}/restaurar")
def restaurar_producto(
    producto_id: int,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN"]))
):
    return restaurar_producto_service(
        session=session,
        producto_id=producto_id
    )


# =========================
# STOCK - DISPONIBILIDAD (SOLO DELEGA)
# =========================
@router.patch("/{producto_id}/disponibilidad")
def actualizar_disponibilidad(
    producto_id: int,
    disponible: bool,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN", "STOCK"]))
):
    return actualizar_disponibilidad_service(
        session=session,
        producto_id=producto_id,
        disponible=disponible
    )


# =========================
# STOCK - CANTIDAD (SOLO DELEGA)
# =========================
@router.patch("/{producto_id}/stock")
def actualizar_stock(
    producto_id: int,
    data: ProductoUpdateStock,
    session: Session = Depends(get_session),
    user=Depends(require_roles(["ADMIN", "STOCK"]))
):
    return actualizar_stock_service(
        session=session,
        producto_id=producto_id,
        cantidad=data.cantidad
    )