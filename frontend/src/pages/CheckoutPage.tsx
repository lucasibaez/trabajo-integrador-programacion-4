import { useEffect, useState } from "react";
import { useCartStore } from "../stores/cartStore";
import type { CartItem } from "../stores/cartStore";
import { api } from "../api/Axios";
import { Link } from "react-router-dom";

type Direccion = {
  id: number;
  alias: string;
  linea1: string;
  linea2?: string;
  ciudad: string;
  provincia: string;
  codigo_postal?: string;
  es_principal: boolean;
};

type FormaPago = {
  codigo: string;
  nombre: string;
};

type Ingrediente = {
  id: number;
  nombre: string;
  es_alergeno: boolean;
};

export default function CheckoutPage() {
  const { items: cart, clearCart, removeItem, addItem, subtotal } = useCartStore();

  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [formasPago, setFormasPago] = useState<FormaPago[]>([]);
  const [ingredientesDisponibles, setIngredientesDisponibles] = useState<Ingrediente[]>([]);

  const [direccionId, setDireccionId] = useState<number | null>(null);
  const [formaPago, setFormaPago] = useState<string>("MERCADOPAGO");
  const [notas, setNotas] = useState("");

  const [loading, setLoading] = useState(false);
  const [mostrarExito, setMostrarExito] = useState(false);
  const [mensajeExito, setMensajeExito] = useState("");
  const [ultimoPedidoId, setUltimoPedidoId] = useState<number | null>(null);
  const [esperandoPago, setEsperandoPago] = useState(false);

  const [productoSeleccionado, setProductoSeleccionado] = useState<any | null>(null);
  const [ingredientesProducto, setIngredientesProducto] = useState<any[]>([]);
  const [cargandoIngredientes, setCargandoIngredientes] = useState(false);

  // ✅ Modal de dirección (CREAR o EDITAR)
  const [mostrarModalDireccion, setMostrarModalDireccion] = useState(false);
  const [direccionEditando, setDireccionEditando] = useState<Direccion | null>(null);
  const [nuevaDireccion, setNuevaDireccion] = useState({
    alias: "",
    linea1: "",
    linea2: "",
    ciudad: "",
    provincia: "",
    codigo_postal: "",
    es_principal: true,
  });
  const [creandoDireccion, setCreandoDireccion] = useState(false);

  const subtotalTotal = subtotal();
  const costoEnvio = 50;
  const total = subtotalTotal + costoEnvio;

  const cargarIngredientesProducto = async (productoId: number) => {
    setCargandoIngredientes(true);
    try {
      const res = await api.get(`/productos/${productoId}`);
      const producto = res.data;
      setProductoSeleccionado(producto);
      setIngredientesProducto(producto.ingredientes || []);
    } catch (error) {
      console.error("Error cargando ingredientes del producto:", error);
      setIngredientesProducto([]);
    } finally {
      setCargandoIngredientes(false);
    }
  };

  const cargarIngredientes = async () => {
    try {
      const res = await api.get("/ingredientes?limit=100");
      setIngredientesDisponibles(res.data || []);
    } catch (error) {
      console.error("Error cargando ingredientes:", error);
    }
  };

  useEffect(() => {
    cargarIngredientes();
  }, []);

  const toggleIngrediente = (productoId: number, ingredienteId: number) => {
    const item = cart.find((p: CartItem) => p.producto_id === productoId);
    if (!item) return;

    const tieneIngrediente = item.ingredientes.includes(ingredienteId);
    let nuevosIngredientes: number[];

    if (tieneIngrediente) {
      nuevosIngredientes = item.ingredientes.filter((id: number) => id !== ingredienteId);
    } else {
      nuevosIngredientes = [...item.ingredientes, ingredienteId];
    }

    removeItem(productoId);
    addItem({
      ...item,
      ingredientes: nuevosIngredientes,
    });
  };

  const cambiarCantidad = (productoId: number, nuevaCantidad: number) => {
    if (nuevaCantidad < 1) return;
    
    const item = cart.find((p: CartItem) => p.producto_id === productoId);
    if (!item) return;

    removeItem(productoId);
    addItem({
      ...item,
      cantidad: nuevaCantidad,
    });
  };

  const eliminarProducto = (productoId: number) => {
    if (confirm("¿Eliminar este producto del carrito?")) {
      removeItem(productoId);
    }
  };

  const verificarEstadoPedido = async (pedidoId: number) => {
    try {
      const res = await api.get(`/pedidos/${pedidoId}`);
      if (res.status === 200) {
        const pedido = res.data;
        if (pedido.estado_codigo === "CONFIRMADO") {
          setMostrarExito(true);
          setMensajeExito("✅ ¡Pago exitoso! Tu pedido ha sido confirmado.");
          clearCart();
          setEsperandoPago(false);
          setTimeout(() => setMostrarExito(false), 5000);
        } else {
          setTimeout(() => {
            if (esperandoPago && ultimoPedidoId === pedidoId) {
              verificarEstadoPedido(pedidoId);
            }
          }, 3000);
        }
      }
    } catch (error) {
      console.error("Error verificando pedido:", error);
    }
  };

  useEffect(() => {
    const handleFocus = () => {
      if (esperandoPago && ultimoPedidoId) {
        verificarEstadoPedido(ultimoPedidoId);
      }
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [esperandoPago, ultimoPedidoId]);

  const cargarDirecciones = async () => {
    try {
      const res = await api.get("/direcciones");
      setDirecciones(res.data || []);
    } catch (error) {
      console.error("Error cargando direcciones:", error);
    }
  };

  const cargarFormasPago = async () => {
    try {
      const res = await api.get("/formas-pago/habilitadas");
      console.log("📦 Formas de pago del backend:", res.data);
      
      const formas = res.data.map((f: any) => ({
        codigo: f.codigo,
        nombre: f.descripcion || f.nombre || f.codigo
      }));
      setFormasPago(formas);
      console.log("✅ Formas de pago procesadas:", formas);
      
      if (formas.length > 0) {
        setFormaPago(formas[0].codigo);
      }
    } catch (error) {
      console.error("Error cargando formas de pago:", error);
      const fallback = [
        { codigo: "EFECTIVO", nombre: "Efectivo" },
        { codigo: "MERCADOPAGO", nombre: "Mercado Pago" },
        { codigo: "TRANSFERENCIA", nombre: "Transferencia" },
      ];
      setFormasPago(fallback);
      setFormaPago("EFECTIVO");
    }
  };

  useEffect(() => {
    cargarDirecciones();
    cargarFormasPago();
  }, []);

  // ✅ Abrir modal para crear dirección
  const abrirModalCrear = () => {
    setDireccionEditando(null);
    setNuevaDireccion({
      alias: "",
      linea1: "",
      linea2: "",
      ciudad: "",
      provincia: "",
      codigo_postal: "",
      es_principal: true,
    });
    setMostrarModalDireccion(true);
  };

  // ✅ Abrir modal para editar dirección
  const abrirModalEditar = (direccion: Direccion) => {
    setDireccionEditando(direccion);
    setNuevaDireccion({
      alias: direccion.alias,
      linea1: direccion.linea1,
      linea2: direccion.linea2 || "",
      ciudad: direccion.ciudad,
      provincia: direccion.provincia,
      codigo_postal: direccion.codigo_postal || "",
      es_principal: direccion.es_principal,
    });
    setMostrarModalDireccion(true);
  };

  // ✅ Crear dirección
  const crearDireccion = async () => {
    if (!nuevaDireccion.alias.trim()) {
      alert("El alias es obligatorio (ej: Casa, Trabajo)");
      return;
    }
    if (!nuevaDireccion.linea1.trim()) {
      alert("La dirección es obligatoria");
      return;
    }
    if (!nuevaDireccion.ciudad.trim()) {
      alert("La ciudad es obligatoria");
      return;
    }
    if (!nuevaDireccion.provincia.trim()) {
      alert("La provincia es obligatoria");
      return;
    }

    setCreandoDireccion(true);
    try {
      const res = await api.post("/direcciones", nuevaDireccion);
      if (res.status === 200 || res.status === 201) {
        alert("✅ Dirección creada correctamente");
        setMostrarModalDireccion(false);
        setDireccionEditando(null);
        setNuevaDireccion({
          alias: "",
          linea1: "",
          linea2: "",
          ciudad: "",
          provincia: "",
          codigo_postal: "",
          es_principal: true,
        });
        await cargarDirecciones();
        if (res.data && res.data.id) {
          setDireccionId(res.data.id);
        }
      }
    } catch (error: any) {
      console.error("Error creando dirección:", error);
      alert(error.response?.data?.detail || "Error al crear la dirección");
    } finally {
      setCreandoDireccion(false);
    }
  };

  // ✅ Actualizar dirección (EDITAR)
  const actualizarDireccion = async () => {
    if (!direccionEditando) return;
    
    if (!nuevaDireccion.alias.trim()) {
      alert("El alias es obligatorio (ej: Casa, Trabajo)");
      return;
    }
    if (!nuevaDireccion.linea1.trim()) {
      alert("La dirección es obligatoria");
      return;
    }
    if (!nuevaDireccion.ciudad.trim()) {
      alert("La ciudad es obligatoria");
      return;
    }
    if (!nuevaDireccion.provincia.trim()) {
      alert("La provincia es obligatoria");
      return;
    }

    setCreandoDireccion(true);
    try {
      const res = await api.put(`/direcciones/${direccionEditando.id}`, nuevaDireccion);
      if (res.status === 200) {
        alert("✅ Dirección actualizada correctamente");
        setMostrarModalDireccion(false);
        setDireccionEditando(null);
        setNuevaDireccion({
          alias: "",
          linea1: "",
          linea2: "",
          ciudad: "",
          provincia: "",
          codigo_postal: "",
          es_principal: true,
        });
        await cargarDirecciones();
      }
    } catch (error: any) {
      console.error("Error actualizando dirección:", error);
      alert(error.response?.data?.detail || "Error al actualizar la dirección");
    } finally {
      setCreandoDireccion(false);
    }
  };

  const crearPedido = async () => {
    if (!direccionId) {
      alert("Seleccioná una dirección");
      return;
    }

    if (cart.length === 0) {
      alert("Carrito vacío");
      return;
    }

    setLoading(true);

    try {
      const resPedido = await api.post("/pedidos", {
        direccion_id: direccionId,
        forma_pago_codigo: formaPago,
        notas,
        detalles: cart.map((item: CartItem) => ({
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          personalizacion: item.ingredientes,
        })),
      });

      const pedidoId = resPedido.data.id;
      setUltimoPedidoId(pedidoId);

      if (formaPago === "EFECTIVO" || formaPago === "TRANSFERENCIA") {
        setMostrarExito(true);
        setMensajeExito(`✅ Pedido creado correctamente. Forma de pago: ${formaPago}`);
        clearCart();
        setLoading(false);
        return;
      }

      const resPago = await api.post(`/pagos/?pedido_id=${pedidoId}`);
      const dataPago = resPago.data;

      clearCart();

      if (dataPago.init_point) {
        setEsperandoPago(true);
        window.open(dataPago.init_point, "_blank");
      } else {
        alert("Pago creado pero no se pudo redirigir a Mercado Pago");
      }
    } catch (error: any) {
      console.error("Error detallado:", error);
      alert("Error en checkout: " + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0 && !esperandoPago && !mostrarExito) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-12 text-center">
          <p className="text-6xl mb-4">🛒</p>
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">Carrito vacío</h2>
          <p className="text-gray-400 mb-6">Agregá productos antes de hacer el checkout.</p>
          <Link 
            to="/productos" 
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md hover:shadow-lg font-medium"
          >
            Ver productos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">💳 Checkout</h1>
        <Link 
          to="/cart" 
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium bg-indigo-50 px-4 py-2 rounded-lg transition-colors"
        >
          ← Volver al carrito
        </Link>
      </div>

      {esperandoPago && !mostrarExito && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-center">
          <p className="text-yellow-800">
            ⏳ Pago en curso. Se abrió una ventana de Mercado Pago. 
            Finaliza el pago y vuelve aquí.
          </p>
        </div>
      )}

      {mostrarExito && (
        <div className={`rounded-xl p-4 mb-6 text-center ${
          mensajeExito.includes("✅") 
            ? "bg-green-50 border border-green-200 text-green-800" 
            : "bg-red-50 border border-red-200 text-red-800"
        }`}>
          {mensajeExito}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">📦 Resumen del carrito</h2>
            {cart.map((item: CartItem) => (
              <div key={item.producto_id} className="border-b border-gray-100 pb-3 mb-3 last:border-0">
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800">{item.nombre}</span>
                      <span className="text-sm text-gray-400">x{item.cantidad}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <button
                        onClick={() => cambiarCantidad(item.producto_id, item.cantidad - 1)}
                        className="w-6 h-6 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded"
                      >
                        -
                      </button>
                      <span className="text-sm">{item.cantidad}</span>
                      <button
                        onClick={() => cambiarCantidad(item.producto_id, item.cantidad + 1)}
                        className="w-6 h-6 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded"
                      >
                        +
                      </button>
                    </div>
                    {item.ingredientes && item.ingredientes.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.ingredientes.map((id: number) => {
                          const ing = ingredientesDisponibles.find((i: Ingrediente) => i.id === id);
                          return ing ? (
                            <span key={id} className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">
                              ❌ {ing.nombre}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                    <button
                      onClick={() => {
                        if (productoSeleccionado?.id === item.producto_id) {
                          setProductoSeleccionado(null);
                          setIngredientesProducto([]);
                        } else {
                          cargarIngredientesProducto(item.producto_id);
                        }
                      }}
                      className="text-xs text-indigo-600 hover:text-indigo-800 mt-1"
                    >
                      {productoSeleccionado?.id === item.producto_id ? "Ocultar" : "Personalizar"} ingredientes
                    </button>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-gray-800">
                      ${item.precio * item.cantidad}
                    </span>
                    <button
                      onClick={() => eliminarProducto(item.producto_id)}
                      className="ml-2 text-red-500 hover:text-red-700"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                {productoSeleccionado?.id === item.producto_id && (
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-2">
                      {cargandoIngredientes ? "Cargando..." : "Seleccioná los ingredientes a eliminar:"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ingredientesProducto.map((ing: any) => {
                        const isSelected = item.ingredientes.includes(ing.id);
                        return (
                          <button
                            key={ing.id}
                            onClick={() => toggleIngrediente(item.producto_id, ing.id)}
                            className={`px-3 py-1 text-xs rounded-full transition-colors ${
                              isSelected
                                ? "bg-red-600 text-white"
                                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                            }`}
                          >
                            {ing.nombre} {isSelected ? "❌" : ""}
                          </button>
                        );
                      })}
                    </div>
                    {ingredientesProducto.length === 0 && !cargandoIngredientes && (
                      <p className="text-xs text-gray-400">Este producto no tiene ingredientes para personalizar</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 📍 DIRECCIÓN CON BOTONES CREAR Y EDITAR */}
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800">📍 Dirección</h2>
              <button
                onClick={abrirModalCrear}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors"
              >
                ➕ Agregar dirección
              </button>
            </div>

            {direcciones.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">
                No tenés direcciones guardadas. Agregá una haciendo clic en el botón.
              </p>
            ) : (
              <div className="space-y-2">
                {direcciones.map((d: Direccion) => (
                  <div key={d.id} className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors">
                    <input
                      type="radio"
                      name="direccion"
                      value={d.id}
                      checked={direccionId === d.id}
                      onChange={() => setDireccionId(d.id)}
                      className="mt-1 w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="flex-1">
                      <span className="font-medium text-gray-800">{d.alias}</span>
                      <span className="text-sm text-gray-500 block">
                        {d.linea1}, {d.ciudad}, {d.provincia}
                      </span>
                      {d.es_principal && (
                        <span className="text-xs text-green-600 font-medium">⭐ Principal</span>
                      )}
                    </div>
                    <button
                      onClick={() => abrirModalEditar(d)}
                      className="text-blue-600 hover:text-blue-800 text-sm px-2 py-1 hover:bg-blue-50 rounded transition-colors"
                    >
                      ✏️ Editar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 💳 FORMA DE PAGO */}
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">💳 Forma de pago</h2>
            {formasPago.length === 0 ? (
              <p className="text-gray-400 text-sm">Cargando formas de pago...</p>
            ) : (
              <div className="space-y-2">
                {formasPago.map((f: FormaPago) => (
                  <label key={f.codigo} className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors cursor-pointer">
                    <input
                      type="radio"
                      name="pago"
                      value={f.codigo}
                      checked={formaPago === f.codigo}
                      onChange={() => setFormaPago(f.codigo)}
                      className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-medium text-gray-800">{f.nombre}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">📝 Notas</h2>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej: sin cebolla, llamar antes de entregar..."
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors resize-none"
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 sticky top-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">📋 Resumen</h2>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">${subtotalTotal}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Envío</span>
                <span className="font-medium">${costoEnvio}</span>
              </div>
              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between text-lg font-bold">
                  <span className="text-gray-800">Total</span>
                  <span className="text-indigo-700">${total}</span>
                </div>
              </div>
            </div>

            <button
              disabled={loading || esperandoPago || !direccionId}
              onClick={crearPedido}
              className={`w-full mt-6 px-6 py-3 text-white rounded-xl transition-all font-bold text-lg shadow-md hover:shadow-lg ${
                loading || esperandoPago || !direccionId
                  ? "bg-gray-400 cursor-not-allowed"
                  : formaPago === "EFECTIVO" || formaPago === "TRANSFERENCIA"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {loading ? "Procesando..." : esperandoPago ? "Esperando pago..." : "✅ Confirmar pedido"}
            </button>

            {!direccionId && (
              <p className="text-xs text-red-500 text-center mt-2">Seleccioná una dirección para continuar</p>
            )}
          </div>
        </div>
      </div>

      {/* ✅ MODAL PARA CREAR/EDITAR DIRECCIÓN */}
      {mostrarModalDireccion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">
                {direccionEditando ? '✏️ Editar dirección' : '📍 Nueva dirección'}
              </h2>
              <button
                onClick={() => {
                  setMostrarModalDireccion(false);
                  setDireccionEditando(null);
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alias *</label>
                <input
                  type="text"
                  placeholder="Ej: Casa, Trabajo"
                  value={nuevaDireccion.alias}
                  onChange={(e) => setNuevaDireccion({ ...nuevaDireccion, alias: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dirección *</label>
                <input
                  type="text"
                  placeholder="Ej: Av. Siempreviva 123"
                  value={nuevaDireccion.linea1}
                  onChange={(e) => setNuevaDireccion({ ...nuevaDireccion, linea1: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ciudad *</label>
                <input
                  type="text"
                  placeholder="Ej: Buenos Aires"
                  value={nuevaDireccion.ciudad}
                  onChange={(e) => setNuevaDireccion({ ...nuevaDireccion, ciudad: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Provincia *</label>
                <input
                  type="text"
                  placeholder="Ej: CABA"
                  value={nuevaDireccion.provincia}
                  onChange={(e) => setNuevaDireccion({ ...nuevaDireccion, provincia: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código Postal</label>
                <input
                  type="text"
                  placeholder="Ej: 1000"
                  value={nuevaDireccion.codigo_postal}
                  onChange={(e) => setNuevaDireccion({ ...nuevaDireccion, codigo_postal: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="es_principal"
                  checked={nuevaDireccion.es_principal}
                  onChange={(e) => setNuevaDireccion({ ...nuevaDireccion, es_principal: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <label htmlFor="es_principal" className="text-sm text-gray-700">
                  Marcar como dirección principal
                </label>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setMostrarModalDireccion(false);
                  setDireccionEditando(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={direccionEditando ? actualizarDireccion : crearDireccion}
                disabled={creandoDireccion}
                className={`flex-1 px-4 py-2 text-white rounded-xl transition-colors font-semibold ${
                  creandoDireccion
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {creandoDireccion ? "Guardando..." : direccionEditando ? "✅ Actualizar" : "✅ Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}