from fastapi import APIRouter, Depends, HTTPException, Response, Request
from sqlmodel import Session, select
from datetime import datetime

from app.core.rate_limit import limiter  # ✅ Asegurate que exista

from app.core.dependencies import require_roles, get_current_user
from app.core.db import get_session
from app.models.usuario import Usuario
from app.models.rol import Rol
from app.models.usuario_rol import UsuarioRol
from app.schemas.roles import AssignRoleRequest
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token
)
from app.schemas.auth import RegisterRequest, LoginRequest

router = APIRouter(prefix="/auth", tags=["Auth"])


# =========================================================
# REGISTER (CON RATE LIMIT)
# =========================================================
@router.post("/register")
@limiter.limit("5/15minutes")  # ✅ DESCOMENTADO
def register(
    request: Request,
    data: RegisterRequest,
    db: Session = Depends(get_session)
):
    user_exists = db.exec(
        select(Usuario).where(Usuario.email == data.email)
    ).first()

    if user_exists:
        raise HTTPException(status_code=400, detail="Email ya registrado")

    user = Usuario(
        nombre=data.nombre,
        apellido=data.apellido,
        email=data.email,
        password_hash=hash_password(data.password)
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    rol_client = db.exec(
        select(Rol).where(Rol.codigo == "CLIENT")
    ).first()

    if rol_client:
        db.add(UsuarioRol(
            usuario_id=user.id,
            rol_codigo=rol_client.codigo
        ))
        db.commit()

    return {"message": "Usuario creado correctamente"}


# =========================================================
# LOGIN (CON RATE LIMIT)
# =========================================================
@router.post("/login")
@limiter.limit("5/15minutes")  # ✅ DESCOMENTADO
def login(
    request: Request,
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_session)
):
    user = db.exec(
        select(Usuario).where(Usuario.email == data.email)
    ).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    access_token = create_access_token({"sub": str(user.id)})
    refresh_token = create_refresh_token({"sub": str(user.id)})

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        max_age=1800,
        samesite="lax",
        secure=False,
        path="/"
    )

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        max_age=60 * 60 * 24 * 7,
        samesite="lax",
        secure=False,
        path="/"
    )

    print(f"✅ Login exitoso: {user.email}")
    print(f"   access_token: {access_token[:50]}...")
    print(f"   refresh_token: {refresh_token[:50]}...")

    return {"message": "Login exitoso"}


# =========================================================
# REFRESH TOKEN (SIN RATE LIMIT)
# =========================================================
@router.post("/refresh")
def refresh(
    request: Request,
    response: Response
):
    refresh_token = request.cookies.get("refresh_token")

    if not refresh_token:
        raise HTTPException(status_code=401, detail="No se encontró refresh token")

    payload = decode_token(refresh_token)

    if not payload:
        raise HTTPException(status_code=401, detail="Refresh token inválido o expirado")

    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Tipo de token inválido")

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(status_code=401, detail="Token mal formado")

    new_access_token = create_access_token({"sub": user_id})

    response.set_cookie(
        key="access_token",
        value=new_access_token,
        httponly=True,
        max_age=1800,
        samesite="lax",
        secure=False,
        path="/"
    )

    return {"message": "Access token renovado correctamente"}


# =========================================================
# GET CURRENT USER (SIN RATE LIMIT)
# =========================================================
@router.get("/me")
def me(user=Depends(get_current_user)):
    return {
        "id": user.id,
        "nombre": user.nombre,
        "apellido": user.apellido,
        "email": user.email,
        "roles": [r.rol_codigo for r in user.usuario_roles]
    }


# =========================================================
# PROTEGIDO (ejemplo - SIN RATE LIMIT)
# =========================================================
@router.get("/protegido")
def protegido(user=Depends(get_current_user)):
    return {"ok": True, "user": user.email}


# =========================================================
# SOLO ADMIN (ejemplo - SIN RATE LIMIT)
# =========================================================
@router.get("/solo-admin")
def solo_admin(user=Depends(require_roles(["ADMIN"]))):
    return {"ok": True, "message": "Solo admin puede ver esto"}


# =========================================================
# ASSIGN ROLE (SIN RATE LIMIT)
# =========================================================
@router.post("/assign-role")
def assign_role(
    data: AssignRoleRequest,
    db: Session = Depends(get_session),
    admin=Depends(require_roles(["ADMIN"]))
):
    exists = db.exec(
        select(UsuarioRol).where(
            UsuarioRol.usuario_id == data.usuario_id,
            UsuarioRol.rol_codigo == data.rol_codigo
        )
    ).first()

    if exists:
        raise HTTPException(status_code=400, detail="Rol ya asignado")

    db.add(UsuarioRol(
        usuario_id=data.usuario_id,
        rol_codigo=data.rol_codigo,
        asignado_por_id=admin.id
    ))

    db.commit()

    return {"message": "Rol asignado correctamente"}


# =========================================================
# LOGOUT (SIN RATE LIMIT)
# =========================================================
@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logout exitoso"}