import { useCartStore } from "../stores/cartStore";
import type { CartItem } from "../stores/cartStore";  
import { Link } from "react-router-dom";

export default function CartPage() {
  const { items: cart, removeItem, updateQuantity, clearCart, subtotal } = useCartStore();

  const changeQty = (id: number, qty: number) => {
    if (qty < 1) return;
    updateQuantity(id, qty);
  };

  const eliminarItem = (id: number) => {
    if (confirm("¿Querés eliminar este producto del carrito?")) {
      removeItem(id);
    }
  };

  const total = subtotal() + 50;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">🛒 Carrito</h1>
        <Link 
          to="/productos" 
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium bg-indigo-50 px-4 py-2 rounded-lg transition-colors"
        >
          ← Seguir comprando
        </Link>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">🛒</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">Carrito vacío</h2>
          <p className="text-gray-400 mb-6">Parece que aún no agregaste productos.</p>
          <Link 
            to="/productos" 
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md hover:shadow-lg font-medium"
          >
            Ver productos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* TABLA DE PRODUCTOS */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Productos ({cart.length})
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Producto</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Cantidad</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Subtotal</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {cart.map((item: CartItem) => (
                    <tr key={item.producto_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4 text-sm font-medium text-gray-900">
                        {item.nombre}
                        {item.ingredientes && item.ingredientes.length > 0 && (
                          <span className="block text-xs text-gray-400">
                            Personalización: {item.ingredientes.length} ingredientes
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 text-right">
                        ${item.precio}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => changeQty(item.producto_id, item.cantidad - 1)}
                            className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors"
                            disabled={item.cantidad <= 1}
                          >
                            −
                          </button>
                          <span className="w-8 text-center font-medium text-gray-800">
                            {item.cantidad}
                          </span>
                          <button
                            onClick={() => changeQty(item.producto_id, item.cantidad + 1)}
                            className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-gray-900 text-right">
                        ${item.precio * item.cantidad}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => eliminarItem(item.producto_id)}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-md transition-colors"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* RESUMEN */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">📋 Resumen</h2>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">${subtotal()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Envío</span>
                  <span className="font-medium">$50</span>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span className="text-gray-800">Total</span>
                    <span className="text-indigo-700">${total}</span>
                  </div>
                </div>
              </div>

              <Link to="/checkout">
                <button
                  className="w-full mt-6 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md hover:shadow-lg font-bold text-lg"
                >
                  🚀 Ir a Checkout
                </button>
              </Link>

              <button
                onClick={() => {
                  if (confirm("¿Querés vaciar el carrito?")) {
                    clearCart();
                  }
                }}
                className="w-full mt-3 px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors text-sm font-medium"
              >
                Vaciar carrito
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}