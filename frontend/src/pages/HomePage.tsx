import { useEffect, useState } from "react";
import { useAuthStore } from "../stores/authStore";
import { useOrderStatusWS } from "../hooks/useOrderStatusWS";

// =========================
// TIPOS
// =========================
type CategoriaSeleccionada = {
  id: number;
  es_principal: boolean;
};

type IngredienteSeleccionado = {
  id: number;
  cantidad: number;
  unidad_medida_id: number | null;
  es_removible: boolean;
};

type Categoria = {
  id: number;
  nombre: string;
  subcategorias?: Categoria[];
};

type UnidadMedida = {
  id: number;
  nombre: string;
  simbolo: string;
  tipo: string;
};

export default function HomePage() {
  const { user, logout } = useAuthStore();
  const { pedidos } = useOrderStatusWS();

  const [file, setFile] = useState<File | null>(null);
  const [productos, setProductos] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [ingredientes, setIngredientes] = useState<any[]>([]);
  const [unidadesMedida, setUnidadesMedida] = useState<UnidadMedida[]>([]);
  const [loading, setLoading] = useState(false);

  const [editandoId, setEditandoId] = useState<number | null>(null);

  useEffect(() => {
    console.log("MONTA HOMEPAGE");

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/pedidos`;
    
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
        console.log("WS CONECTADO");
    };

    ws.onmessage = (event) => {
        console.log("WS MENSAJE:", event.data);
    };

    ws.onclose = (event) => {
        console.log("WS CERRADO:", event.code);
    };

    ws.onerror = (error) => {
        console.log("WS ERROR:", error);
    };

    return () => {
        console.log("DESMONTA HOMEPAGE");
        ws.close();
    };
  }, []);

  const [offset, setOffset] = useState(0);
  const limit = 10;
  const [total, setTotal] = useState(0);

  const [form, setForm] = useState<{
    nombre: string;
    descripcion: string;
    precio_base: number;
    stock_cantidad: number;
    imagenes_url: string[];
    disponible: boolean;
    categorias: CategoriaSeleccionada[];
    ingredientes: IngredienteSeleccionado[];
  }>({
    nombre: "",
    descripcion: "",
    precio_base: 0,
    stock_cantidad: 0,
    imagenes_url: [],
    disponible: true,
    categorias: [],
    ingredientes: [],
  });

  const subirImagen = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/v1/uploads/imagen", {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    const data = await res.json();

    console.log("UPLOAD:", data);

    if (Array.isArray(data) && data.length > 0) {
      setForm((prev) => ({
        ...prev,
        imagenes_url: [...prev.imagenes_url, data[0].url],
      }));
    }
  };

  const cargarProductos = async () => {
    try {
      const res = await fetch(
        `/productos?limit=${limit}&offset=${offset}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      const data = await res.json();

      setProductos(Array.isArray(data.items) ? data.items : []);
      setTotal(data.total || 0);
    } catch (error) {
      console.log("Error cargando productos:", error);
    }
  };

  const cargarCategorias = async () => {
    const res = await fetch("/categorias/todas", {
      credentials: "include",
    });

    const data = await res.json();
    setCategorias(data);
  };

  const cargarIngredientes = async () => {
    const res = await fetch("/ingredientes?limit=100", {
      credentials: "include",
    });

    const data = await res.json();
    setIngredientes(Array.isArray(data) ? data : []);
  };

  const cargarUnidadesMedida = async () => {
    try {
      const res = await fetch("http://localhost:8000/unidades-medida", {
        credentials: "include",
      });
      const data = await res.json();
      setUnidadesMedida(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("Error cargando unidades de medida:", err);
    }
  };

  useEffect(() => {
    if (pedidos && pedidos.length > 0) {
      console.log('🔄 Recargando productos por cambio en pedidos');
      cargarProductos();
    }
  }, [pedidos]);

  useEffect(() => {
    cargarProductos();
  }, [offset]);

  useEffect(() => {
    cargarCategorias();
    cargarIngredientes();
    cargarUnidadesMedida();
  }, []);

  const cargarEnFormulario = (producto: any) => {
    setForm({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio_base: producto.precio_base,
      stock_cantidad: producto.stock_cantidad,
      imagenes_url: producto.imagenes_url || [],
      disponible: producto.disponible,

      categorias: (producto.categorias || []).map((c: any) => ({
        id: c.id,
        es_principal: false,
      })),

      ingredientes: (producto.ingredientes || []).map((i: any) => ({
        id: i.id,
        cantidad: i.cantidad || 0,
        unidad_medida_id: i.unidad_medida_id || null,
        es_removible: i.es_removible !== undefined ? i.es_removible : true,
      })),
    });

    setEditandoId(producto.id);
  };

  const eliminarProducto = async (id: number) => {
    const confirmacion = confirm("¿Seguro que querés eliminar este producto?");
    if (!confirmacion) return;

    await fetch(`/productos/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    await cargarProductos();
  };

  const handleSubmit = async () => {
    if (!form.nombre.trim()) {
      alert("El nombre es obligatorio");
      return;
    }

    setLoading(true);
    try {
      const url = editandoId ? `/productos/${editandoId}` : "/productos";
      const method = editandoId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.detail || "Error al guardar ❌");
        return;
      }

      alert(editandoId ? "Producto actualizado ✔" : "Producto creado ✔");

      setForm({
        nombre: "",
        descripcion: "",
        precio_base: 0,
        stock_cantidad: 0,
        imagenes_url: [],
        disponible: true,
        categorias: [],
        ingredientes: [],
      });

      setFile(null);
      setEditandoId(null);

      await cargarProductos();
    } catch (error) {
      console.log("Error:", error);
      alert("Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">📦 Productos</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
            👤 {user?.email}
          </span>
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm transition-all shadow-md hover:shadow-lg"
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Total productos */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-4 mb-6 flex justify-between items-center">
        <span className="text-sm text-gray-600">
          Total productos: <strong className="text-indigo-700">{total}</strong>
        </span>
        <span className="text-xs text-gray-400">
          Mostrando {productos.length} de {total}
        </span>
      </div>

      {/* FORMULARIO */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          {editandoId ? "✏️ Editar producto" : "➕ Crear nuevo producto"}
        </h2>

        {editandoId !== null && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex justify-between items-center">
            <span className="text-sm text-amber-800">
              ⚠️ Modo edición activo (ID: {editandoId})
            </span>
            <button
              onClick={() => {
                setEditandoId(null);
                setForm({
                  nombre: "",
                  descripcion: "",
                  precio_base: 0,
                  stock_cantidad: 0,
                  imagenes_url: [],
                  disponible: true,
                  categorias: [],
                  ingredientes: [],
                });
                setFile(null);
              }}
              className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
              Cancelar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* NOMBRE */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input
              placeholder="Ej: Pizza Margarita"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
            />
          </div>

          {/* DESCRIPCIÓN */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <input
              placeholder="Ej: Pizza con tomate y queso"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
            />
          </div>

          {/* PRECIO */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Precio ($) *</label>
            <input
              type="number"
              placeholder="Ej: 1500"
              value={form.precio_base}
              onChange={(e) =>
                setForm({
                  ...form,
                  precio_base: Number(e.target.value),
                })
              }
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
            />
          </div>

          {/* STOCK */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stock disponible</label>
            <input
              type="number"
              placeholder="Ej: 10"
              value={form.stock_cantidad}
              onChange={(e) =>
                setForm({
                  ...form,
                  stock_cantidad: Number(e.target.value),
                })
              }
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Subida de imagen */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Imágenes del producto</label>
          <div className="flex items-center gap-4 flex-wrap">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setFile(e.target.files[0]);
                }
              }}
              className="text-sm bg-gray-50 px-3 py-2 rounded-lg border-2 border-gray-300"
            />
            <button
              onClick={subirImagen}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm transition-all shadow-md hover:shadow-lg"
            >
              📤 Subir imagen
            </button>
            
            {/* Campo para pegar URL de Cloudinary */}
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <input
                type="text"
                id="cloudinaryUrlInput"
                placeholder="O pegá la URL de Cloudinary..."
                className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors text-sm"
              />
              <button
                onClick={() => {
                  const input = document.getElementById('cloudinaryUrlInput') as HTMLInputElement;
                  if (input?.value) {
                    setForm({
                      ...form,
                      imagenes_url: [...form.imagenes_url, input.value]
                    });
                    input.value = "";
                  }
                }}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm transition-all whitespace-nowrap"
              >
                ➕ Agregar URL
              </button>
            </div>

            {form.imagenes_url.length > 0 && (
              <div className="flex gap-2 flex-wrap w-full mt-2">
                {form.imagenes_url.map((url, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={url}
                      alt={`Producto ${idx + 1}`}
                      className="w-14 h-14 object-cover rounded-xl border-2 border-indigo-300 shadow-md"
                    />
                    <button
                      onClick={() => {
                        setForm({
                          ...form,
                          imagenes_url: form.imagenes_url.filter((_, i) => i !== idx)
                        });
                      }}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Categorías */}
        <div className="mt-4">
          <h3 className="font-semibold text-gray-700 mb-2">📂 Categorías</h3>
          <div className="flex flex-wrap gap-3">
            {categorias.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors">
                <input
                  type="checkbox"
                  checked={form.categorias.some((cat) => cat.id === c.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setForm({
                        ...form,
                        categorias: [...form.categorias, { id: c.id, es_principal: false }],
                      });
                    } else {
                      setForm({
                        ...form,
                        categorias: form.categorias.filter((cat) => cat.id !== c.id),
                      });
                    }
                  }}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                {c.nombre}
              </label>
            ))}
          </div>
        </div>

        {/* Ingredientes con stock y unidad - VISUAL MEJORADA */}
        <div className="mt-4">
          <h3 className="font-semibold text-gray-700 mb-3">🧂 Ingredientes</h3>
          <div className="space-y-3">
            {ingredientes.map((i) => {
              const ingredienteEnForm = form.ingredientes.find((ing) => ing.id === i.id);
              const estaSeleccionado = !!ingredienteEnForm;
              const cantidadUsar = ingredienteEnForm?.cantidad || 0;
              const stockDisponible = i.stock_cantidad || 0;
              const stockRestante = stockDisponible - cantidadUsar;
              const unidadSimbolo = unidadesMedida.find(u => u.id === ingredienteEnForm?.unidad_medida_id)?.simbolo || '';
              
              return (
                <div 
                  key={i.id} 
                  className={`flex flex-wrap items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                    estaSeleccionado 
                      ? 'border-indigo-400 bg-indigo-50/50 shadow-md' 
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  {/* Checkbox */}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={estaSeleccionado}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setForm({
                            ...form,
                            ingredientes: [
                              ...form.ingredientes,
                              {
                                id: i.id,
                                cantidad: 0,
                                unidad_medida_id: null,
                                es_removible: true,
                              }
                            ],
                          });
                        } else {
                          setForm({
                            ...form,
                            ingredientes: form.ingredientes.filter((ing) => ing.id !== i.id),
                          });
                        }
                      }}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="font-medium text-gray-800">
                      {i.nombre} {i.es_alergeno && <span className="text-red-500 text-sm">⚠️</span>}
                    </span>
                  </label>

                  {/* Campos solo si está seleccionado */}
                  {estaSeleccionado && (
                    <div className="flex flex-wrap items-center gap-2 ml-2">
                      {/* Cantidad a usar */}
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-gray-500">Usar:</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={cantidadUsar}
                          onChange={(e) => {
                            const nuevaCantidad = Number(e.target.value);
                            setForm({
                              ...form,
                              ingredientes: form.ingredientes.map((ing) =>
                                ing.id === i.id
                                  ? { ...ing, cantidad: nuevaCantidad }
                                  : ing
                              ),
                            });
                          }}
                          className="w-20 px-2 py-1.5 border-2 border-gray-300 rounded-lg text-sm text-center focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-white"
                        />
                      </div>

                      {/* Stock disponible */}
                      <div className="flex items-center gap-1 bg-gray-100 px-3 py-1.5 rounded-lg">
                        <span className="text-xs text-gray-500">de</span>
                        <span className={`font-semibold text-sm ${
                          stockDisponible <= 0 ? 'text-red-500' : 'text-gray-700'
                        }`}>
                          {stockDisponible}
                        </span>
                      </div>

                      {/* Unidad de medida */}
                      <select
                        value={ingredienteEnForm?.unidad_medida_id || ""}
                        onChange={(e) => {
                          const unidadId = e.target.value ? Number(e.target.value) : null;
                          setForm({
                            ...form,
                            ingredientes: form.ingredientes.map((ing) =>
                              ing.id === i.id
                                ? { ...ing, unidad_medida_id: unidadId }
                                : ing
                            ),
                          });
                        }}
                        className="px-2 py-1.5 border-2 border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                      >
                        <option value="">Unidad</option>
                        {unidadesMedida.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.simbolo}
                          </option>
                        ))}
                      </select>

                      {/* Indicador de stock restante */}
                      {unidadSimbolo && cantidadUsar > 0 && (
                        <span className={`text-xs font-medium px-3 py-1.5 rounded-lg ${
                          stockRestante >= 0 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          → Quedarán {Math.max(0, stockRestante)} {unidadSimbolo}
                          {stockRestante < 0 && ' ⚠️ (excede el stock)'}
                        </span>
                      )}

                      {cantidadUsar === 0 && unidadSimbolo && (
                        <span className="text-xs text-gray-400 px-3 py-1.5">
                          → Ingresá una cantidad
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className={`mt-5 px-8 py-3 text-white rounded-xl transition-all font-bold shadow-lg hover:shadow-xl ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {loading ? "Guardando..." : editandoId ? "Actualizar producto" : "Crear producto"}
        </button>
      </div>

      {/* TABLA DE PRODUCTOS */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-semibold text-gray-800">📋 Lista de productos</h2>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              Página {Math.floor(offset / limit) + 1} de {Math.ceil(total / limit) || 1}
            </span>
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
          <div className="text-center py-12 text-gray-400">
            <p className="text-5xl mb-3">📦</p>
            <p className="text-lg font-medium">No hay productos</p>
            <p className="text-sm">Creá el primer producto desde el formulario</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Categorías</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ingredientes</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {productos.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4 text-sm text-gray-600">{p.id}</td>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">{p.nombre}</td>
                    <td className="px-4 py-4 text-sm text-gray-600 text-right">${p.precio_base}</td>
                    <td className="px-4 py-4 text-center">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                        p.stock_cantidad > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                      }`}>
                        {p.stock_cantidad}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {p.categorias && p.categorias.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {p.categorias.map((cat: any) => (
                            <span key={cat.id} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full">
                              {cat.nombre}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">Sin categoría</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {p.ingredientes && p.ingredientes.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {p.ingredientes.map((ing: any) => (
                            <span key={ing.id} className={`px-2 py-0.5 text-xs rounded-full ${
                              ing.es_alergeno ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600"
                            }`}>
                              {ing.nombre} {ing.es_alergeno && "⚠️"}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">Sin ingredientes</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center space-x-2">
                      <button
                        onClick={() => cargarEnFormulario(p)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-md transition-colors"
                      >
                        ✏️ Editar
                      </button>
                      <button
                        onClick={() => eliminarProducto(p.id)}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-md transition-colors"
                      >
                        🗑️ Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}