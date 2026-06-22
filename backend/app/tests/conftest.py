import os
import pytest
import secrets
import string
from fastapi.testclient import TestClient
from sqlmodel import Session, create_engine, SQLModel, select, text  # ← AGREGAR text
from datetime import datetime

from app.main import app
from backend.app.core.db import get_session
from app.models.rol import Rol
from app.models.estado_pedido import EstadoPedido
from app.models.formas_pago import FormaPago
from app.models.producto import Producto
from app.models.pedido import Pedido
from app.models.detalle_pedido import DetallePedido
from app.models.historial_estado_pedido import HistorialEstadoPedido

# =========================================================
# BASE DE DATOS DE TEST (PostgreSQL)
# =========================================================
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://root:postgres@localhost:5432/test_db")


def generar_password():
    caracteres = string.ascii_letters + string.digits + "!@#$%^&*"
    return ''.join(secrets.choice(caracteres) for _ in range(10))


def generar_email():
    return f"test_{secrets.token_hex(4)}@test.com"


@pytest.fixture(scope="session")
def engine():
    """Crea un engine de PostgreSQL para tests"""
    engine = create_engine(DATABASE_URL)
    
    # ✅ Eliminar TODO con CASCADE
    with engine.connect() as conn:
        conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
        conn.commit()
    
    SQLModel.metadata.create_all(engine)
    
    return engine


@pytest.fixture
def db_session(engine):
    with Session(engine) as session:
        _seed_test_data(session)
        yield session
        session.rollback()


def _seed_test_data(session):
    roles = ["ADMIN", "STOCK", "PEDIDOS", "CLIENT"]
    for codigo in roles:
        existe = session.exec(select(Rol).where(Rol.codigo == codigo)).first()
        if not existe:
            session.add(Rol(codigo=codigo, nombre=codigo, descripcion=f"Rol {codigo}"))
    
    estados = [
        {"codigo": "PENDIENTE", "descripcion": "Pendiente", "orden": 1, "es_terminal": False},
        {"codigo": "CONFIRMADO", "descripcion": "Confirmado", "orden": 2, "es_terminal": False},
        {"codigo": "EN_PREP", "descripcion": "En preparación", "orden": 3, "es_terminal": False},
        {"codigo": "ENTREGADO", "descripcion": "Entregado", "orden": 4, "es_terminal": True},
        {"codigo": "CANCELADO", "descripcion": "Cancelado", "orden": 5, "es_terminal": True},
    ]
    for estado in estados:
        existe = session.exec(select(EstadoPedido).where(EstadoPedido.codigo == estado["codigo"])).first()
        if not existe:
            session.add(EstadoPedido(**estado))
    
    formas = [
        {"codigo": "EFECTIVO", "descripcion": "Efectivo", "habilitado": True},
        {"codigo": "MERCADOPAGO", "descripcion": "Mercado Pago", "habilitado": True},
        {"codigo": "TRANSFERENCIA", "descripcion": "Transferencia", "habilitado": True},
    ]
    for forma in formas:
        existe = session.exec(select(FormaPago).where(FormaPago.codigo == forma["codigo"])).first()
        if not existe:
            session.add(FormaPago(**forma))
    
    session.commit()


@pytest.fixture
def client(db_session):
    def override_get_session():
        yield db_session

    app.dependency_overrides[get_session] = override_get_session
    yield TestClient(app)
    app.dependency_overrides.clear()


# =========================================================
# DATOS DE USUARIO GENERADOS
# =========================================================
@pytest.fixture
def admin_user_data(db_session):
    data = {
        "email": generar_email(),
        "password": generar_password(),
        "nombre": "Admin",
        "apellido": "Test"
    }
    
    from app.models.usuario import Usuario
    from app.core.security import hash_password
    
    admin = Usuario(
        nombre=data["nombre"],
        apellido=data["apellido"],
        email=data["email"],
        password_hash=hash_password(data["password"])
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    db_session.refresh(admin)
    
    data["id"] = admin.id
    
    from app.models.rol import Rol
    from app.models.usuario_rol import UsuarioRol
    
    rol_admin = db_session.exec(select(Rol).where(Rol.codigo == "ADMIN")).first()
    if rol_admin:
        db_session.add(UsuarioRol(usuario_id=admin.id, rol_codigo=rol_admin.codigo))
        db_session.commit()
    
    return data


@pytest.fixture
def client_user_data(db_session):
    data = {
        "email": generar_email(),
        "password": generar_password(),
        "nombre": "Cliente",
        "apellido": "Test"
    }
    
    from app.models.usuario import Usuario
    from app.core.security import hash_password
    
    client = Usuario(
        nombre=data["nombre"],
        apellido=data["apellido"],
        email=data["email"],
        password_hash=hash_password(data["password"])
    )
    db_session.add(client)
    db_session.commit()
    db_session.refresh(client)
    
    data["id"] = client.id
    
    from app.models.rol import Rol
    from app.models.usuario_rol import UsuarioRol
    
    rol_client = db_session.exec(select(Rol).where(Rol.codigo == "CLIENT")).first()
    if rol_client:
        db_session.add(UsuarioRol(usuario_id=client.id, rol_codigo=rol_client.codigo))
        db_session.commit()
    
    return data


@pytest.fixture
def stock_user_data(db_session):
    return {
        "email": generar_email(),
        "password": generar_password(),
        "nombre": "Stock",
        "apellido": "Test"
    }


@pytest.fixture
def pedidos_user_data(db_session):
    return {
        "email": generar_email(),
        "password": generar_password(),
        "nombre": "Pedidos",
        "apellido": "Test"
    }


# =========================================================
# HEADERS CON AUTENTICACIÓN REAL
# =========================================================
@pytest.fixture
def admin_headers(client, admin_user_data):
    client.post("/auth/register", json={
        "nombre": admin_user_data["nombre"],
        "apellido": admin_user_data["apellido"],
        "email": admin_user_data["email"],
        "password": admin_user_data["password"]
    })
    
    response = client.post("/auth/login", json={
        "email": admin_user_data["email"],
        "password": admin_user_data["password"]
    })
    cookies = response.cookies
    return {"Cookie": f"access_token={cookies.get('access_token')}"}


@pytest.fixture
def client_headers(client, client_user_data):
    client.post("/auth/register", json={
        "nombre": client_user_data["nombre"],
        "apellido": client_user_data["apellido"],
        "email": client_user_data["email"],
        "password": client_user_data["password"]
    })
    
    response = client.post("/auth/login", json={
        "email": client_user_data["email"],
        "password": client_user_data["password"]
    })
    cookies = response.cookies
    return {"Cookie": f"access_token={cookies.get('access_token')}"}


# =========================================================
# FACTORIES
# =========================================================
@pytest.fixture
def producto_factory(db_session):
    def create_producto(nombre="Producto Test", precio=1000.0, stock=10, disponible=True):
        producto = Producto(
            nombre=nombre,
            precio_base=precio,
            stock_cantidad=stock,
            disponible=disponible,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db_session.add(producto)
        db_session.commit()
        db_session.refresh(producto)
        return producto
    return create_producto


@pytest.fixture
def pedido_factory(db_session, producto_factory):
    def create_pedido(estado="PENDIENTE", usuario_id=None):
        if usuario_id is None:
            usuario_id = 1
        
        producto = producto_factory()
        
        pedido = Pedido(
            usuario_id=usuario_id,
            estado_codigo=estado,
            forma_pago_codigo="EFECTIVO",
            subtotal=1000.0,
            descuento=0.0,
            costo_envio=50.0,
            total=1050.0,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db_session.add(pedido)
        db_session.commit()
        db_session.refresh(pedido)

        detalle = DetallePedido(
            pedido_id=pedido.id,
            producto_id=producto.id,
            cantidad=1,
            nombre_snapshot=producto.nombre,
            precio_snapshot=producto.precio_base,
            subtotal_snapshot=producto.precio_base,
            created_at=datetime.utcnow()
        )
        db_session.add(detalle)
        db_session.commit()

        historial = HistorialEstadoPedido(
            pedido_id=pedido.id,
            estado_desde=None,
            estado_hacia="PENDIENTE",
            usuario_id=usuario_id,
            created_at=datetime.utcnow()
        )
        db_session.add(historial)
        db_session.commit()

        return pedido
    return create_pedido