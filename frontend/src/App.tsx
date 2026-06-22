import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "./stores/authStore";

// Pages
import Login from "./pages/LoginPages";
import HomePage from "./pages/HomePage";
import CategoriasPage from "./pages/CategoriaPage";
import IngredientesPage from "./pages/IngredientePage";
import UsersPage from "./pages/UsersPage";
import PedidosPage from "./pages/PedidosPage";
import ProductsPage from "./pages/ProductoPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import StockPage from "./pages/StockPage";
import PedidosGestionPage from "./pages/PedidosGestionPage";
import MisPedidosPage from "./pages/MisPedidosPage";
import SeguimientoPedidoPage from "./pages/SeguimientoPedidoPage";

import DashboardPage from "./pages/DashboardPage";

// Layouts
import AdminLayout from "./layouts/AdminLayout";
import ClientLayout from "./layouts/ClientLayout";
import StockLayout from "./layouts/StockLayout";
import PedidosLayout from "./layouts/PedidosLayout";

export default function App() {
  const { user, loading, loadUser } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-center">
          <p className="text-4xl mb-3">⏳</p>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  // ✅ PROTECCIÓN DE RUTAS: Si el usuario no tiene el rol adecuado, redirigir
  const pathname = location.pathname;
  
  if (user.roles.includes("CLIENT") && pathname.startsWith("/admin")) {
    return <Navigate to="/productos" />;
  }
  if (user.roles.includes("STOCK") && pathname.startsWith("/admin")) {
    return <Navigate to="/stock" />;
  }
  if (user.roles.includes("PEDIDOS") && pathname.startsWith("/admin")) {
    return <Navigate to="/pedidos-gestion" />;
  }

  // ADMIN
  if (user.roles.includes("ADMIN")) {
    return (
      <AdminLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/admin/dashboard" />} />
          <Route path="/admin/dashboard" element={<DashboardPage />} />
          <Route path="/admin/productos" element={<HomePage />} />
          <Route path="/admin/categorias" element={<CategoriasPage />} />
          <Route path="/admin/usuarios" element={<UsersPage />} />
          <Route path="/admin/pedidos" element={<PedidosPage />} />
          <Route path="/admin/ingredientes" element={<IngredientesPage />} />
          <Route path="/admin/productos-publico" element={<ProductsPage />} />
          <Route path="/admin/cart" element={<CartPage />} />
          <Route path="/admin/checkout" element={<CheckoutPage />} />
        </Routes>
      </AdminLayout>
    );
  }

  // STOCK
  if (user.roles.includes("STOCK")) {
    return (
      <StockLayout title="Gestión de Stock">
        <Routes>
          <Route path="/" element={<Navigate to="/stock" />} />
          <Route path="/stock" element={<StockPage />} />
        </Routes>
      </StockLayout>
    );
  }

  // PEDIDOS
  if (user.roles.includes("PEDIDOS")) {
    return (
      <PedidosLayout title="Gestión de Pedidos">
        <Routes>
          <Route path="/" element={<Navigate to="/pedidos-gestion" />} />
          <Route path="/pedidos-gestion" element={<PedidosGestionPage />} />
        </Routes>
      </PedidosLayout>
    );
  }

  // CLIENT
  if (user.roles.includes("CLIENT")) {
    return (
      <ClientLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/productos" />} />
          <Route path="/productos" element={<ProductsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/mis-pedidos" element={<MisPedidosPage />} />
          <Route path="/pedido/:id" element={<SeguimientoPedidoPage />} />
        </Routes>
      </ClientLayout>
    );
  }

  return <h1 className="text-center text-2xl p-10">ROL NO RECONOCIDO</h1>;
}