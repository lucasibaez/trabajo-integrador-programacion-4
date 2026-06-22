import { useEffect, useState, useCallback, useRef } from 'react';
import { useWSStore } from '../stores/wsStore';
import { useAuthStore } from '../stores/authStore';
import { api } from '../api/Axios';

// 📌 Definimos el tipo completo de Pedido con detalles
type PedidoCompleto = {
  id: number;
  usuario_id: number;
  estado_codigo: string;
  total: number;
  subtotal: number;
  costo_envio: number;
  created_at: string;
  detalles?: {
    nombre_snapshot: string;
    cantidad: number;
    precio_snapshot: number;
    subtotal_snapshot?: number;
    personalizacion?: number[];
  }[];
};

type WSMessage = {
  event: string;
  pedido_id: number;
  estado_anterior?: string | null;
  estado_nuevo?: string;
  usuario_id?: number | null;
  motivo?: string | null;
  timestamp: string;
};

export const useOrderStatusWS = () => {
  const { isConnected, setConnected, setLastMessage, resetReconnectAttempts, incrementReconnectAttempts } = useWSStore();
  const { user } = useAuthStore();

  // 📌 Usamos el tipo completo aquí
  const [pedidos, setPedidos] = useState<PedidoCompleto[]>([]);
  const [loading, setLoading] = useState(true);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const cargarPedidos = useCallback(async () => {
    try {
      const res = await api.get('/pedidos');
      // 📌 Aseguramos que los datos sean del tipo correcto
      setPedidos(res.data || []);
    } catch (error) {
      console.error('Error cargando pedidos:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/pedidos`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('🔌 WebSocket conectado (useOrderStatusWS)');
        setConnected(true);
        setReconnectAttempts(0);
        resetReconnectAttempts();
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as WSMessage;
          console.log('📨 WebSocket mensaje (useOrderStatusWS):', data);

          setLastMessage(data);

          if (data.event === 'estado_cambiado' && data.pedido_id && data.estado_nuevo) {
            setPedidos((prev) =>
              prev.map((p) =>
                p.id === data.pedido_id ? { ...p, estado_codigo: data.estado_nuevo! } : p
              )
            );
          }

          if (data.event === 'pedido_creado' && data.pedido_id) {
            cargarPedidos();
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = (event) => {
        console.log('🔌 WebSocket desconectado (useOrderStatusWS):', event.code);
        setConnected(false);
        wsRef.current = null;

        if (event.code !== 1000) {
          scheduleReconnect();
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error (useOrderStatusWS):', error);
      };
    } catch (error) {
      console.error('Error al conectar WebSocket (useOrderStatusWS):', error);
      scheduleReconnect();
    }
  }, [setConnected, resetReconnectAttempts, setLastMessage, cargarPedidos]);

  const scheduleReconnect = useCallback(() => {
    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
    console.log(`🔄 Reconectando en ${delay}ms (intento ${reconnectAttempts + 1})`);

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    reconnectTimeoutRef.current = setTimeout(() => {
      setReconnectAttempts((prev) => prev + 1);
      incrementReconnectAttempts();
      connect();
    }, delay);
  }, [reconnectAttempts, incrementReconnectAttempts, connect]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close(1000, 'Desconexión intencional');
      wsRef.current = null;
    }

    setConnected(false);
  }, [setConnected]);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  useEffect(() => {
    if (user) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [user, connect, disconnect]);

  // 📌 Retornamos los pedidos con el tipo correcto
  return { pedidos, loading, isConnected, reconnectAttempts, refetch: cargarPedidos };
};