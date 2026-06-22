import { useEffect, useState } from "react";

type Pedido = {
  id: number;
  usuario_id: number;
  estado_codigo: string;
  total: number;
  subtotal: number;
  costo_envio: number;
  created_at: string;

  direccion?: {
    id: number;
    linea1: string;
    linea2?: string;
    ciudad: string;
    provincia: string;
    codigo_postal?: string;
  };

  detalles?: any[];
};

export default function PedidosPage() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState<Pedido | null>(null);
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

  // =========================
  // WS (PEDIDOS)
  // =========================
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/pedidos`;
    
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
        console.log("WS PEDIDOS CONECTADO");
    };

    ws.onmessage = (event) => {
        console.log("WS PEDIDOS EVENTO:", event.data);

        try {
            const data = JSON.parse(event.data);
            const eventType = data.event || data.type;

            if (eventType === "pedido_creado" || eventType === "PEDIDO_CREADO") {
                const payload = data.payload ?? data;
                setPedidos((prev) => [
                    {
                        id: payload.pedido_id,
                        usuario_id: payload.usuario_id,
                        estado_codigo: payload.estado || "PENDIENTE",
                        total: 0,
                        subtotal: 0,
                        costo_envio: 0,
                        created_at: payload.timestamp || new Date().toISOString(),
                    },
                    ...prev,
                ]);
            }

            if (eventType === "estado_cambiado" || eventType === "ESTADO_CAMBIADO") {
                const payload = data.payload ?? data;
                setPedidos((prev) =>
                    prev.map((p) =>
                        p.id === payload.pedido_id
                            ? { ...p, estado_codigo: payload.estado_nuevo }
                            : p
                    )
                );
                setPedidoSeleccionado((prev) =>
                    prev && prev.id === payload.pedido_id
                        ? { ...prev, estado_codigo: payload.estado_nuevo }
                        : prev
                );
            }
        } catch (e) {
            console.log("WS parse error:", e);
        }
    };

    ws.onclose = (e) => {
        console.log("WS PEDIDOS CERRADO:", e.code);
    };

    ws.onerror = (err) => {
        console.log("WS PEDIDOS ERROR:", err);
    };

    return () => {
        ws.close();
    };
  }, []);

  // =========================
  // HTTP FETCH INICIAL
  // =========================
  const cargarPedidos = async () => {
    try {
      const res = await fetch("/pedidos", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      setPedidos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log("Error pedidos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPedidos();
  }, []);

  // =========================
  // CAMBIAR ESTADO
  // =========================
  const cambiarEstado = async (pedidoId: number, nuevoEstado: string) => {
    setCambiandoEstado(pedidoId);
    try {
      const res = await fetch(
        `/pedidos/${pedidoId}/estado?nuevo_estado=${nuevoEstado}`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      if (!res.ok) {
        const err = await res.json();
        alert(err.detail || "Error cambiando estado");
        return;
      }

      // Actualizar localmente
      setPedidos((prev) =>
        prev.map((p) =>
          p.id === pedidoId ? { ...p, estado_codigo: nuevoEstado } : p
        )
      );
      if (pedidoSeleccionado?.id === pedidoId) {
        setPedidoSeleccionado({ ...pedidoSeleccionado, estado_codigo: nuevoEstado });
      }
    } catch (error) {
      console.log("Error cambiando estado:", error);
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
        <h1 className="text-3xl font-bold text-indigo-700">📋 Pedidos</h1>
        <span className="text-sm text-gray-500 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
          {pedidos.length} pedidos totales
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LISTADO */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">📋 Listado</h2>

          {pedidos.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-5xl mb-3">📭</p>
              <p className="text-lg font-medium">No hay pedidos</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {pedidos.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4 text-sm font-medium text-gray-900">#{p.id}</td>
                      <td className="px-4 py-4 text-sm text-gray-600 text-right">${p.total}</td>
                      <td className="px-4 py-4">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${getEstadoColor(p.estado_codigo)}`}>
                          {getEstadoEmoji(p.estado_codigo)} {p.estado_codigo}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => setPedidoSeleccionado(p)}
                          className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors shadow-sm hover:shadow-md"
                        >
                          👁️ Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* DETALLE */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
          {!pedidoSeleccionado ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <p className="text-5xl mb-3">👈</p>
              <p className="text-lg font-medium">Seleccioná un pedido</p>
              <p className="text-sm">Hacé clic en "Ver" en la lista de pedidos</p>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Pedido #{pedidoSeleccionado.id}</h2>
                <span className={`px-4 py-2 text-sm font-medium rounded-full ${getEstadoColor(pedidoSeleccionado.estado_codigo)}`}>
                  {getEstadoEmoji(pedidoSeleccionado.estado_codigo)} {pedidoSeleccionado.estado_codigo}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                <div>
                  <span className="text-gray-500">Usuario:</span>
                  <span className="font-medium ml-1">{pedidoSeleccionado.usuario_id}</span>
                </div>
                <div>
                  <span className="text-gray-500">Fecha:</span>
                  <span className="font-medium ml-1">
                    {new Date(pedidoSeleccionado.created_at).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Subtotal:</span>
                  <span className="font-medium ml-1">${pedidoSeleccionado.subtotal}</span>
                </div>
                <div>
                  <span className="text-gray-500">Envío:</span>
                  <span className="font-medium ml-1">${pedidoSeleccionado.costo_envio}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">Dirección:</span>
                  <span className="font-medium ml-1">
                    {pedidoSeleccionado.direccion
                      ? `${pedidoSeleccionado.direccion.linea1} - ${pedidoSeleccionado.direccion.ciudad}`
                      : "Sin dirección"}
                  </span>
                </div>
                <div className="col-span-2 text-lg">
                  <span className="text-gray-500">Total:</span>
                  <span className="font-bold ml-1 text-indigo-700">${pedidoSeleccionado.total}</span>
                </div>
              </div>

              <hr className="my-4" />

              <h3 className="font-semibold text-gray-800 mb-2">📦 Detalles</h3>
              {pedidoSeleccionado.detalles?.length ? (
                <div className="bg-gray-50 rounded-xl p-3 space-y-2 max-h-48 overflow-y-auto">
                  {pedidoSeleccionado.detalles.map((d: any, i: number) => (
                    <div key={i} className="flex justify-between items-center text-sm border-b border-gray-200 pb-2 last:border-0">
                      <span className="font-medium">{d.nombre_snapshot}</span>
                      <span className="text-gray-600">{d.cantidad}x</span>
                      <span className="font-medium">${d.subtotal_snapshot}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm">Sin detalles</p>
              )}

              <hr className="my-4" />

              <h3 className="font-semibold text-gray-800 mb-3">🔄 Cambiar estado</h3>

              {/* Estados disponibles según FSM */}
              <div className="flex flex-wrap gap-2">
                {pedidoSeleccionado.estado_codigo === "PENDIENTE" && (
                  <button
                    onClick={() => cambiarEstado(pedidoSeleccionado.id, "CONFIRMADO")}
                    disabled={cambiandoEstado === pedidoSeleccionado.id}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors shadow-sm hover:shadow-md"
                  >
                    ✅ Confirmar
                  </button>
                )}
                {pedidoSeleccionado.estado_codigo === "CONFIRMADO" && (
                  <button
                    onClick={() => cambiarEstado(pedidoSeleccionado.id, "EN_PREP")}
                    disabled={cambiandoEstado === pedidoSeleccionado.id}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors shadow-sm hover:shadow-md"
                  >
                    🍳 En Preparación
                  </button>
                )}
                {pedidoSeleccionado.estado_codigo === "EN_PREP" && (
                  <button
                    onClick={() => cambiarEstado(pedidoSeleccionado.id, "ENTREGADO")}
                    disabled={cambiandoEstado === pedidoSeleccionado.id}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors shadow-sm hover:shadow-md"
                  >
                    🚚 Entregar
                  </button>
                )}
                {pedidoSeleccionado.estado_codigo !== "ENTREGADO" && pedidoSeleccionado.estado_codigo !== "CANCELADO" && (
                  <button
                    onClick={() => {
                      if (confirm("¿Estás seguro de cancelar este pedido?")) {
                        cambiarEstado(pedidoSeleccionado.id, "CANCELADO");
                      }
                    }}
                    disabled={cambiandoEstado === pedidoSeleccionado.id}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors shadow-sm hover:shadow-md"
                  >
                    ❌ Cancelar
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}