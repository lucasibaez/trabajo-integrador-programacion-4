from sqlmodel import Session, select, func
from datetime import datetime, timedelta, date
from sqlalchemy import and_, extract, text

from app.models.pedido import Pedido
from app.models.detalle_pedido import DetallePedido
from app.models.pago import Pago
from app.models.estado_pedido import EstadoPedido


class EstadisticaRepository:

    def __init__(self, session: Session):
        self.session = session

    # =========================================================
    # RESUMEN (KPIs)
    # =========================================================
    def get_resumen(self) -> dict:
        hoy = date.today()
        inicio_hoy = datetime.combine(hoy, datetime.min.time())
        fin_hoy = datetime.combine(hoy, datetime.max.time())
        inicio_mes = datetime(hoy.year, hoy.month, 1)

        # Ventas hoy (solo pedidos CONFIRMADOS, EN_PREP, ENTREGADO)
        ventas_hoy = self.session.exec(
            select(func.coalesce(func.sum(Pedido.total), 0))
            .where(
                Pedido.created_at >= inicio_hoy,
                Pedido.created_at <= fin_hoy,
                Pedido.estado_codigo.in_(["CONFIRMADO", "EN_PREP", "ENTREGADO"])
            )
        ).first() or 0.0

        # Total pedidos (excluyendo CANCELADO)
        total_pedidos = self.session.exec(
            select(func.count(Pedido.id))
            .where(Pedido.estado_codigo != "CANCELADO")
        ).first() or 0

        # Ingresos totales (excluyendo CANCELADO)
        total_ingresos = self.session.exec(
            select(func.coalesce(func.sum(Pedido.total), 0))
            .where(Pedido.estado_codigo != "CANCELADO")
        ).first() or 0.0

        # Ticket promedio
        ticket_promedio = 0.0
        if total_pedidos > 0:
            ticket_promedio = total_ingresos / total_pedidos

        # Pedidos activos (PENDIENTE + CONFIRMADO + EN_PREP)
        pedidos_activos = self.session.exec(
            select(func.count(Pedido.id))
            .where(Pedido.estado_codigo.in_(["PENDIENTE", "CONFIRMADO", "EN_PREP"]))
        ).first() or 0

        # Mes actual
        mes_actual = self.session.exec(
            select(func.coalesce(func.sum(Pedido.total), 0))
            .where(
                Pedido.created_at >= inicio_mes,
                Pedido.estado_codigo.in_(["CONFIRMADO", "EN_PREP", "ENTREGADO"])
            )
        ).first() or 0.0

        return {
            "ventas_hoy": float(ventas_hoy),
            "ticket_promedio": float(ticket_promedio),
            "pedidos_activos": pedidos_activos,
            "mes_actual": float(mes_actual),
            "total_pedidos": total_pedidos,
            "total_ingresos": float(total_ingresos)
        }

    # =========================================================
    # VENTAS POR PERIODO
    # =========================================================
    def get_ventas_periodo(self, desde: date, hasta: date, agrupacion: str = "day"):
        if agrupacion == "day":
            formato = "YYYY-MM-DD"
        elif agrupacion == "week":
            formato = "IYYY-\"W\"IW"
        elif agrupacion == "month":
            formato = "YYYY-MM"
        else:
            formato = "YYYY-MM-DD"

        query = text(f"""
            SELECT 
                TO_CHAR(p.created_at, '{formato}') as periodo,
                COALESCE(SUM(p.total), 0) as total_ventas,
                COUNT(p.id) as cantidad_pedidos
            FROM pedidos p
            WHERE 
                p.created_at::date BETWEEN :desde AND :hasta
                AND p.estado_codigo NOT IN ('CANCELADO')
            GROUP BY periodo
            ORDER BY periodo
        """)

        result = self.session.execute(query, {"desde": desde, "hasta": hasta})
        rows = result.fetchall()
        
        return [{"periodo": r[0], "total_ventas": float(r[1]), "cantidad_pedidos": r[2]} for r in rows]

    # =========================================================
    # TOP PRODUCTOS
    # =========================================================
    def get_productos_top(self, limit: int = 5):
        query = text("""
            SELECT 
                dp.producto_id,
                p.nombre,
                SUM(dp.cantidad) as cantidad_vendida,
                COALESCE(SUM(dp.subtotal_snapshot), 0) as ingresos
            FROM detalles_pedido dp
            JOIN pedidos ped ON dp.pedido_id = ped.id
            JOIN producto p ON dp.producto_id = p.id
            WHERE 
                ped.estado_codigo NOT IN ('CANCELADO')
                AND ped.deleted_at IS NULL
            GROUP BY dp.producto_id, p.nombre
            ORDER BY ingresos DESC
            LIMIT :limit
        """)

        result = self.session.execute(query, {"limit": limit})
        rows = result.fetchall()
        
        return [{
            "producto_id": r[0],
            "nombre": r[1],
            "cantidad_vendida": r[2],
            "ingresos": float(r[3])
        } for r in rows]

    # =========================================================
    # PEDIDOS POR ESTADO
    # =========================================================
    def get_pedidos_por_estado(self):
        query = text("""
            SELECT 
                estado_codigo,
                COUNT(*) as cantidad
            FROM pedidos
            WHERE deleted_at IS NULL
            GROUP BY estado_codigo
            ORDER BY estado_codigo
        """)

        result = self.session.execute(query)
        rows = result.fetchall()
        
        return [{"estado_codigo": r[0], "cantidad": r[1]} for r in rows]

    # =========================================================
    # INGRESOS POR FORMA DE PAGO
    # =========================================================
    def get_ingresos_por_forma_pago(self, desde: date, hasta: date):
        query = text("""
            SELECT 
                p.forma_pago_codigo,
                COALESCE(SUM(p.total), 0) as total,
                COUNT(p.id) as cantidad
            FROM pedidos p
            JOIN pagos pag ON p.id = pag.pedido_id
            WHERE 
                p.created_at::date BETWEEN :desde AND :hasta
                AND p.estado_codigo NOT IN ('CANCELADO')
                AND pag.mp_status = 'approved'
            GROUP BY p.forma_pago_codigo
            ORDER BY total DESC
        """)

        result = self.session.execute(query, {"desde": desde, "hasta": hasta})
        rows = result.fetchall()
        
        return [{
            "forma_pago_codigo": r[0],
            "total": float(r[1]),
            "cantidad": r[2]
        } for r in rows]