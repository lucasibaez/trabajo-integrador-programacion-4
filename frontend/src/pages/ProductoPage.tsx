import { useState, useEffect } from "react";
import { useProductos } from "../hooks/useProductos";
import { useCartStore } from "../stores/cartStore";
import type { CartItem } from "../stores/cartStore";
import { Link } from "react-router-dom";
import { useQueryClient } from '@tanstack/react-query';
import { useOrderStatusWS } from '../hooks/useOrderStatusWS';

type Producto = {
  id: number;
  nombre: string;
  descripcion?: string;
  precio_base: number;
  stock_cantidad: number;
  disponible: boolean;
  imagenes_url?: string[];
  ingredientes?: {
    id: number;
    nombre: string;
    es_alergeno: boolean;
  }[];
};

export default function ProductsPage() {
  const [offset, setOffset] = useState(0);
  const limit = 10;

  const { data, isLoading, isError, error, refetch } = useProductos(offset, limit);
  const { addItem } = useCartStore();
  const [mensajeAgregado, setMensajeAgregado] = useState<number | null>(null);
  
  const queryClient = useQueryClient();
  const { pedidos } = useOrderStatusWS();

  // ✅ Refrescar productos cuando se confirma un pedido (el stock cambia)
   // ✅ Refrescar productos cuando cambia el estado de un pedido
  useEffect(() => {
    if (pedidos && pedidos.length > 0) {
      console.log('🔄 Refrescando productos por cambio en pedidos');
      queryClient.invalidateQueries({ queryKey: ['productos'] });
    }
  }, [pedidos, queryClient]);

  const productos = data?.items || [];
  const total = data?.total || 0;

  const handleAddToCart = (producto: Producto) => {
    if (producto.stock_cantidad <= 0 || !producto.disponible) {
      alert("Este producto no está disponible");
      return;
    }

    const newItem: CartItem = {
      producto_id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio_base,
      cantidad: 1,
      ingredientes: [],
    };

    addItem(newItem);
    setMensajeAgregado(producto.id);
    setTimeout(() => setMensajeAgregado(null), 2000);
  };

  if (isLoading) {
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

  if (isError) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-600">❌ {error?.message || "Error al cargar productos"}</p>
          <button 
            onClick={() => refetch()}
            className="mt-3 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">🛍️ Productos</h1>
        <Link 
          to="/cart" 
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium bg-indigo-50 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
        >
          🛒 Ver carrito
        </Link>
      </div>

      {/* Total y paginación */}
      <div className="flex justify-between items-center mb-4">
        <span className="text-sm text-gray-600">
          Total productos: <strong className="text-indigo-700">{total}</strong>
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setOffset(Math.max(0, offset - limit))}
            disabled={offset === 0}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              offset === 0
                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg"
            }`}
          >
            ⬅ Anterior
          </button>
          <span className="px-4 py-2 text-sm text-gray-600">
            Página {Math.floor(offset / limit) + 1} / {Math.ceil(total / limit)}
          </span>
          <button
            onClick={() => setOffset(offset + limit)}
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

      {productos.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">📦</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">No hay productos</h2>
          <p className="text-gray-400">Volvé más tarde, estamos actualizando el catálogo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {productos.map((p: Producto) => {
            const estaDisponible = p.disponible && p.stock_cantidad > 0;
            const fueAgregado = mensajeAgregado === p.id;

            return (
              <div 
                key={p.id} 
                className={`bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 ${
                  !estaDisponible ? "opacity-60" : ""
                }`}
              >
                {/* Imagen */}
                <div className="h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                  {p.imagenes_url && p.imagenes_url.length > 0 ? (
                    <img 
                      src={p.imagenes_url[0]} 
                      alt={p.nombre}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-6xl">🍕</span>
                  )}
                </div>

                {/* Contenido */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-800 text-lg truncate">
                    {p.nombre}
                  </h3>
                  {p.descripcion && (
                    <p className="text-sm text-gray-500 truncate mt-1">
                      {p.descripcion}
                    </p>
                  )}

                  {/* INGREDIENTES */}
                  {p.ingredientes && p.ingredientes.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.ingredientes.map((ing: { id: number; nombre: string; es_alergeno: boolean }) => (
                        <span 
                          key={ing.id} 
                          className={`px-2 py-0.5 text-xs rounded-full ${
                            ing.es_alergeno 
                              ? "bg-red-100 text-red-700" 
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {ing.nombre} {ing.es_alergeno && "⚠️"}
                        </span>
                      ))}
                    </div>
                  )}
                  {(!p.ingredientes || p.ingredientes.length === 0) && (
                    <p className="text-xs text-gray-400 mt-2">Sin ingredientes</p>
                  )}

                  <div className="flex items-center justify-between mt-3">
                    <span className="text-xl font-bold text-indigo-700">
                      ${p.precio_base}
                    </span>
                    <span className="text-xs text-gray-400">
                      Stock: {p.stock_cantidad}
                    </span>
                  </div>

                  <button
                    onClick={() => handleAddToCart(p)}
                    disabled={!estaDisponible}
                    className={`w-full mt-4 py-2.5 rounded-xl transition-all font-medium text-sm ${
                      estaDisponible 
                        ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg" 
                        : "bg-gray-300 text-gray-500 cursor-not-allowed"
                    }`}
                  >
                    {!p.disponible ? "🚫 No disponible" :
                     p.stock_cantidad <= 0 ? "📦 Sin stock" :
                     fueAgregado ? "✅ Agregado" : 
                     "🛒 Agregar al carrito"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}