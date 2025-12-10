'use client';

import { useEffect, useState } from 'react';
import { firebaseApi } from '@/services/firebaseApi';
import { DashboardSummary, SalesByPeriod, TopProduct, CustomerActivity } from '@/types';
import SummaryCards from '@/components/SummaryCards';
import SalesChart from '@/components/SalesChart';
import ProductsTable from '@/components/ProductsTable';
import CustomersTable from '@/components/CustomersTable';
import Sidebar from '@/components/layout/Sidebar';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { RefreshCw } from 'lucide-react';

function DashboardContent() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [salesByPeriod, setSalesByPeriod] = useState<SalesByPeriod[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [customers, setCustomers] = useState<CustomerActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [summaryData, salesData, productsData, customersData] = await Promise.all([
        firebaseApi.getSummary(),
        firebaseApi.getSalesByPeriod(6),
        firebaseApi.getTopProducts(10),
        firebaseApi.getActiveCustomers(10)
      ]);
      setSummary(summaryData);
      setSalesByPeriod(salesData);
      setTopProducts(productsData);
      setCustomers(customersData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <Sidebar>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-gray-500">Bem-vindo, {user?.name || 'Usuário'}! Aqui está a visão geral do seu e-commerce.</p>
          </div>
          <button onClick={fetchData} disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>

        {/* Cards */}
        <SummaryCards summary={summary} loading={loading} />

        {/* Chart */}
        <SalesChart data={salesByPeriod} loading={loading} />

        {/* Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ProductsTable products={topProducts} loading={loading} />
          <CustomersTable customers={customers} loading={loading} />
        </div>
      </div>
    </Sidebar>
  );
}

export default function Home() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
