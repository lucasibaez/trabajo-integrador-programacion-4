import { type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

type LayoutProps = {
  children: ReactNode;
  title: string;
};

export default function PedidosLayout({ children, title }: LayoutProps) {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div>
      <nav className="flex justify-between items-center p-3 bg-gray-800 text-white">
        <h2 className="text-xl font-bold">📋 {title}</h2>
        <div className="flex gap-4">
          <Link to="/" className="text-white hover:text-gray-300 transition-colors">
            Volver
          </Link>
          <button
            onClick={handleLogout}
            className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors text-sm"
          >
            Cerrar Sesión
          </button>
        </div>
      </nav>
      <main className="p-5">{children}</main>
    </div>
  );
}