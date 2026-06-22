import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/Axios";
import { useOrderStatusWS } from "../hooks/useOrderStatusWS";
import { Link } from "react-router-dom";

type PedidoDetalle = {
  id: number;
  estado_codigo: string;
  total: number;
  subtotal: number;
  costo_envio: number;
  created_at: string;
  detalles: {
    nombre_snapshot: string;
    cantidad: number;
    precio_snapshot: number;
  }[];
  historial?: {
    estado_desde: string | null;
    estado_hacia: string;
    created_at: string;
    motivo?: string;
  }[];
};

export default function SeguimientoPedidoPage() {
  const { id } = useParams<{ id: string }>();
  const [pedido, setPedido] = useState<PedidoDetalle | null>(null);
  const [loading, setLoading] = useState(true);

  const { pedidos } = useOrderStatusWS();

  const cargarPedido = async () => {
    try {
      const res = await api.get(`/pedidos/${id}`);
      setPedido(res.data);
    } catch (error) {
      console.error("Error cargando pedido:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPedido();
  }, [id]);

  useEffect(() => {
    if (!pedidos || !id) return;

    const pedidoActualizado = pedidos.find((p) => p.id === Number(id));
    
    if (pedidoActualizado) {
      cargarPedido();
    }
  }, [pedidos, id]);

  const getEstadoColor = (estado: string) => {
    const colors: Record<string, string> = {
      PENDIENTE: "bg-yellow-100 text-yellow-800",
      CONFIRMADO: "bg-blue-100 text-blue-800",
      EN_PREP: "bg-purple-100 text-purple-800",
      ENTREGADO: "bg-green-100 text-green-800",
      CANCELADO: "bg-red-100 text-red-800",
    };
    return colors[estado] || "bg-gray-100 text-gray-800";
  };

  const getEstadoEmoji = (estado: string) => {
    const emojis: Record<string, string> = {
      PENDIENTE: "⏳",
      CONFIRMADO: "✅",
      EN_PREP: "🍳",
      ENTREGADO: "🚚",
      CANCELADO: "❌",
    };
    return emojis[estado] || "📦";
  };

  const getEstadoBg = (estado: string) => {
    const colors: Record<string, string> = {
      PENDIENTE: "bg-yellow-500",
      CONFIRMADO: "bg-blue-500",
      EN_PREP: "bg-purple-500",
      ENTREGADO: "bg-green-500",
      CANCELADO: "bg-red-500",
    };
    return colors[estado] || "bg-gray-500";
  };

  const getProgress = (estado: string) => {
    if (estado === 'CANCELADO') return 100;
    const estados = ['PENDIENTE', 'CONFIRMADO', 'EN_PREP', 'ENTREGADO'];
    const index = estados.indexOf(estado);
    return Math.round(((index + 1) / estados.length) * 100);
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-4xl mb-3">⏳</p>
            <p className="text-gray-600">Cargando pedido...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!pedido) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">🔍</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">Pedido no encontrado</h2>
          <Link to="/mis-pedidos" className="text-indigo-600 hover:underline">
            ← Volver a mis pedidos
          </Link>
        </div>
      </div>
    );
  }

  const progress = getProgress(pedido.estado_codigo);
  const isCancelado = pedido.estado_codigo === 'CANCELADO';

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">🔍 Seguimiento de Pedido</h1>
        <Link to="/mis-pedidos" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
          ← Mis pedidos
        </Link>
      </div>

      {/* Estado actual */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Pedido #{pedido.id}</h2>
            <p className="text-sm text-gray-500">
              {new Date(pedido.created_at).toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            <span className={`px-4 py-2 text-lg font-bold rounded-full ${getEstadoColor(pedido.estado_codigo)}`}>
              {getEstadoEmoji(pedido.estado_codigo)} {pedido.estado_codigo}
            </span>
            <p className="font-bold text-2xl text-indigo-700 mt-1">${pedido.total}</p>
          </div>
        </div>
      </div>

      {/* 📊 BARRA DE PROGRESO */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">📊 Progreso del pedido</h3>
        
        <div className="relative pt-1">
          <div className="flex mb-2 items-center justify-between">
            <div>
              <span className={`text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full ${
                isCancelado ? 'bg-red-200 text-red-600' : 'bg-indigo-200 text-indigo-600'
              }`}>
                {isCancelado ? 'CANCELADO' : pedido.estado_codigo}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold inline-block text-indigo-600">
                {isCancelado ? '❌' : `${progress}%`}
              </span>
            </div>
          </div>
          
          <div className="overflow-hidden h-4 mb-4 text-xs flex rounded-full bg-gray-200">
            <div
              style={{ width: `${isCancelado ? 100 : progress}%` }}
              className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-700 ease-in-out rounded-full ${
                isCancelado ? 'bg-red-500' :
                pedido.estado_codigo === 'ENTREGADO' ? 'bg-green-500' :
                pedido.estado_codigo === 'EN_PREP' ? 'bg-purple-500' :
                pedido.estado_codigo === 'CONFIRMADO' ? 'bg-blue-500' :
                'bg-yellow-500'
              }`}
            >
              {!isCancelado && pedido.estado_codigo}
            </div>
          </div>
          
          {/* Pasos */}
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span className={pedido.estado_codigo === 'PENDIENTE' ? 'font-bold text-yellow-600' : ''}>
              ⏳ Pendiente
            </span>
            <span className={pedido.estado_codigo === 'CONFIRMADO' ? 'font-bold text-blue-600' : ''}>
              ✅ Confirmado
            </span>
            <span className={pedido.estado_codigo === 'EN_PREP' ? 'font-bold text-purple-600' : ''}>
              🍳 Preparación
            </span>
            <span className={pedido.estado_codigo === 'ENTREGADO' ? 'font-bold text-green-600' : ''}>
              🚚 Entregado
            </span>
          </div>
        </div>
      </div>

      {/* Detalles del pedido */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">📦 Productos</h3>
        <div className="space-y-2">
          {pedido.detalles.map((item, index) => (
            <div key={index} className="flex justify-between items-center border-b border-gray-100 pb-2 last:border-0">
              <span>{item.cantidad}x {item.nombre_snapshot}</span>
              <span className="font-medium">${item.precio_snapshot * item.cantidad}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 mt-4 pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>
            <span>${pedido.subtotal}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Envío</span>
            <span>${pedido.costo_envio}</span>
          </div>
          <div className="flex justify-between font-bold text-lg text-indigo-700 mt-2">
            <span>Total</span>
            <span>${pedido.total}</span>
          </div>
        </div>
      </div>

      {/* 📜 Historial de estados - TIMELINE */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-800 mb-6">📜 Historial de estados</h3>
        
        {pedido.historial && pedido.historial.length > 0 ? (
          <div className="relative">
            {/* Línea vertical */}
            <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gray-200"></div>
            
            <div className="space-y-6">
              {pedido.historial.map((h, index, arr) => {
                const esUltimo = index === arr.length - 1;
                
                return (
                  <div key={index} className="relative flex items-start gap-4 pl-4">
                    {/* Círculo con estado */}
                    <div className="relative z-10 flex-shrink-0">
                      <div className={`
                        w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm
                        ${getEstadoBg(h.estado_hacia)}
                        ${esUltimo ? 'ring-4 ring-green-200' : ''}
                      `}>
                        {esUltimo ? '✓' : index + 1}
                      </div>
                    </div>
                    
                    {/* Contenido */}
                    <div className="flex-1 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-gray-800">
                          {h.estado_hacia}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getEstadoColor(h.estado_hacia)}`}>
                          {getEstadoEmoji(h.estado_hacia)}
                        </span>
                        {h.estado_desde ? (
                          <span className="text-xs text-gray-400">
                            ← desde {h.estado_desde}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">
                            🚀 Creación del pedido
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(h.created_at).toLocaleString('es-AR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                      {esUltimo && (
                        <span className="inline-block mt-1 text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full">
                          ✅ Estado actual
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-gray-400 text-sm text-center py-8">Sin historial de estados</p>
        )}
      </div>

      {/* Badge de conexión WebSocket */}
      <div className="mt-4 text-center">
        <span className="text-xs text-green-500 bg-green-50 px-3 py-1 rounded-full">
          ● Actualizaciones en tiempo real activas
        </span>
      </div>
    </div>
  );
}