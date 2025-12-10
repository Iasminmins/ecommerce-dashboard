'use client';

import { DashboardSummary } from '@/types';
import { DollarSign, ShoppingCart, Users, TrendingUp, UserPlus, Receipt } from 'lucide-react';

interface Props {
  summary?: DashboardSummary | null;
  data?: DashboardSummary | null;
  loading?: boolean;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export default function SummaryCards({ summary, data, loading = false }: Props) {
  // Aceita tanto 'summary' quanto 'data'
  const info = summary || data;

  const cards = [
    { title: 'Total de Vendas', value: info ? formatCurrency(info.totalSales) : '-', icon: DollarSign, color: 'bg-green-500' },
    { title: 'Total de Pedidos', value: info?.totalOrders || '-', icon: ShoppingCart, color: 'bg-blue-500' },
    { title: 'Ticket Médio', value: info ? formatCurrency(info.averageTicket) : '-', icon: Receipt, color: 'bg-purple-500' },
    { title: 'Clientes Ativos', value: info?.activeCustomers || '-', icon: Users, color: 'bg-orange-500' },
    { title: 'Crescimento', value: info ? `${info.salesGrowth > 0 ? '+' : ''}${info.salesGrowth}%` : '-', icon: TrendingUp, color: 'bg-emerald-500' },
    { title: 'Novos Clientes', value: info?.newCustomers || '-', icon: UserPlus, color: 'bg-pink-500' },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-6 shadow-lg animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-24 mb-4"></div>
            <div className="h-8 bg-gray-200 rounded w-32"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div key={index} className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray-500 text-sm font-medium">{card.title}</span>
              <div className={`${card.color} p-2 rounded-lg`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{card.value}</p>
          </div>
        );
      })}
    </div>
  );
}
