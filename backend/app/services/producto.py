from datetime import datetime
from fastapi import HTTPException
from sqlmodel import select

from app.core.unit_of_work import UnitOfWork

from app.models.producto import Producto
from app.models.categoria import Categoria
from app.models.ingrediente import Ingrediente
from app.models.producto_categoria import ProductoCategoria
from app.models.producto_ingrediente import ProductoIngrediente

from app.repositorios.producto_repository import ProductoRepository


# =========================================================
# LISTAR PRODUCTOS
# =========================================================
def listar_productos_service(session, nombre=None, disponible=None, offset=0, limit=10, categoria_id=None):

    statement = (
        select(Producto)
        .where(Producto.deleted_at == None)
    )

    if nombre:
        statement = statement.where(Producto.nombre.contains(nombre))

    if disponible is not None:
        statement = statement.where(Producto.disponible == disponible)
      # 🔥 FILTRO POR CATEGORIA
    if categoria_id is not None:
        statement = statement.where(
            Producto.id.in_(
                select(ProductoCategoria.producto_id).where(
                    ProductoCategoria.categoria_id == categoria_id
                )
            )
        )
    total = len(session.exec(statement).all())

    statement = statement.offset(offset).limit(limit)

    productos = session.exec(statement).all()

    for producto in productos:

        producto.categorias = [
            c for c in producto.categorias
            if c.deleted_at is None
        ]

        producto.ingredientes = [
            i for i in producto.ingredientes
            if i.deleted_at is None
        ]

    return {
        "total": total,
        "offset": offset,
        "limit": limit,
        "items": productos
    }


# =========================================================
# OBTENER POR ID
# =========================================================
def obtener_producto_service(session, producto_id: int, incluir_relaciones: bool = True):

    statement = select(Producto).where(
        Producto.id == producto_id,
        Producto.deleted_at == None
    )

    producto = session.exec(statement).first()

    if not producto:
        raise HTTPException(404, "Producto no encontrado")

    if incluir_relaciones:

        producto.categorias = [
            c for c in producto.categorias
            if c.deleted_at is None
        ]

        producto.ingredientes = [
            i for i in producto.ingredientes
            if i.deleted_at is None
        ]

    else:
        producto.categorias = []
        producto.ingredientes = []

    return producto


# =========================================================
# CREATE
# =========================================================
def crear_producto_service(session, data):

    repo = ProductoRepository(session)

    with UnitOfWork(session):

        producto = Producto(
            nombre=data.nombre,
            descripcion=data.descripcion,
            precio_base=data.precio_base,
            imagenes_url=data.imagenes_url,
            disponible=data.disponible,
            unidad_medida_id=data.unidad_medida_id, 
            stock_cantidad=data.stock_cantidad,
        )

        repo.crear(producto)

        session.flush()

        # =========================
        # CATEGORIAS
        # =========================
        for cat in data.categorias:

            c = session.get(Categoria, cat["id"])

            if not c or c.deleted_at:
                raise HTTPException(
                    404,
                    f"Categoria {cat['id']}"
                )

            session.add(
                ProductoCategoria(
                    producto_id=producto.id,
                    categoria_id=cat["id"],
                    es_principal=cat["es_principal"]
                )
            )

        # =========================
        # INGREDIENTES
        # =========================
        for ing in data.ingredientes:

            i = session.get(Ingrediente, ing["id"])

            if not i or i.deleted_at:
                raise HTTPException(
                    404,
                    f"Ingrediente {ing['id']}"
                )

            session.add(
                ProductoIngrediente(
                    producto_id=producto.id,
                    ingrediente_id=ing["id"],
                    cantidad=ing.get("cantidad", 0),
                    unidad_medida_id=ing.get("unidad_medida_id"),
                    es_removible=ing.get("es_removible", True)

                )
            )

    return obtener_producto_service(session, producto.id)


# =========================================================
# UPDATE
# =========================================================
def actualizar_producto_service(session, producto_id: int, data):

    repo = ProductoRepository(session)

    producto = repo.obtener_por_id(producto_id)

    if not producto or producto.deleted_at:
        raise HTTPException(404, "Producto no encontrado")

    with UnitOfWork(session):

        if data.nombre is not None:
            producto.nombre = data.nombre

        if data.descripcion is not None:
            producto.descripcion = data.descripcion

        if data.precio_base is not None:
            producto.precio_base = data.precio_base

        if data.imagenes_url is not None:
            producto.imagenes_url = data.imagenes_url

        if data.disponible is not None:
            producto.disponible = data.disponible

        if data.stock_cantidad is not None:
            producto.stock_cantidad = data.stock_cantidad

        producto.updated_at = datetime.utcnow()

        # =========================
        # RELACIONES CATEGORIAS
        # =========================
        if data.categorias is not None:

            repo.eliminar_relaciones_categoria(producto_id)

            for cat in data.categorias:

                c = session.get(Categoria, cat["id"])

                if not c or c.deleted_at:
                    raise HTTPException(
                        404,
                        f"Categoria {cat['id']}"
                    )

                session.add(
                    ProductoCategoria(
                        producto_id=producto.id,
                        categoria_id=cat["id"],
                        es_principal=cat["es_principal"]
                    )
                )

        # =========================
        # RELACIONES INGREDIENTES
        # =========================
        if data.ingredientes is not None:

            repo.eliminar_relaciones_ingrediente(producto_id)

            for ing in data.ingredientes:

                i = session.get(Ingrediente, ing["id"])

                if not i or i.deleted_at:
                    raise HTTPException(
                        404,
                        f"Ingrediente {ing['id']}"
                    )

                session.add(
                    ProductoIngrediente(
                        producto_id=producto.id,
                        ingrediente_id=ing["id"],
                        cantidad=ing.get("cantidad", 0),
                        unidad_medida_id=ing.get("unidad_medida_id"),
                        es_removible=ing.get("es_removible", True)
                    )
                )

        session.add(producto)

        session.flush()

    return obtener_producto_service(session, producto.id)


# =========================================================
# DELETE (SOFT)
# =========================================================
def eliminar_producto_service(session, producto_id: int):

    producto = session.get(Producto, producto_id)

    if not producto or producto.deleted_at:
        raise HTTPException(404, "Producto no encontrado")

    with UnitOfWork(session):

        producto.deleted_at = datetime.utcnow()
        producto.disponible = False
        producto.updated_at = datetime.utcnow()

        session.add(producto)

    return {"ok": True}


# =========================================================
# RESTORE
# =========================================================
def restaurar_producto_service(session, producto_id: int):

    producto = session.get(Producto, producto_id)

    if not producto or not producto.deleted_at:
        raise HTTPException(404, "Producto no eliminado")

    with UnitOfWork(session):

        producto.deleted_at = None
        producto.disponible = True
        producto.updated_at = datetime.utcnow()

        session.add(producto)

    return obtener_producto_service(session, producto.id)


# =========================================================
# ACTUALIZAR STOCK
# =========================================================
def actualizar_stock_service(session, producto_id: int, cantidad: int):

    producto = session.get(Producto, producto_id)

    if not producto or producto.deleted_at:
        raise HTTPException(404, "Producto no encontrado")

    nuevo_stock = producto.stock_cantidad + cantidad

    if nuevo_stock < 0:
        raise HTTPException(400, "Stock inválido")

    with UnitOfWork(session):
        producto.stock_cantidad = nuevo_stock
        producto.updated_at = datetime.utcnow()
        session.add(producto)
        session.flush()
        session.refresh(producto)

    return producto


# =========================================================
# ACTUALIZAR DISPONIBILIDAD
# =========================================================
def actualizar_disponibilidad_service(session, producto_id: int, disponible: bool):

    producto = session.get(Producto, producto_id)

    if not producto or producto.deleted_at:
        raise HTTPException(404, "Producto no encontrado")

    with UnitOfWork(session):
        producto.disponible = disponible
        producto.updated_at = datetime.utcnow()
        session.add(producto)
        session.flush()
        session.refresh(producto)

    return producto