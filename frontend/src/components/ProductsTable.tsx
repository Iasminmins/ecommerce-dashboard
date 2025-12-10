'use client';

import { useState } from 'react';
import { TopProduct } from '@/types';
import { ArrowUpDown, Package } from 'lucide-react';

interface Props {
  products?: TopProduct[];
  data?: TopProduct[];
  loading?: boolean;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

type SortKey = 'productName' | 'category' | 'quantitySold' | 'revenue';

export default function ProductsTable({ products, data, loading = false }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('revenue');
  const [sortDesc, setSortDesc] = useState(true);

  // Aceita tanto 'products' quanto 'data' como prop
  const items = products || data || [];

  const sortedData = [...items].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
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
        <Package className="w-6 h-6 text-blue-500" />
        <h2 className="text-xl font-bold text-gray-800">Produtos Mais Vendidos</h2>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
          <p>Nenhum produto encontrado</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-600"><SortButton label="Produto" keyName="productName" /></th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600"><SortButton label="Categoria" keyName="category" /></th>
                <th className="text-right py-3 px-4 font-semibold text-gray-600"><SortButton label="Qtd." keyName="quantitySold" /></th>
                <th className="text-right py-3 px-4 font-semibold text-gray-600"><SortButton label="Receita" keyName="revenue" /></th>
              </tr>
            </thead>
            <tbody>
              {sortedData.map((product, index) => (
                <tr key={product.productId || index} className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${index < 3 ? 'bg-green-50' : ''}`}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {index < 3 && <span className="bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded">#{index + 1}</span>}
                      <span className="font-medium text-gray-800">{product.productName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4"><span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">{product.category}</span></td>
                  <td className="py-3 px-4 text-right font-medium">{product.quantitySold}</td>
                  <td className="py-3 px-4 text-right font-bold text-green-600">{formatCurrency(product.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
