import type { ReactNode } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

type MenuItem = {
  path: string;
  label: string;
  icon: string;
};

const menuItems: MenuItem[] = [
  { path: "/admin/dashboard", label: "Dashboard", icon: "📊" },  // ✅ AGREGADO
  { path: "/admin/productos", label: "Productos", icon: "📦" },
  { path: "/admin/categorias", label: "Categorías", icon: "📂" },
  { path: "/admin/ingredientes", label: "Ingredientes", icon: "🧂" },
  { path: "/admin/usuarios", label: "Usuarios", icon: "👤" },
  { path: "/admin/pedidos", label: "Pedidos", icon: "📋" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      
      {/* SIDEBAR */}
      <div className="w-64 bg-indigo-900 text-white flex flex-col shadow-lg">
        <div className="px-6 py-5 border-b border-indigo-800">
          <h2 className="text-xl font-bold">🛍️ Food Store</h2>
          <p className="text-xs opacity-70 mt-1">Panel de Administración</p>
        </div>

        <nav className="flex-1 py-4">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`
                flex items-center gap-3 px-6 py-3 transition-all duration-200
                ${location.pathname === item.path 
                  ? "bg-indigo-800 border-l-4 border-orange-400" 
                  : "hover:bg-indigo-800/50 border-l-4 border-transparent"}
              `}
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-indigo-800">
          <button
            onClick={handleLogout}
            className="w-full py-2 bg-red-700 hover:bg-red-800 text-white rounded-md transition-colors text-sm font-medium"
          >
            🚪 Cerrar Sesión
          </button>
        </div>
      </div>

      {/* CONTENIDO */}
      <div className="flex-1 p-6">
        {children}
      </div>
    </div>
  );
}