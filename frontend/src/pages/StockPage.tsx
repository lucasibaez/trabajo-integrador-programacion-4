import { useEffect, useState } from "react";
import { api } from "../api/Axios";
import { useOrderStatusWS } from "../hooks/useOrderStatusWS";

type Producto = {
  id: number;
  nombre: string;
  stock_cantidad: number;
  disponible: boolean;
};

type ProductoResponse = {
  items: Producto[];
  total: number;
  offset: number;
  limit: number;
  pages: number;
};

export default function StockPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [actualizando, setActualizando] = useState<number | null>(null);
  
  // ✅ Paginación
  const [offset, setOffset] = useState(0);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  
  const { pedidos } = useOrderStatusWS();

  const cargarProductos = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/productos?offset=${offset}&limit=${limit}`);
      const data: ProductoResponse = res.data;
      setProductos(data.items || []);
      setTotal(data.total || 0);
      setPages(data.pages || 0);
    } catch (error) {
      console.error("Error cargando productos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pedidos && pedidos.length > 0) {
      console.log('🔄 Recargando stock por cambio en pedidos');
      cargarProductos();
    }
  }, [pedidos]);

  useEffect(() => {
    cargarProductos();
  }, [offset]);

  const actualizarStock = async (id: number, cantidad: number) => {
    if (cantidad === 0) return;
    
    setActualizando(id);
    try {
      await api.patch(`/productos/${id}/stock`, { cantidad });
      await cargarProductos();
    } catch (error) {
      console.error("Error actualizando stock:", error);
      alert("Error al actualizar stock");
    } finally {
      setActualizando(null);
    }
  };

  const toggleDisponibilidad = async (id: number, disponible: boolean) => {
    setActualizando(id);
    try {
      await api.patch(`/productos/${id}/disponibilidad?disponible=${!disponible}`);
      await cargarProductos();
    } catch (error) {
      console.error("Error cambiando disponibilidad:", error);
      alert("Error al cambiar disponibilidad");
    } finally {
      setActualizando(null);
    }
  };

  const paginaAnterior = () => {
    if (offset > 0) {
      setOffset(offset - limit);
    }
  };

  const paginaSiguiente = () => {
    if (offset + limit < total) {
      setOffset(offset + limit);
    }
  };

  const paginaActual = Math.floor(offset / limit) + 1;

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-4xl mb-3">⏳</p>
            <p className="text-gray-600">Cargando productos...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">📦 Gestión de Stock</h1>
        <span className="text-sm text-gray-500 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
          {total} productos totales
        </span>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <p className="text-blue-800 text-sm">
          ℹ️ Solo puedes ver y actualizar el stock y disponibilidad de productos.
        </p>
      </div>

      {productos.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">📦</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">No hay productos</h2>
          <p className="text-gray-400">No hay productos para gestionar el stock.</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Producto</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Disponible</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {productos.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4 text-sm text-gray-600">{p.id}</td>
                      <td className="px-4 py-4 text-sm font-medium text-gray-900">{p.nombre}</td>
                      <td className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <input
                            type="number"
                            value={p.stock_cantidad}
                            onChange={(e) => {
                              const newStock = parseInt(e.target.value);
                              if (!isNaN(newStock)) {
                                const diff = newStock - p.stock_cantidad;
                                actualizarStock(p.id, diff);
                              }
                            }}
                            disabled={actualizando === p.id}
                            className="w-20 px-3 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-center disabled:bg-gray-100"
                          />
                          {actualizando === p.id && (
                            <span className="text-xs text-gray-400 animate-pulse">⏳</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                          p.disponible 
                            ? "bg-green-100 text-green-800" 
                            : "bg-red-100 text-red-800"
                        }`}>
                          {p.disponible ? "✅ Disponible" : "❌ No disponible"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => toggleDisponibilidad(p.id, p.disponible)}
                          disabled={actualizando === p.id}
                          className={`px-4 py-2 text-white text-sm rounded-lg transition-all shadow-sm hover:shadow-md ${
                            p.disponible 
                              ? "bg-red-600 hover:bg-red-700" 
                              : "bg-green-600 hover:bg-green-700"
                          } ${actualizando === p.id ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                          {actualizando === p.id ? "⏳" : p.disponible ? "🚫 Desactivar" : "✅ Activar"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ✅ PAGINACIÓN */}
          <div className="flex justify-between items-center mt-4">
            <span className="text-sm text-gray-500">
              Mostrando {productos.length} de {total} productos
            </span>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                Página {paginaActual} de {pages || 1}
              </span>
              <button
                onClick={paginaAnterior}
                disabled={offset === 0}
                className={`px-4 py-2 rounded-lg text-sm transition-all ${
                  offset === 0
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg"
                }`}
              >
                ⬅ Anterior
              </button>
              <button
                onClick={paginaSiguiente}
                disabled={offset + limit >= total}
                className={`px-4 py-2 rounded-lg text-sm transition-all ${
                  offset + limit >= total
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg"
                }`}
              >
                Siguiente ➡
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}