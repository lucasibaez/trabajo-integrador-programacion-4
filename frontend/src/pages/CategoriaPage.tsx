import { useEffect, useState } from "react";

type Categoria = {
  id: number;
  nombre: string;
  descripcion?: string;
  imagen_url?: string;
  parent_id?: number | null;
  subcategorias?: Categoria[];
};

export default function CategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandidos, setExpandidos] = useState<Set<number>>(new Set());

  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    imagen_url: "",
    parent_id: null as number | null,
  });

  const cargarCategorias = async () => {
    try {
      const res = await fetch("/categorias/todas", {
        credentials: "include",
      });
      const data = await res.json();
      setCategorias(data);
    } catch (error) {
      console.log("Error cargando categorías:", error);
    }
  };

  useEffect(() => {
    cargarCategorias();
  }, []);

  const subirImagen = async () => {
    if (!file) {
      alert("Seleccioná una imagen primero");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/v1/uploads/imagen", {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    const data = await res.json();

    if (Array.isArray(data) && data.length > 0) {
      setForm((prev) => ({ ...prev, imagen_url: data[0].url }));
    } else if (data.url) {
      setForm((prev) => ({ ...prev, imagen_url: data.url }));
    }
  };

  const guardarCategoria = async () => {
    if (!form.nombre.trim()) {
      alert("El nombre es obligatorio");
      return;
    }

    setLoading(true);
    try {
      const url = editandoId ? `/categorias/${editandoId}` : "/categorias";
      const method = editandoId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.detail || "Error al guardar ❌");
        return;
      }

      alert(editandoId ? "Categoría actualizada ✔" : "Categoría creada ✔");

      setForm({ nombre: "", descripcion: "", imagen_url: "", parent_id: null });
      setFile(null);
      setEditandoId(null);
      cargarCategorias();
    } catch (error) {
      console.log("Error:", error);
      alert("Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  const eliminarCategoria = async (id: number) => {
    if (!confirm("¿Eliminar categoría?")) return;

    try {
      const res = await fetch(`/categorias/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.detail || "Error al eliminar");
        return;
      }

      alert("Categoría eliminada");
      cargarCategorias();
    } catch (error) {
      console.log(error);
      alert("Error al eliminar");
    }
  };

  const toggleExpandir = (id: number) => {
    const nuevo = new Set(expandidos);
    if (nuevo.has(id)) {
      nuevo.delete(id);
    } else {
      nuevo.add(id);
    }
    setExpandidos(nuevo);
  };

  const getColorByLevel = (nivel: number) => {
    const colores = [
      "bg-indigo-50 border-l-4 border-l-indigo-500",
      "bg-blue-50 border-l-4 border-l-blue-500",
      "bg-emerald-50 border-l-4 border-l-emerald-500",
      "bg-amber-50 border-l-4 border-l-amber-500",
      "bg-rose-50 border-l-4 border-l-rose-500",
    ];
    return colores[nivel % colores.length];
  };

  const obtenerTodasCategorias = (nodes: Categoria[]): Categoria[] => {
    const resultado: Categoria[] = [];
    const idsVistos = new Set<number>();

    const recorrer = (nodos: Categoria[]) => {
      nodos.forEach((node) => {
        if (!idsVistos.has(node.id)) {
          idsVistos.add(node.id);
          resultado.push(node);
        }
        if (node.subcategorias && node.subcategorias.length > 0) {
          recorrer(node.subcategorias);
        }
      });
    };

    recorrer(nodes);
    return resultado;
  };

  const renderTree = (nodes: Categoria[], nivel: number = 0) => {
    return (
      <ul className="space-y-2">
        {nodes.map((node) => {
          const tieneHijos = node.subcategorias && node.subcategorias.length > 0;
          const estaExpandido = expandidos.has(node.id);

          return (
            <li key={node.id}>
              <div 
                className={`
                  flex items-center gap-3 p-4 rounded-xl shadow-lg cursor-pointer
                  ${getColorByLevel(nivel)}
                  ${nivel > 0 ? "ml-6" : ""}
                  border border-gray-200
                  hover:shadow-2xl hover:scale-[1.01] transition-all duration-200
                `}
                onClick={() => toggleExpandir(node.id)}
              >
                <div className={`
                  w-8 h-8 flex items-center justify-center rounded-full text-white font-bold text-sm
                  ${tieneHijos ? "bg-indigo-600" : "bg-gray-400"}
                  shadow-md
                `}>
                  {tieneHijos ? (estaExpandido ? "−" : "+") : "•"}
                </div>

                {node.imagen_url ? (
                  <img
                    src={node.imagen_url}
                    alt={node.nombre}
                    className="w-12 h-12 object-cover rounded-lg border-2 border-white shadow-md"
                  />
                ) : (
                  <div className="w-12 h-12 bg-gradient-to-br from-gray-300 to-gray-400 rounded-lg flex items-center justify-center text-2xl shadow-md">
                    📁
                  </div>
                )}

                <div className="flex-1">
                  <span className="font-bold text-gray-800 text-lg">
                    {node.nombre}
                  </span>
                  <span className="text-xs text-gray-500 ml-2 bg-white px-2 py-0.5 rounded-full shadow-sm">
                    {node.subcategorias?.length || 0} subcategorías
                  </span>
                  {node.descripcion && (
                    <p className="text-sm text-gray-600 mt-0.5 italic">
                      {node.descripcion}
                    </p>
                  )}
                </div>

                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => {
                      setEditandoId(node.id);
                      setForm({
                        nombre: node.nombre ?? "",
                        descripcion: node.descripcion ?? "",
                        imagen_url: node.imagen_url ?? "",
                        parent_id: node.parent_id ?? null,
                      });
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-all shadow-md hover:shadow-lg"
                  >
                    ✏️ Editar
                  </button>
                  <button
                    onClick={() => eliminarCategoria(node.id)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-all shadow-md hover:shadow-lg"
                  >
                    🗑️ Eliminar
                  </button>
                </div>
              </div>

              {tieneHijos && estaExpandido && (
                <div className="mt-2 ml-4 pl-4 border-l-4 border-indigo-300 border-dashed">
                  {renderTree(node.subcategorias!, nivel + 1)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  const todasLasCategorias = obtenerTodasCategorias(categorias);
  const categoriasDisponibles = todasLasCategorias.filter(
    (c) => c.id !== editandoId
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">📂 Categorías</h1>
        <span className="text-sm text-gray-500 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
          {categorias.length} categorías totales
        </span>
      </div>

      {/* FORMULARIO */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          {editandoId ? "✏️ Editar categoría" : "➕ Crear nueva categoría"}
        </h2>

        {editandoId !== null && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex justify-between items-center">
            <span className="text-sm text-amber-800">
              ⚠️ Modo edición activo (ID: {editandoId})
            </span>
            <button
              onClick={() => {
                setEditandoId(null);
                setForm({ nombre: "", descripcion: "", imagen_url: "", parent_id: null });
              }}
              className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
              Cancelar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            placeholder="Nombre *"
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
          />
          <input
            placeholder="Descripción"
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
          />
        </div>

        <div className="mt-4">
          <select
            value={form.parent_id ?? ""}
            onChange={(e) =>
              setForm({
                ...form,
                parent_id: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
          >
            <option value="">📌 Sin categoría padre</option>
            {categoriasDisponibles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} {c.parent_id ? `(subcategoría)` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Subida de imagen */}
        <div className="mt-4 flex items-center gap-4 flex-wrap">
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

          {/* ✅ NUEVO: Campo para pegar URL de Cloudinary */}
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <input
              type="text"
              id="cloudinaryUrlInputCategoria"
              placeholder="O pegá la URL de Cloudinary..."
              className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors text-sm"
            />
            <button
              onClick={() => {
                const input = document.getElementById('cloudinaryUrlInputCategoria') as HTMLInputElement;
                if (input?.value) {
                  setForm({
                    ...form,
                    imagen_url: input.value
                  });
                  input.value = "";
                }
              }}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm transition-all whitespace-nowrap"
            >
              ➕ Agregar URL
            </button>
          </div>

          {form.imagen_url && (
            <div className="relative">
              <img
                src={form.imagen_url}
                alt="Vista previa"
                className="w-14 h-14 object-cover rounded-xl border-2 border-indigo-300 shadow-md"
              />
              <button
                onClick={() => {
                  setForm({ ...form, imagen_url: "" });
                }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <button
          onClick={guardarCategoria}
          disabled={loading}
          className={`mt-5 px-8 py-3 text-white rounded-xl transition-all font-bold shadow-lg hover:shadow-xl ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {loading ? "Guardando..." : editandoId ? "Actualizar categoría" : "Crear categoría"}
        </button>
      </div>

      {/* LISTA DE CATEGORÍAS */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-semibold text-gray-800">
            📋 Lista de categorías
          </h2>
          <button
            onClick={() => {
              if (expandidos.size > 0) {
                setExpandidos(new Set());
              } else {
                const todas = new Set<number>();
                const recorrer = (nodes: Categoria[]) => {
                  nodes.forEach((n) => {
                    if (n.subcategorias && n.subcategorias.length > 0) {
                      todas.add(n.id);
                      recorrer(n.subcategorias);
                    }
                  });
                };
                recorrer(categorias);
                setExpandidos(todas);
              }
            }}
            className="px-4 py-2 text-sm text-indigo-600 font-medium bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors"
          >
            {expandidos.size > 0 ? "📁 Colapsar todo" : "📂 Expandir todo"}
          </button>
        </div>

        {categorias.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-5xl mb-3">📭</p>
            <p className="text-lg font-medium">No hay categorías</p>
          </div>
        ) : (
          renderTree(categorias)
        )}
      </div>
    </div>
  );
}