from datetime import datetime
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import selectinload

import asyncio

from app.core.unit_of_work import UnitOfWork
from app.core.ws_manager import ws_manager

from app.models.formas_pago import FormaPago
from app.models.pedido import Pedido
from app.models.detalle_pedido import DetallePedido
from app.models.historial_estado_pedido import HistorialEstadoPedido
from app.models.ingrediente import Ingrediente
from app.models.producto_ingrediente import ProductoIngrediente

from app.repositorios.pedido_repository import PedidoRepository
from app.repositorios.producto_repository import ProductoRepository


class PedidoService:

    # =========================================================
    # ROLES
    # =========================================================
    def has_role(self, user, role: str) -> bool:
        return any(
            ur.rol_codigo == role
            for ur in user.usuario_roles
        )

    # =========================================================
    # CREATE PEDIDO (ASYNC)
    # =========================================================
    async def crear_pedido(self, session, data, user):
        pedido_repo = PedidoRepository(session)
        producto_repo = ProductoRepository(session)

        forma_pago = session.get(FormaPago, data.forma_pago_codigo)

        if not forma_pago:
            raise HTTPException(404, "Forma de pago no encontrada")

        if not forma_pago.habilitado:
            raise HTTPException(400, "Forma de pago deshabilitada")

        with UnitOfWork(session):

            pedido = Pedido(
                usuario_id=user.id,
                direccion_id=data.direccion_id,
                forma_pago_codigo=data.forma_pago_codigo,
                estado_codigo="PENDIENTE",
                subtotal=0,
                descuento=0,
                costo_envio=50,
                total=50,
                notas=data.notas,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )

            pedido_repo.crear(pedido)
            session.flush()

            subtotal = 0

            for item in data.detalles:

                producto = producto_repo.obtener_por_id(item.producto_id)

                if not producto or producto.deleted_at:
                    raise HTTPException(404, "Producto no encontrado")

                ingredientes_validos = {i.id for i in producto.ingredientes}
                ingredientes_ids = list(item.personalizacion or [])

                for ing_id in ingredientes_ids:
                    if ing_id not in ingredientes_validos:
                        raise HTTPException(
                            400,
                            f"Ingrediente {ing_id} no pertenece al producto {producto.id}"
                        )

                precio = float(producto.precio_base or 0)

                detalle = DetallePedido(
                    pedido_id=pedido.id,
                    producto_id=producto.id,
                    nombre_snapshot=producto.nombre,
                    precio_snapshot=precio,
                    subtotal_snapshot=precio * item.cantidad,
                    cantidad=item.cantidad,
                    personalizacion=ingredientes_ids,
                    created_at=datetime.utcnow()
                )

                session.add(detalle)
                subtotal += detalle.subtotal_snapshot

            pedido.subtotal = subtotal
            pedido.total = subtotal + pedido.costo_envio

            historial = HistorialEstadoPedido(
                pedido_id=pedido.id,
                estado_desde=None,
                estado_hacia="PENDIENTE",
                usuario_id=user.id,
                created_at=datetime.utcnow()
            )

            session.add(historial)

        # =========================
        # WEBSOCKET POST-COMMIT
        # =========================
        evento = {
            "event": "pedido_creado",
            "pedido_id": pedido.id,
            "usuario_id": user.id,
            "estado": "PENDIENTE",
            "timestamp": datetime.utcnow().isoformat() + "Z"
        }

        try:
            asyncio.create_task(ws_manager.broadcast_role("admin", evento))
            asyncio.create_task(ws_manager.broadcast_role("pedidos", evento))
            asyncio.create_task(ws_manager.broadcast_client(user.id, evento))
        except RuntimeError as e:
            print(f"⚠️ Error en WebSocket (crear_pedido): {e}")
            await ws_manager.broadcast_role("admin", evento)
            await ws_manager.broadcast_role("pedidos", evento)
            await ws_manager.broadcast_client(user.id, evento)

        return self._to_dict(pedido)

    # =========================================================
    # CAMBIAR ESTADO (ASYNC) - CORREGIDO CON DESCUENTO DE INGREDIENTES
    # =========================================================
    async def cambiar_estado(self, session, pedido_id: int, nuevo_estado: str, user):

        repo = PedidoRepository(session)

        with UnitOfWork(session):

            pedido = repo.obtener_por_id(pedido_id)

            if not pedido:
                raise HTTPException(404, "Pedido no encontrado")

            # ✅ VERIFICACIÓN DE ROLES CORREGIDA
            es_admin = self.has_role(user, "ADMIN")
            es_pedidos = self.has_role(user, "PEDIDOS")
            es_cliente = self.has_role(user, "CLIENT")
            es_dueno = pedido.usuario_id == user.id

            # CASO 1: ADMIN - puede hacer todo
            if es_admin:
                pass  # ✅ ADMIN puede cambiar a cualquier estado

            # CASO 2: PEDIDOS - solo puede avanzar (NO cancelar)
            elif es_pedidos:
                if nuevo_estado == "CANCELADO":
                    raise HTTPException(403, "El rol PEDIDOS no puede cancelar pedidos")

            # CASO 3: CLIENTE - solo puede cancelar sus propios pedidos
            elif es_cliente:
                if not es_dueno:
                    raise HTTPException(403, "No autorizado")
                if nuevo_estado != "CANCELADO":
                    raise HTTPException(403, "Solo puede cancelar sus propios pedidos")

            # CASO 4: Otro rol (no debería pasar)
            else:
                raise HTTPException(403, "No autorizado")

            # ✅ MÁQUINA DE ESTADOS
            estados_validos = {
                "PENDIENTE": ["CONFIRMADO", "CANCELADO"],
                "CONFIRMADO": ["EN_PREP", "CANCELADO"],
                "EN_PREP": ["ENTREGADO", "CANCELADO"],
                "ENTREGADO": [],
                "CANCELADO": []
            }

            estado_anterior = pedido.estado_codigo

            if nuevo_estado not in estados_validos.get(estado_anterior, []):
                raise HTTPException(400, f"No se puede {estado_anterior} → {nuevo_estado}")

            pedido.estado_codigo = nuevo_estado
            pedido.updated_at = datetime.utcnow()

            # =========================================================
            # ✅ STOCK: Descontar producto E INGREDIENTES (CORREGIDO)
            # =========================================================
            if nuevo_estado == "CONFIRMADO":
                from app.models.producto_ingrediente import ProductoIngrediente
                
                for detalle in pedido.detalles:
                    producto = detalle.producto
                    
                    # 1. Descontar stock del producto
                    if producto.stock_cantidad < detalle.cantidad:
                        raise HTTPException(400, f"Stock insuficiente del producto {producto.nombre}")
                    producto.stock_cantidad -= detalle.cantidad
                    session.add(producto)
                    
                    # 2. Descontar stock de cada ingrediente del producto
                    # Obtener todos los ProductoIngrediente del producto
                    pi_list = session.scalars(select(ProductoIngrediente).where(ProductoIngrediente.producto_id == producto.id)).all()
                    
                    for pi in pi_list:
                        # Obtener el ingrediente
                        ingrediente = session.get(Ingrediente, pi.ingrediente_id)
                        if ingrediente and pi.cantidad:
                            cantidad_ingrediente_total = pi.cantidad * detalle.cantidad
                            
                            if ingrediente.stock_cantidad < cantidad_ingrediente_total:
                                raise HTTPException(
                                    400, 
                                    f"Stock insuficiente del ingrediente {ingrediente.nombre}"
                                )
                            
                            ingrediente.stock_cantidad -= cantidad_ingrediente_total
                            session.add(ingrediente)

            historial = HistorialEstadoPedido(
                pedido_id=pedido.id,
                estado_desde=estado_anterior,
                estado_hacia=nuevo_estado,
                usuario_id=user.id,
                created_at=datetime.utcnow()
            )

            session.add(historial)
            session.add(pedido)

        # =========================
        # WEBSOCKET POST-COMMIT
        # =========================
        evento = {
            "event": "estado_cambiado",
            "pedido_id": pedido.id,
            "estado_anterior": estado_anterior,
            "estado_nuevo": nuevo_estado,
            "usuario_id": user.id,
            "timestamp": datetime.utcnow().isoformat() + "Z"
        }

        try:
            asyncio.create_task(ws_manager.broadcast_role("admin", evento))
            asyncio.create_task(ws_manager.broadcast_role("pedidos", evento))
            asyncio.create_task(ws_manager.broadcast_client(pedido.usuario_id, evento))
        except RuntimeError as e:
            print(f"⚠️ Error en WebSocket (cambiar_estado): {e}")
            await ws_manager.broadcast_role("admin", evento)
            await ws_manager.broadcast_role("pedidos", evento)
            await ws_manager.broadcast_client(pedido.usuario_id, evento)

        return self._to_dict(pedido)

    # =========================================================
    # LISTAR PEDIDOS
    # =========================================================
    def listar_pedidos(self, session, user):

        repo = PedidoRepository(session)

        if self.has_role(user, "ADMIN") or self.has_role(user, "PEDIDOS"):
            pedidos = repo.listar()
        else:
            pedidos = repo.listar(usuario_id=user.id)

        return [self._to_dict(p) for p in pedidos]

    # =========================================================
    # OBTENER PEDIDO
    # =========================================================
    def obtener_pedido(self, session, pedido_id: int, user):

        repo = PedidoRepository(session)

        pedido = repo.obtener_por_id(pedido_id)

        if not pedido or pedido.deleted_at:
            raise HTTPException(404, "Pedido no encontrado")

        pedido.historial.sort(key=lambda h: h.created_at)

        if self.has_role(user, "ADMIN") or self.has_role(user, "PEDIDOS"):
            return self._to_dict(pedido)

        if pedido.usuario_id != user.id:
            raise HTTPException(403, "No autorizado")

        return self._to_dict(pedido)

    # =========================================================
    # HISTORIAL
    # =========================================================
    def obtener_historial(self, session, pedido_id: int, user):

        repo = PedidoRepository(session)

        pedido = repo.obtener_por_id(pedido_id)

        if not pedido:
            raise HTTPException(404, "Pedido no encontrado")

        roles = [r.rol_codigo for r in user.usuario_roles]

        if "CLIENT" in roles and pedido.usuario_id != user.id:
            raise HTTPException(403, "No autorizado")

        return repo.obtener_historial(pedido_id)

    # =========================================================
    # AGREGAR DETALLE
    # =========================================================
    def agregar_detalle(self, session, pedido_id: int, data, user):

        pedido_repo = PedidoRepository(session)
        producto_repo = ProductoRepository(session)

        pedido = pedido_repo.obtener_por_id(pedido_id)

        if not pedido:
            raise HTTPException(404, "Pedido no encontrado")

        if pedido.usuario_id != user.id:
            raise HTTPException(403, "No autorizado")

        if pedido.estado_codigo != "PENDIENTE":
            raise HTTPException(400, "Solo se pueden agregar productos a pedidos pendientes")

        producto = producto_repo.obtener_por_id(data.producto_id)

        if not producto or producto.deleted_at:
            raise HTTPException(404, "Producto no encontrado")

        precio = float(producto.precio_base or 0)

        detalle = DetallePedido(
            pedido_id=pedido.id,
            producto_id=producto.id,
            nombre_snapshot=producto.nombre,
            precio_snapshot=precio,
            subtotal_snapshot=precio * data.cantidad,
            cantidad=data.cantidad,
            personalizacion=data.personalizacion or [],
            created_at=datetime.utcnow()
        )

        session.add(detalle)

        nuevo_subtotal = sum(d.subtotal_snapshot for d in pedido.detalles)
        pedido.subtotal = nuevo_subtotal
        pedido.total = nuevo_subtotal + pedido.costo_envio
        pedido.updated_at = datetime.utcnow()

        session.add(pedido)

        return self._to_dict(pedido)

    # =========================================================
    # ELIMINAR DETALLE (CON UoW)
    # =========================================================
    def eliminar_detalle(self, session, pedido_id: int, detalle_id: int, user):

        pedido_repo = PedidoRepository(session)

        pedido = pedido_repo.obtener_por_id(pedido_id)

        if not pedido:
            raise HTTPException(404, "Pedido no encontrado")

        if pedido.usuario_id != user.id:
            raise HTTPException(403, "No autorizado")

        if pedido.estado_codigo != "PENDIENTE":
            raise HTTPException(400, "Solo se pueden eliminar productos de pedidos pendientes")

        detalle = session.get(DetallePedido, detalle_id)

        if not detalle or detalle.pedido_id != pedido_id:
            raise HTTPException(404, "Detalle no encontrado")

        with UnitOfWork(session):
            session.delete(detalle)

            nuevo_subtotal = sum(d.subtotal_snapshot for d in pedido.detalles)
            pedido.subtotal = nuevo_subtotal
            pedido.total = nuevo_subtotal + pedido.costo_envio
            pedido.updated_at = datetime.utcnow()

            session.add(pedido)
            session.flush()
            session.refresh(pedido)

        return self._to_dict(pedido)

    # =========================================================
    # SERIALIZADOR
    # =========================================================
    def _to_dict(self, pedido: Pedido):

        return {
            "id": pedido.id,
            "usuario_id": pedido.usuario_id,
            "direccion_id": pedido.direccion_id,

            "direccion": {
                "id": pedido.direccion.id,
                "usuario_id": pedido.direccion.usuario_id,
                "alias": pedido.direccion.alias,
                "linea1": pedido.direccion.linea1,
                "linea2": pedido.direccion.linea2,
                "ciudad": pedido.direccion.ciudad,
                "provincia": pedido.direccion.provincia,
                "codigo_postal": pedido.direccion.codigo_postal,
                "latitud": pedido.direccion.latitud,
                "longitud": pedido.direccion.longitud,
                "es_principal": pedido.direccion.es_principal
            } if pedido.direccion else None,

            "estado_codigo": pedido.estado_codigo,
            "forma_pago_codigo": pedido.forma_pago_codigo,
            "subtotal": float(pedido.subtotal),
            "descuento": float(pedido.descuento),
            "costo_envio": float(pedido.costo_envio),
            "total": float(pedido.total),
            "notas": pedido.notas,

            "created_at": pedido.created_at,
            "updated_at": pedido.updated_at,

            "detalles": [
                {
                    "id": d.id,
                    "pedido_id": d.pedido_id,
                    "producto_id": d.producto_id,
                    "cantidad": d.cantidad,
                    "nombre_snapshot": d.nombre_snapshot or "",
                    "precio_snapshot": float(d.precio_snapshot or 0),
                    "subtotal_snapshot": float(d.subtotal_snapshot or 0),
                    "personalizacion": d.personalizacion or [],
                    "created_at": d.created_at
                }
                for d in (pedido.detalles or [])
            ],

            "historial": [
                {
                    "estado_desde": h.estado_desde,
                    "estado_hacia": h.estado_hacia,
                    "created_at": h.created_at
                }
                for h in (pedido.historial or [])
            ]
        }