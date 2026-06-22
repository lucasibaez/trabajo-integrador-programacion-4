import { useEffect, useState } from "react";

type Usuario = {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  celular?: string | null;
  roles?: string[];
};

export default function UsersPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    email: "",
    celular: "",
  });

  const cargarUsuarios = async () => {
    try {
      const res = await fetch("/usuarios", {
        credentials: "include",
      });
      const data = await res.json();
      setUsuarios(data);
    } catch (err) {
      console.log("Error usuarios:", err);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const cargarEnFormulario = (u: Usuario) => {
    setForm({
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      celular: u.celular || "",
    });
    setEditandoId(u.id);
  };

  const handleSubmit = async () => {
    if (!form.nombre.trim() || !form.apellido.trim() || !form.email.trim()) {
      alert("Nombre, apellido y email son obligatorios");
      return;
    }

    setLoading(true);
    try {
      const url = editandoId ? `/usuarios/${editandoId}` : "/usuarios";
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
        alert(error.detail || "Error guardando usuario ❌");
        return;
      }

      alert(editandoId ? "Usuario actualizado ✔" : "Usuario creado ✔");

      setForm({
        nombre: "",
        apellido: "",
        email: "",
        celular: "",
      });
      setEditandoId(null);
      cargarUsuarios();
    } catch (error) {
      console.log("Error:", error);
      alert("Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  const eliminarUsuario = async (id: number) => {
    if (!confirm("¿Seguro que querés eliminar este usuario?")) return;

    try {
      const res = await fetch(`/usuarios/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.detail || "Error eliminando usuario");
        return;
      }

      alert("Usuario eliminado ✔");
      cargarUsuarios();
    } catch (error) {
      console.log("Error:", error);
      alert("Error al eliminar");
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">👤 Usuarios</h1>
        <span className="text-sm text-gray-500 bg-white px-4 py-2 rounded-full shadow-md border border-gray-200">
          {usuarios.length} usuarios totales
        </span>
      </div>

      {/* FORMULARIO */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          {editandoId ? "✏️ Editar usuario" : "➕ Crear nuevo usuario"}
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
                  apellido: "",
                  email: "",
                  celular: "",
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
            placeholder="Apellido *"
            value={form.apellido}
            onChange={(e) => setForm({ ...form, apellido: e.target.value })}
            className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
          />
          <input
            placeholder="Email *"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
          />
          <input
            placeholder="Celular"
            value={form.celular}
            onChange={(e) => setForm({ ...form, celular: e.target.value })}
            className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-gray-50 hover:bg-white transition-colors"
          />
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
          {loading ? "Guardando..." : editandoId ? "Actualizar usuario" : "Crear usuario"}
        </button>
      </div>

      {/* LISTA DE USUARIOS */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">📋 Lista de usuarios</h2>

        {usuarios.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-5xl mb-3">👤</p>
            <p className="text-lg font-medium">No hay usuarios</p>
            <p className="text-sm">Creá el primer usuario desde el formulario</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Celular</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Roles</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {usuarios.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4 text-sm text-gray-600">{u.id}</td>
                    <td className="px-4 py-4 text-sm font-medium text-gray-900">
                      {u.nombre} {u.apellido}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">{u.email}</td>
                    <td className="px-4 py-4 text-sm text-gray-600">{u.celular || "-"}</td>
                    <td className="px-4 py-4 text-sm">
                      {u.roles && u.roles.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((rol) => (
                            <span key={rol} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full">
                              {rol}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">Sin roles</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center space-x-2">
                      <button
                        onClick={() => cargarEnFormulario(u)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-md transition-colors"
                      >
                        ✏️ Editar
                      </button>
                      <button
                        onClick={() => eliminarUsuario(u.id)}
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