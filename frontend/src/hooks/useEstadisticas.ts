import { useQuery } from '@tanstack/react-query';
import { api } from '../api/Axios';

type ResumenResponse = {
  ventas_hoy: number;
  ticket_promedio: number;
  pedidos_activos: number;
  mes_actual: number;
  total_pedidos: number;
  total_ingresos: number;
};

type VentasPeriodoItem = {
  periodo: string;
  total_ventas: number;
  cantidad_pedidos: number;
};

type ProductoTopItem = {
  producto_id: number;
  nombre: string;
  cantidad_vendida: number;
  ingresos: number;
};

type PedidosEstadoItem = {
  estado_codigo: string;
  cantidad: number;
};

type IngresosFormaPagoItem = {
  forma_pago_codigo: string;
  total: number;
  cantidad: number;
};

// =========================================================
// QUERY: Resumen (KPIs)
// =========================================================
export const useResumen = () => {
  return useQuery<ResumenResponse>({
    queryKey: ['estadisticas', 'resumen'],
    queryFn: async () => {
      const res = await api.get('/estadisticas/resumen');
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutos
    refetchInterval: 1000 * 60 * 5, // Refrescar cada 5 minutos
  });
};

// =========================================================
// QUERY: Ventas por período
// =========================================================
export const useVentasPeriodo = (desde: string, hasta: string, agrupacion: string = 'day') => {
  return useQuery<VentasPeriodoItem[]>({
    queryKey: ['estadisticas', 'ventas', { desde, hasta, agrupacion }],
    queryFn: async () => {
      const res = await api.get(`/estadisticas/ventas?desde=${desde}&hasta=${hasta}&agrupacion=${agrupacion}`);
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
  });
};

// =========================================================
// QUERY: Top productos
// =========================================================
export const useProductosTop = (limit: number = 5) => {
  return useQuery<ProductoTopItem[]>({
    queryKey: ['estadisticas', 'productos-top', { limit }],
    queryFn: async () => {
      const res = await api.get(`/estadisticas/productos-top?limit=${limit}`);
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
  });
};

// =========================================================
// QUERY: Pedidos por estado
// =========================================================
export const usePedidosPorEstado = () => {
  return useQuery<PedidosEstadoItem[]>({
    queryKey: ['estadisticas', 'pedidos-por-estado'],
    queryFn: async () => {
      const res = await api.get('/estadisticas/pedidos-por-estado');
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
  });
};

// =========================================================
// QUERY: Ingresos por forma de pago
// =========================================================
export const useIngresosFormaPago = (desde: string, hasta: string) => {
  return useQuery<IngresosFormaPagoItem[]>({
    queryKey: ['estadisticas', 'ingresos', { desde, hasta }],
    queryFn: async () => {
      const res = await api.get(`/estadisticas/ingresos?desde=${desde}&hasta=${hasta}`);
      return res.data;
    },
    staleTime: 1000 * 60 * 5,
  });
};