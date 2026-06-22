import { useEffect, useState } from "react";

type Ingrediente = {
  id: number;
  nombre: string;
  descripcion?: string;
  es_alergeno: boolean;
  stock_cantidad: number;
};

export default function IngredientesPage() {
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [loading, setLoading] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);

  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    es_alergeno: false,
    stock_cantidad: 0,
  });

  const cargarIngredientes = async () => {
    setLoading(true);
    try {
      const res = await fetch("/ingredientes?limit=100", {
        credentials: "include",
      });
      const data = await res.json();
      
      const todos = Array.isArray(data) ? data : [];
      
      setIngredientes(todos);
      setTotal(todos.length);
      setPages(Math.ceil(todos.length / size) || 1);
    } catch (err) {
      console.log("Error cargando ingredientes:", err);
    } finally {
      setLoading(false);
    }
  };

  const ingredientesPagina = ingredientes.slice(page * size, page * size + size);

  useEffect(() => {
    cargarIngredientes();
  }, []);

  const guardarIngrediente = async () => {
    if (!form.nombre.trim()) {
      alert("El nombre es obligatorio");
      return;
    }

    setLoading(true);
    try {
      const url = editId ? `/ingredientes/${editId}` : "/ingredientes";
      const method = editId ? "PUT" : "POST";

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

      alert(editId ? "Ingrediente actualizado ✔" : "Ingrediente creado ✔");

      setForm({
        nombre: "",
        descripcion: "",
        es_alergeno: false,
        stock_cantidad: 0,
      });
      setEditId(null);
      setPage(0);
      cargarIngredientes();
    } catch (err) {
      console.log(err);
      alert("Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  const editar = (ing: Ingrediente) => {
    setForm({
      nombre: ing.nombre,
      descripcion: ing.descripcion || "",
      es_alergeno: ing.es_alergeno,
      stock_cantidad: ing.stock_cantidad,
    });
    setEditId(ing.id);
  };

  const eliminar = async (id: number) => {
    if (!confirm("¿Eliminar ingrediente?")) return;

    try {
      const res = await fetch(`/ingredientes/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.detail || "Error al eliminar");
        return;
      }

      alert("Eliminado ✔");
      cargarIngredientes();
    } catch (err) {
      console.log(err);
      alert("Error al eliminar");
    }
  };

  const paginaAnterior = () => {
    if (page > 0) setPage(page - 1);
  };

  const paginaSiguiente = () => {
    if (page < pages - 1) setPage(page + 1);
  };

  if (loading && ingredientes.length === 0) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-4xl mb-3">⏳</p>
            <p className="text-gray-600">Cargando ingredientes...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">🧂 Ingredientes</h1>
        <span className="text-sm text-gray-500 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
          {total} ingredientes totales
        </span>
      </div>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          {editId ? "✏️ Editar ingrediente" : "➕ Crear nuevo ingrediente"}
        </h2>

        {editId !== null && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex justify-between items-center">
            <span className="text-sm text-amber-800">
              ⚠️ Modo edición activo (ID: {editId})
            </span>
            <button
              onClick={() => {
                setEditId(null);
                setForm({
                  nombre: "",
                  descripcion: "",
                  es_alergeno: false,
                  stock_cantidad: 0,
                });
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

        <div className="mt-4 flex items-center gap-4">
          <label className="flex items-center gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.es_alergeno}
              onChange={(e) =>
                setForm({ ...form, es_alergeno: e.target.checked })
              }
              className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
            />
            ⚠️ Es alérgeno
          </label>

          <input
            type="number"
            placeholder="Stock"
            value={form.stock_cantidad}
            onChange={(e) =>
              setForm({
                ...form,
                stock_cantidad: Number(e.target.value),
              })
            }
            className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors w-32"
          />
        </div>

        <button
          onClick={guardarIngrediente}
          disabled={loading}
          className={`mt-5 px-8 py-3 text-white rounded-xl transition-all font-bold shadow-lg hover:shadow-xl ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {loading ? "Guardando..." : editId ? "Actualizar ingrediente" : "Crear ingrediente"}
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-semibold text-gray-800">
            📋 Lista de ingredientes
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              Página {page + 1} de {pages || 1}
            </span>
            <button
              onClick={paginaAnterior}
              disabled={page === 0}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                page === 0
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg"
              }`}
            >
              ⬅ Anterior
            </button>
            <button
              onClick={paginaSiguiente}
              disabled={page >= pages - 1 || pages === 0}
              className={`px-4 py-2 rounded-lg text-sm transition-all ${
                page >= pages - 1 || pages === 0
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg"
              }`}
            >
              Siguiente ➡
            </button>
          </div>
        </div>

        {ingredientes.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-5xl mb-3">🧂</p>
            <p className="text-lg font-medium">No hay ingredientes</p>
            <p className="text-sm">Creá el primer ingrediente desde el formulario</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Alérgeno</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {ingredientesPagina.map((ing) => (
                  <tr key={ing.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-600">{ing.id}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{ing.nombre}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{ing.descripcion || "-"}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                        ing.stock_cantidad > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                      }`}>
                        {ing.stock_cantidad}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {ing.es_alergeno ? (
                        <span className="px-3 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                          ⚠️ Sí
                        </span>
                      ) : (
                        <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
                          No
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center space-x-2">
                      <button
                        onClick={() => editar(ing)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-md transition-colors"
                      >
                        ✏️ Editar
                      </button>
                      <button
                        onClick={() => eliminar(ing.id)}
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