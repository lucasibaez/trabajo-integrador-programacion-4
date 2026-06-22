import { useEffect, useState } from 'react';
import { useWSStore } from '../stores/wsStore';
import { api } from '../api/Axios';

type Pedido = {
  id: number;
  usuario_id: number;
  estado_codigo: string;
  total: number;
  subtotal: number;
  costo_envio: number;
  created_at: string;
};

export const usePedidosWS = () => {
  const { lastMessage, isConnected } = useWSStore();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);

  const cargarPedidos = async () => {
    try {
      const res = await api.get('/pedidos');
      setPedidos(res.data || []);
    } catch (error) {
      console.error('Error cargando pedidos:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPedidos();
  }, []);

  // Escuchar cambios de estado via WebSocket
  useEffect(() => {
    if (!lastMessage) return;

    const { event, pedido_id, estado_nuevo } = lastMessage;

    if (event === 'estado_cambiado' && pedido_id && estado_nuevo) {
      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedido_id ? { ...p, estado_codigo: estado_nuevo } : p
        )
      );
    }

    if (event === 'pedido_creado' && pedido_id) {
      // Recargar pedidos para obtener el nuevo
      cargarPedidos();
    }
  }, [lastMessage]);

  return { pedidos, loading, isConnected, refetch: cargarPedidos };
};