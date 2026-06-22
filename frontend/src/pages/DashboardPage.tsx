import { useState } from "react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useResumen, useVentasPeriodo, useProductosTop, usePedidosPorEstado, useIngresosFormaPago } from "../hooks/useEstadisticas";

// ✅ Mapa de colores por estado
const ESTADO_COLORS: Record<string, string> = {
  PENDIENTE: '#f59e0b',
  CONFIRMADO: '#3b82f6',
  EN_PREP: '#8b5cf6',
  ENTREGADO: '#22c55e',
  CANCELADO: '#ef4444',
};

export default function DashboardPage() {
  const [periodo, setPeriodo] = useState({ desde: '2026-01-01', hasta: '2026-12-31' });

  // =========================================================
  // QUERIES
  // =========================================================
  const { data: resumen, isLoading: resumenLoading } = useResumen();
  const { data: ventas, isLoading: ventasLoading } = useVentasPeriodo(periodo.desde, periodo.hasta, 'day');
  const { data: topProductos, isLoading: topLoading } = useProductosTop(5);
  const { data: pedidosEstado, isLoading: pedidosLoading } = usePedidosPorEstado();
  const { data: ingresos, isLoading: ingresosLoading } = useIngresosFormaPago(periodo.desde, periodo.hasta);

  const isLoading = resumenLoading || ventasLoading || topLoading || pedidosLoading || ingresosLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <p className="text-4xl mb-3">⏳</p>
          <p className="text-gray-600">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  // =========================================================
  // KPI CARDS
  // =========================================================
  const kpis = [
    { label: 'Ventas Hoy', value: `$${resumen?.ventas_hoy?.toFixed(2) || '0.00'}`, icon: '💰' },
    { label: 'Ticket Promedio', value: `$${resumen?.ticket_promedio?.toFixed(2) || '0.00'}`, icon: '🎫' },
    { label: 'Pedidos Activos', value: resumen?.pedidos_activos || 0, icon: '📦' },
    { label: 'Mes Actual', value: `$${resumen?.mes_actual?.toFixed(2) || '0.00'}`, icon: '📊' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-indigo-700 mb-6">📊 Dashboard</h1>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <span className="text-2xl">{kpi.icon}</span>
              <span className="text-sm text-gray-400">{kpi.label}</span>
            </div>
            <p className="text-3xl font-bold text-gray-800 mt-2">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 1: Ventas por período */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📈 Ventas por período</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ventas}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="periodo" tick={{ fontSize: 10 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total_ventas" stroke="#6366f1" name="Ventas ($)" />
                <Line type="monotone" dataKey="cantidad_pedidos" stroke="#8b5cf6" name="Pedidos" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 2: Top productos */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">🏆 Top productos</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProductos} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="nombre" type="category" tick={{ fontSize: 10 }} width={80} />
                <Tooltip />
                <Bar dataKey="ingresos" fill="#6366f1" name="Ingresos ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 3: Pedidos por estado */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">📊 Distribución por estado</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pedidosEstado}
                  dataKey="cantidad"
                  nameKey="estado_codigo"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {pedidosEstado?.map((entry) => (
                    <Cell key={entry.estado_codigo} fill={ESTADO_COLORS[entry.estado_codigo] || '#6b7280'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 4: Ingresos por forma de pago */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">💳 Ingresos por forma de pago</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ingresos} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="forma_pago_codigo" type="category" tick={{ fontSize: 10 }} width={100} />
                <Tooltip />
                <Bar dataKey="total" fill="#a855f7" name="Total ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filtro de período */}
      <div className="mt-6 bg-white rounded-2xl shadow-lg border border-gray-200 p-4 flex flex-wrap items-center gap-4">
        <span className="text-sm font-medium text-gray-700">📅 Período:</span>
        <input
          type="date"
          value={periodo.desde}
          onChange={(e) => setPeriodo({ ...periodo, desde: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <span className="text-sm text-gray-500">→</span>
        <input
          type="date"
          value={periodo.hasta}
          onChange={(e) => setPeriodo({ ...periodo, hasta: e.target.value })}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <button
          onClick={() => {
            const hoy = new Date();
            const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
            setPeriodo({
              desde: inicioMes.toISOString().split('T')[0],
              hasta: hoy.toISOString().split('T')[0],
            });
          }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm transition-colors"
        >
          Mes actual
        </button>
      </div>
    </div>
  );
}