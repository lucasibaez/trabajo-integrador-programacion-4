import { useState } from "react";
import { Link } from "react-router-dom";
import { useOrderStatusWS } from "../hooks/useOrderStatusWS";

// 📌 Ya no necesitas definir el tipo Pedido aquí, viene del hook
export default function MisPedidosPage() {
  const { pedidos, loading, isConnected } = useOrderStatusWS();
  const [pedidoExpandido, setPedidoExpandido] = useState<number | null>(null);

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

  const toggleExpandir = (id: number) => {
    setPedidoExpandido(pedidoExpandido === id ? null : id);
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-4xl mb-3">⏳</p>
            <p className="text-gray-600">Cargando tus pedidos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">📋 Mis Pedidos</h1>
        <div className="flex items-center gap-3">
          {!isConnected && (
            <span className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded-full">
              ⚠️ Sin conexión en tiempo real
            </span>
          )}
          {isConnected && (
            <span className="text-xs text-green-500 bg-green-50 px-2 py-1 rounded-full">
              ● En vivo
            </span>
          )}
          <Link to="/productos" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
            ← Seguir comprando
          </Link>
        </div>
      </div>

      {pedidos.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">🛒</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">No tienes pedidos aún</h2>
          <p className="text-gray-400 mb-6">Explora el catálogo y realiza tu primera compra.</p>
          <Link to="/productos">
            <button className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md hover:shadow-lg font-medium">
              Ver productos
            </button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {pedidos.map((pedido) => (
            <div
              key={pedido.id}
              className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow"
            >
              {/* CABECERA */}
              <div
                className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleExpandir(pedido.id)}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-gray-800">Pedido #{pedido.id}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(pedido.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 text-sm font-medium rounded-full ${getEstadoColor(pedido.estado_codigo)}`}>
                      {getEstadoEmoji(pedido.estado_codigo)} {pedido.estado_codigo}
                    </span>
                    <p className="font-bold text-lg text-indigo-700 mt-1">${pedido.total}</p>
                  </div>
                </div>
                <div className="text-sm text-gray-500 mt-2 flex justify-between">
                  <span>{pedido.detalles?.length || 0} productos</span>
                  <span className="text-xs text-gray-400">
                    Click para ver detalles {pedidoExpandido === pedido.id ? "▲" : "▼"}
                  </span>
                </div>
              </div>

              {/* DETALLE EXPANDIDO */}
              {pedidoExpandido === pedido.id && (
                <div className="p-4 border-t border-gray-200 bg-gray-50">
                  <h4 className="font-semibold text-gray-700 mb-2">📦 Productos</h4>
                  <div className="space-y-1 mb-4">
                    {pedido.detalles?.map((item, index) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span>{item.cantidad}x {item.nombre_snapshot}</span>
                        <span>${item.precio_snapshot * item.cantidad}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-gray-200 pt-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Subtotal</span>
                      <span>${pedido.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Envío</span>
                      <span>${pedido.costo_envio}</span>
                    </div>
                    <div className="flex justify-between font-bold text-lg text-indigo-700">
                      <span>Total</span>
                      <span>${pedido.total}</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <Link to={`/pedido/${pedido.id}`}>
                      <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors">
                        🔍 Ver seguimiento completo
                      </button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}