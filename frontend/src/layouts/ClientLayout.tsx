import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

type ClientLayoutProps = {
  children: ReactNode;
};

export default function ClientLayout({ children }: ClientLayoutProps) {
  const { logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  return (
    <div>
      <nav className="flex justify-between items-center p-3 bg-gray-800 text-white">
        <div className="flex gap-5">
          <Link to="/productos" className="text-white no-underline">Productos</Link>
          <Link to="/cart" className="text-white no-underline">Carrito</Link>
          <Link to="/checkout" className="text-white no-underline">Checkout</Link>
          <Link to="/mis-pedidos" className="text-white no-underline">Mis Pedidos</Link>
        </div>
        <button
          onClick={handleLogout}
          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
        >
          Cerrar Sesión
        </button>
      </nav>
      <main className="p-5">{children}</main>
    </div>
  );
}