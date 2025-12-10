'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { TrendingUp, Download, Calendar, DollarSign, Package, Users, ShoppingCart } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area } from 'recharts';

function RelatoriosPageContent() {
  const [loading, setLoading] = useState(true);
  const [salesByCategory, setSalesByCategory] = useState<any[]>([]);
  const [salesByMonth, setSalesByMonth] = useState<any[]>([]);
  const [ordersByStatus, setOrdersByStatus] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [stats, setStats] = useState({ revenue: 0, orders: 0, customers: 0, products: 0, avgTicket: 0 });

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const ordersSnap = await getDocs(collection(db, 'orders'));
    const customersSnap = await getDocs(collection(db, 'customers'));
    const productsSnap = await getDocs(collection(db, 'products'));

    const orders = ordersSnap.docs.map(d => d.data());
    const customers = customersSnap.docs.length;
    const products = productsSnap.docs.length;

    // Stats
    const completedOrders = orders.filter(o => o.status === 'Completed');
    const revenue = completedOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const avgTicket = completedOrders.length > 0 ? revenue / completedOrders.length : 0;
    setStats({ revenue, orders: orders.length, customers, products, avgTicket });

    // Sales by Category
    const categoryMap: any = {};
    orders.forEach(order => {
      order.items?.forEach((item: any) => {
        const cat = item.category || 'Outros';
        categoryMap[cat] = (categoryMap[cat] || 0) + (item.quantity * item.unitPrice);
      });
    });
    setSalesByCategory(Object.entries(categoryMap).map(([name, value]) => ({ name, value: Math.round(value as number) })));

    // Sales by Month
    const monthMap: any = {};
    orders.forEach(order => {
      const date = order.orderDate?.toDate ? order.orderDate.toDate() : new Date(order.orderDate);
      const key = date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      monthMap[key] = (monthMap[key] || 0) + (order.totalAmount || 0);
    });
    const monthData = Object.entries(monthMap).map(([name, value]) => ({ name, value: Math.round(value as number) }));
    setSalesByMonth(monthData.slice(-6));

    // Orders by Status
    const statusMap: any = { Completed: 0, Pending: 0, Shipped: 0, Cancelled: 0 };
    orders.forEach(order => { statusMap[order.status] = (statusMap[order.status] || 0) + 1; });
    setOrdersByStatus([
      { name: 'Concluídos', value: statusMap.Completed, color: '#10b981' },
      { name: 'Pendentes', value: statusMap.Pending, color: '#f59e0b' },
      { name: 'Enviados', value: statusMap.Shipped, color: '#3b82f6' },
      { name: 'Cancelados', value: statusMap.Cancelled, color: '#ef4444' },
    ].filter(s => s.value > 0));

    // Top Products
    const productMap: any = {};
    orders.forEach(order => {
      order.items?.forEach((item: any) => {
        const name = item.productName || 'Produto';
        if (!productMap[name]) productMap[name] = { name, qty: 0, revenue: 0 };
        productMap[name].qty += item.quantity || 0;
        productMap[name].revenue += (item.quantity || 0) * (item.unitPrice || 0);
      });
    });
    const topProds = Object.values(productMap).sort((a: any, b: any) => b.revenue - a.revenue).slice(0, 5);
    setTopProducts(topProds);

    setLoading(false);
  };

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  const handleExport = () => {
    const data = { stats, salesByCategory, salesByMonth, ordersByStatus, topProducts, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  return (
    <Sidebar>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <TrendingUp className="w-7 h-7 text-emerald-600" /> Relatórios
            </h1>
            <p className="text-gray-500">Análise completa do seu e-commerce</p>
          </div>
          <button onClick={handleExport} className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all">
            <Download className="w-5 h-5" /> Exportar Dados
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white">
            <DollarSign className="w-8 h-8 mb-2 opacity-80" />
            <p className="text-sm opacity-80">Receita Total</p>
            <p className="text-xl font-bold">{formatCurrency(stats.revenue)}</p>
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white">
            <ShoppingCart className="w-8 h-8 mb-2 opacity-80" />
            <p className="text-sm opacity-80">Pedidos</p>
            <p className="text-xl font-bold">{stats.orders}</p>
          </div>
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white">
            <Users className="w-8 h-8 mb-2 opacity-80" />
            <p className="text-sm opacity-80">Clientes</p>
            <p className="text-xl font-bold">{stats.customers}</p>
          </div>
          <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl p-4 text-white">
            <Package className="w-8 h-8 mb-2 opacity-80" />
            <p className="text-sm opacity-80">Produtos</p>
            <p className="text-xl font-bold">{stats.products}</p>
          </div>
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-4 text-white">
            <TrendingUp className="w-8 h-8 mb-2 opacity-80" />
            <p className="text-sm opacity-80">Ticket Médio</p>
            <p className="text-xl font-bold">{formatCurrency(stats.avgTicket)}</p>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales by Month - Area Chart */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-lg font-bold text-gray-800 mb-4">📈 Vendas por Mês</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesByMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fill: '#6b7280' }} />
                  <YAxis tick={{ fill: '#6b7280' }} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Area type="monotone" dataKey="value" stroke="#3b82f6" fill="url(#colorGradient)" strokeWidth={2} />
                  <defs>
                    <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Orders by Status - Pie Chart */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-lg font-bold text-gray-800 mb-4">📊 Pedidos por Status</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={ordersByStatus} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {ordersByStatus.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sales by Category - Bar Chart */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-lg font-bold text-gray-800 mb-4">🏷️ Vendas por Categoria</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesByCategory} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fill: '#6b7280' }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#6b7280' }} width={100} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {salesByCategory.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-lg font-bold text-gray-800 mb-4">🏆 Top 5 Produtos</h2>
            <div className="space-y-4">
              {topProducts.map((product: any, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-amber-600' : 'bg-gray-300'}`}>
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{product.name}</p>
                    <p className="text-sm text-gray-500">{product.qty} vendidos</p>
                  </div>
                  <p className="font-bold text-green-600">{formatCurrency(product.revenue)}</p>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-gray-500 text-center py-4">Nenhum dado disponível</p>}
            </div>
          </div>
        </div>
      </div>
    </Sidebar>
  );
}

import ProtectedRoute from '@/components/ProtectedRoute';

export default function RelatoriosPage() {
  return (
    <ProtectedRoute requiredRole="manager">
      <RelatoriosPageContent />
    </ProtectedRoute>
  );
}
