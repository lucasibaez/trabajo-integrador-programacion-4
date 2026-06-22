from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from sqlmodel import SQLModel, Session
import logging
import time
from datetime import datetime

from app.core.db import engine
from app.core.rate_limit import rate_limit_exceeded_handler, limiter

# IMPORTA MODELOS
import app.models

from app.db.seed import (
    seed_roles,
    seed_admin,
    seed_estados_pedido,
    seed_formas_pago
)
from app.routes.estadisticas import router as estadisticas_router
from app.routes.ws_pedidos import router as websocket_router
from app.routes.producto import router as producto_router
from app.routes.categoria import router as categoria_router
from app.routes.ingrediente import router as ingrediente_router
from app.routes.rol import router as rol_router
from app.routes.usuario import router as usuario_router
from app.routes.auth import router as auth_router
from app.routes.pedido import router as pedidos_router
from app.routes.direccion import router as direccion_router
from app.routes.formas_pago import router as formas_pago_router
from app.routes.imagenes import router as imagenes_router
from app.routes.pago import router as pago_router
from app.routes.unidades_medida import router as unidades_medida_router
# =========================================================
# CONFIGURACIÓN DE LOGGING
# =========================================================
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# =========================
# FASTAPI APP
# =========================
app = FastAPI(
    title="Food Store API",
    description="Sistema de gestión de pedidos de comida",
    version="6.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# =========================================================
# RATE LIMIT
# =========================================================
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)

# =========================================================
# CORS CONFIGURATION
# =========================================================
origins = [
    "http://localhost:5173",
    "http://localhost:5174",      # ✅ AGREGAR
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",      # ✅ AGREGAR
    "https://contents-overreach-step.ngrok-free.dev",
    "https://tidy-eyes-look.loca.lt",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================================================
# MIDDLEWARE: LOGS Y TIMING
# =========================================================
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Middleware para loguear todas las peticiones y medir tiempo de respuesta"""
    start_time = time.time()
    
    # Obtener IP del cliente
    client_ip = request.client.host if request.client else "unknown"
    
    # Log de petición entrante
    logger.info(f"📥 [{client_ip}] {request.method} {request.url.path}")
    
    try:
        response = await call_next(request)
        
        # Calcular tiempo de procesamiento
        process_time = time.time() - start_time
        process_time_ms = process_time * 1000
        
        # Log de respuesta
        logger.info(
            f"📤 {request.method} {request.url.path} → {response.status_code} "
            f"({process_time_ms:.2f}ms)"
        )
        
        # Agregar header con el tiempo de respuesta
        response.headers["X-Process-Time"] = str(process_time)
        response.headers["X-Process-Time-Ms"] = str(round(process_time_ms, 2))
        
        return response
        
    except Exception as e:
        # Log de error
        logger.error(f"❌ Error en {request.method} {request.url.path}: {str(e)}")
        raise

# =========================================================
# EXCEPTION HANDLERS
# =========================================================

# 1. HTTP Exceptions (404, 401, 403, etc.)
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    logger.error(f"❌ HTTP {exc.status_code}: {exc.detail} - {request.url.path}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "detail": exc.detail,
            "status_code": exc.status_code,
            "path": str(request.url.path),
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# 2. Validation Errors (422)
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.error(f"❌ Validation Error: {exc.errors()} - {request.url.path}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": exc.errors(),
            "path": str(request.url.path),
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# 3. Rate Limit Exceeded (429)
@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler_custom(request: Request, exc: RateLimitExceeded):
    logger.warning(f"⚠️ Rate Limit Exceeded: {request.client.host} - {request.url.path}")
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={
            "detail": "Demasiadas peticiones. Intenta de nuevo en 15 minutos.",
            "status_code": 429,
            "path": str(request.url.path),
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# 4. Global Exception Handler (500)
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"❌ Internal Server Error: {str(exc)} - {request.url.path}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": "Error interno del servidor",
            "path": str(request.url.path),
            "timestamp": datetime.utcnow().isoformat()
        }
    )

# =========================================================
# OPENAPI / SWAGGER SECURITY (JWT)
# =========================================================
def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    from fastapi.openapi.utils import get_openapi
    openapi_schema = get_openapi(title="Food Store API", version="6.0", routes=app.routes)
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}
    }
    for path in openapi_schema["paths"]:
        for method in openapi_schema["paths"][path]:
            openapi_schema["paths"][path][method]["security"] = [{"BearerAuth": []}]
    app.openapi_schema = openapi_schema
    return app.openapi_schema

app.openapi = custom_openapi

# =========================
# STARTUP
# =========================
@app.on_event("startup")
def on_startup():
    print("🚀 Creando tablas...")
    SQLModel.metadata.create_all(engine)
    print("🌱 Ejecutando seed...")
    with Session(engine) as db:
        seed_roles(db)
        seed_estados_pedido(db)
        seed_formas_pago(db)
        seed_admin(db)

# =========================
# ROUTES API
# =========================
app.include_router(producto_router)
app.include_router(categoria_router)
app.include_router(ingrediente_router)
app.include_router(rol_router)
app.include_router(usuario_router)
app.include_router(auth_router)
app.include_router(pedidos_router)
app.include_router(direccion_router)
app.include_router(formas_pago_router)
app.include_router(imagenes_router)
app.include_router(websocket_router)
app.include_router(pago_router)
app.include_router(estadisticas_router)
app.include_router(unidades_medida_router)
print("\n===== RUTAS REGISTRADAS =====")
for route in app.routes:
    print("prueba", route.path, route.__class__.__name__)
print("=============================\n")

# =========================
# HEALTHCHECK
# =========================
@app.get("/health")
def healthcheck():
    return {"status": "ok"}