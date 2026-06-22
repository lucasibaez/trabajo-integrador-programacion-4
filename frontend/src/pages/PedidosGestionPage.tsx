import { useEffect, useState } from "react";
import { api } from "../api/Axios";
import { useAuthStore } from "../stores/authStore";

type Pedido = {
  id: number;
  usuario_id: number;
  estado_codigo: string;
  total: number;
  subtotal: number;
  costo_envio: number;
  created_at: string;
};

export default function PedidosGestionPage() {
  const { user } = useAuthStore(); // ✅ Para saber si es ADMIN
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [cambiandoEstado, setCambiandoEstado] = useState<number | null>(null);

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

  const cargarPedidos = async () => {
    try {
      const res = await api.get("/pedidos");
      setPedidos(res.data || []);
    } catch (error) {
      console.error("Error cargando pedidos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPedidos();
  }, []);

  const cambiarEstado = async (id: number, nuevoEstado: string) => {
    setCambiandoEstado(id);
    try {
      await api.patch(`/pedidos/${id}/estado?nuevo_estado=${nuevoEstado}`);
      await cargarPedidos();
    } catch (error: any) {
      alert(`❌ Error: ${error.response?.data?.detail || "No autorizado"}`);
    } finally {
      setCambiandoEstado(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-4xl mb-3">⏳</p>
            <p className="text-gray-600">Cargando pedidos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">📋 Gestión de Pedidos</h1>
        <span className="text-sm text-gray-500 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
          {pedidos.length} pedidos totales
        </span>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <p className="text-blue-800 text-sm">
          ℹ️ Solo puedes ver pedidos y avanzar sus estados (CONFIRMADO → EN_PREP → ENTREGADO).
        </p>
      </div>

      {pedidos.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">📭</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">No hay pedidos</h2>
          <p className="text-gray-400">No hay pedidos para gestionar.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuario</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {pedidos.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">#{p.id}</td>
                    <td className="px-4 py-4 text-sm text-gray-600">{p.usuario_id}</td>
                    <td className="px-4 py-4 text-sm text-gray-600 text-right">${p.total}</td>
                    <td className="px-4 py-4">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getEstadoColor(p.estado_codigo)}`}>
                        {getEstadoEmoji(p.estado_codigo)} {p.estado_codigo}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {p.estado_codigo === "PENDIENTE" && (
                          <button
                            onClick={() => cambiarEstado(p.id, "CONFIRMADO")}
                            disabled={cambiandoEstado === p.id}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-xs rounded-lg transition-colors shadow-sm hover:shadow-md"
                          >
                            ✅ Confirmar
                          </button>
                        )}
                        {p.estado_codigo === "CONFIRMADO" && (
                          <button
                            onClick={() => cambiarEstado(p.id, "EN_PREP")}
                            disabled={cambiandoEstado === p.id}
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white text-xs rounded-lg transition-colors shadow-sm hover:shadow-md"
                          >
                            🍳 Preparar
                          </button>
                        )}
                        {p.estado_codigo === "EN_PREP" && (
                          <button
                            onClick={() => cambiarEstado(p.id, "ENTREGADO")}
                            disabled={cambiandoEstado === p.id}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-xs rounded-lg transition-colors shadow-sm hover:shadow-md"
                          >
                            🚚 Entregar
                          </button>
                        )}
                        {/* ❌ Cancelar - SOLO ADMIN */}
                        {user?.roles?.includes("ADMIN") && 
                         p.estado_codigo !== "ENTREGADO" && 
                         p.estado_codigo !== "CANCELADO" && (
                          <button
                            onClick={() => {
                              if (confirm("¿Estás seguro de cancelar este pedido?")) {
                                cambiarEstado(p.id, "CANCELADO");
                              }
                            }}
                            disabled={cambiandoEstado === p.id}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white text-xs rounded-lg transition-colors shadow-sm hover:shadow-md"
                          >
                            ❌ Cancelar
                          </button>
                        )}
                        {cambiandoEstado === p.id && (
                          <span className="text-xs text-gray-400 animate-pulse">⏳</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}