from fastapi import Request, HTTPException, Depends
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload
#
from app.core.db import get_session
from app.core.security import decode_token

from app.models.usuario import Usuario
from app.models.usuario_rol import UsuarioRol

# lee cookie access_token
# ↓
# decode_token()
# ↓
# extrae user_id
# ↓
# busca usuario DB
# ↓
# inyecta usuario
# =========================
# CURRENT USER:obtener el usuario autenticado actual
# =========================
def get_current_user(
    request: Request,
    db: Session = Depends(get_session)
):
    print("HEADERS:", request.headers)
    print("COOKIES:", request.cookies)
    #Busca una cookie llamada  "access_token".EL TOKEN:contendrá el JWT.
    token = request.cookies.get("access_token")
    #SI NO EXISTE TOKEN:
    if not token:
        raise HTTPException(status_code=401, detail="No autenticado")
    #Decodifica el JWT.SI EXISTE O EXPIdRO:
    payload = decode_token(token)

    if not payload:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
#Obtiene el campo "sub" del JWT."sub" normalmente significa:"sub" normalmente significa:subject → ID del usuario.
    user_id = payload.get("sub")

    user = db.exec(
        select(Usuario)
        .where(Usuario.id == int(user_id))
        .options(
            selectinload(Usuario.usuario_roles)
        )#“Cuando traigas el usuario, traé también la relación usuario_roles”.
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    print("HEADERS:", request.headers)
    print("COOKIES:", request.cookies)
    return user# OBJETO USUARIO COMPLETO


# =========================
# ROLE CHECKER (RBAC):Función que recibe roles permitidos.
# =========================
def require_roles(allowed_roles: list[str]):

    def role_checker(user=Depends(get_current_user)):

        user_roles = [
            ur.rol_codigo
            for ur in user.usuario_roles
        ]

        has_role = any(
            role in allowed_roles
            for role in user_roles
        )#devuelve True si al menos uno cumple.

        if not has_role:
            raise HTTPException(
                status_code=403,
                detail="No autorizado"
            )

        return user

    return role_checker#Devuelve LA FUNCIÓN. EXAPNDIARLA