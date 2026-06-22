from datetime import datetime
from fastapi import HTTPException
from sqlmodel import Session, select

from app.models.pago import Pago
from app.models.usuario import Usuario
from app.models.rol import Rol
from app.models.usuario_rol import UsuarioRol
from app.repositorios.pedido_repository import PedidoRepository
from app.repositorios.pago_repository import PagoRepository
from app.services.mercadopago_service import crear_preferencia
from app.services.pedido_service import PedidoService
from app.core.unit_of_work import UnitOfWork
from app.core.security import hash_password


class PagoService:

    def crear_pago(self, session, pedido_id: int, user):

        pedido_repo = PedidoRepository(session)
        pago_repo = PagoRepository(session)

        pedido = pedido_repo.obtener_por_id(pedido_id)

        if not pedido:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")

        if pedido.usuario_id != user.id:
            raise HTTPException(status_code=403, detail="No autorizado")

        if pedido.estado_codigo == "CANCELADO":
            raise HTTPException(status_code=400, detail="Pedido cancelado")

        # =====================================================
        # external_reference (TU SISTEMA)
        # =====================================================
        external_reference = f"PED-{pedido.id}-{int(datetime.utcnow().timestamp())}"

        # =====================================================
        # CREAR PREFERENCIA MP
        # =====================================================
        try:
            preferencia = crear_preferencia(
                pedido_id=pedido.id,
                monto=float(pedido.total),
                external_reference=external_reference
            )
        except Exception as e:
            print(f"Error al crear preferencia MP: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Error con Mercado Pago: {str(e)}")

        # =====================================================
        # CREAR PAGO EN BD - CON UoW
        # =====================================================
        with UnitOfWork(session):
            pago = Pago(
                pedido_id=pedido.id,
                mp_status="pending",
                transaction_amount=float(pedido.total),
                external_reference=external_reference,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )

            pago_repo.crear(pago)
            session.flush()
            session.refresh(pago)

        return {
            "pago_id": pago.id,
            "pedido_id": pedido.id,
            "external_reference": pago.external_reference,
            "estado": pago.mp_status,
            "monto": pago.transaction_amount,
            "init_point": preferencia["init_point"]
        }

    # =========================================================
    # CAMBIAR ESTADO DE PAGO
    # =========================================================
    def cambiar_estado_pago(self, session, pago_id: int, estado: str):
        pago_repo = PagoRepository(session)
        pedido_repo = PedidoRepository(session)

        pago = pago_repo.obtener_por_id(pago_id)
        if not pago:
            raise HTTPException(status_code=404, detail="Pago no encontrado")

        with UnitOfWork(session):
            pago_repo.actualizar_estado(pago, estado)

            if estado == "approved":
                pedido = pedido_repo.obtener_por_id(pago.pedido_id)
                if pedido:
                    pedido.estado_codigo = "CONFIRMADO"
                    session.add(pedido)

            session.flush()
            session.refresh(pago)

        return {
            "id": pago.id,
            "estado": pago.mp_status,
            "detalle": pago.mp_status_detail
        }

    # =========================================================
    # OBTENER USUARIO SISTEMA
    # =========================================================
    def get_system_user(self, session: Session) -> Usuario:
        """Obtiene o crea el usuario sistema para el webhook"""
        user = session.exec(
            select(Usuario).where(Usuario.email == "sistema@foodstore.com")
        ).first()
        
        if not user:
            with UnitOfWork(session):
                user = Usuario(
                    nombre="Sistema",
                    apellido="MercadoPago",
                    email="sistema@foodstore.com",
                    password_hash=hash_password("sistema123"),
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                session.add(user)
                session.flush()
                session.refresh(user)
                
                admin_role = session.exec(select(Rol).where(Rol.codigo == "ADMIN")).first()
                if admin_role:
                    user_role = UsuarioRol(
                        usuario_id=user.id,
                        rol_codigo=admin_role.codigo,
                        created_at=datetime.utcnow()
                    )
                    session.add(user_role)
                    session.flush()
        
        return user

    # =========================================================
    # PROCESAR WEBHOOK DE MERCADO PAGO
    # =========================================================
    async def procesar_webhook_pago(self, session, payment_id: int, external_reference: str):
        """Procesa el pago aprobado desde el webhook"""
        pago_repo = PagoRepository(session)
        pedido_service = PedidoService()

        pago = pago_repo.obtener_por_external_reference(external_reference)
        if not pago:
            raise HTTPException(status_code=404, detail="Pago no encontrado")

        with UnitOfWork(session):
            pago.mp_status = "approved"
            pago.mp_payment_id = int(payment_id)
            pago.updated_at = datetime.utcnow()
            session.add(pago)
            session.flush()

        system_user = self.get_system_user(session)
        await pedido_service.cambiar_estado(
            session,
            pago.pedido_id,
            "CONFIRMADO",
            system_user
        )

        return pago