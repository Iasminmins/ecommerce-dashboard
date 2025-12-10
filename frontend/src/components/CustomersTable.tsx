'use client';

import { useState } from 'react';
import { CustomerActivity } from '@/types';
import { ArrowUpDown, Users } from 'lucide-react';

interface Props {
  customers?: CustomerActivity[];
  data?: CustomerActivity[];
  loading?: boolean;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('pt-BR');
};

type SortKey = 'customerName' | 'totalOrders' | 'totalSpent' | 'lastPurchase';

export default function CustomersTable({ customers, data, loading = false }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('totalSpent');
  const [sortDesc, setSortDesc] = useState(true);

  // Aceita tanto 'customers' quanto 'data' como prop
  const items = customers || data || [];

  const sortedData = [...items].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (sortKey === 'lastPurchase') {
      return sortDesc ? new Date(bVal).getTime() - new Date(aVal).getTime() : new Date(aVal).getTime() - new Date(bVal).getTime();
    }
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDesc ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
    }
    return sortDesc ? (bVal as number) - (aVal as number) : (aVal as number) - (bVal as number);
  });

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDesc(!sortDesc);
    else { setSortKey(key); setSortDesc(true); }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-lg animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-48 mb-6"></div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-gray-100 rounded"></div>)}
        </div>
      </div>
    );
  }

  const SortButton = ({ label, keyName }: { label: string; keyName: SortKey }) => (
    <button onClick={() => handleSort(keyName)} className="flex items-center gap-1 hover:text-blue-600 transition-colors">
      {label} <ArrowUpDown className="w-4 h-4" />
    </button>
  );

  return (
    <div className="bg-white rounded-xl p-6 shadow-lg">
      <div className="flex items-center gap-2 mb-6">
        <Users className="w-6 h-6 text-orange-500" />
        <h2 className="text-xl font-bold text-gray-800">Clientes Mais Ativos</h2>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
          <p>Nenhum cliente encontrado</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-600"><SortButton label="Cliente" keyName="customerName" /></th>
                <th className="text-right py-3 px-4 font-semibold text-gray-600"><SortButton label="Pedidos" keyName="totalOrders" /></th>
                <th className="text-right py-3 px-4 font-semibold text-gray-600"><SortButton label="Total" keyName="totalSpent" /></th>
                <th className="text-right py-3 px-4 font-semibold text-gray-600"><SortButton label="Última" keyName="lastPurchase" /></th>
              </tr>
            </thead>
            <tbody>
              {sortedData.map((customer, index) => (
                <tr key={customer.customerId || index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4 font-medium text-gray-800">{customer.customerName}</td>
                  <td className="py-3 px-4 text-right"><span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-medium">{customer.totalOrders}</span></td>
                  <td className="py-3 px-4 text-right font-bold text-green-600">{formatCurrency(customer.totalSpent)}</td>
                  <td className="py-3 px-4 text-right text-gray-500">{formatDate(customer.lastPurchase)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
