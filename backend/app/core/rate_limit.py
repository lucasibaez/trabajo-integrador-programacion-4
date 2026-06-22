import os
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi import Request
from fastapi.responses import JSONResponse

# ✅ Si estamos en tests, desactivar rate limiting
if os.getenv("RATE_LIMIT_ENABLED") == "False":
    limiter = Limiter(key_func=get_remote_address, enabled=False)
else:
    limiter = Limiter(key_func=get_remote_address)

# Estado de límite por defecto
DEFAULT_LIMIT = "5/15minutes"  # 5 intentos en 15 minutos


def get_client_ip(request: Request) -> str:
    """Obtiene la IP real del cliente (considerando proxies)"""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    """Manejador personalizado para cuando se excede el límite"""
    return JSONResponse(
        status_code=429,
        content={
            "detail": "Demasiados intentos. Por favor, esperá 15 minutos antes de intentar nuevamente.",
            "code": "RATE_LIMIT_EXCEEDED",
            "retry_after": 900  # 15 minutos en segundos
        },
        headers={"Retry-After": "900"}
    )