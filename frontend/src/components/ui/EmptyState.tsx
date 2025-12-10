'use client';

import { Package, Users, ShoppingCart, TrendingUp } from 'lucide-react';

interface EmptyStateProps {
  type: 'products' | 'customers' | 'orders' | 'data';
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({ type, title, description, action }: EmptyStateProps) {
  const configs = {
    products: { icon: Package, defaultTitle: 'Nenhum produto encontrado', defaultDesc: 'Comece adicionando seu primeiro produto ao catálogo.' },
    customers: { icon: Users, defaultTitle: 'Nenhum cliente cadastrado', defaultDesc: 'Seus clientes aparecerão aqui quando fizerem a primeira compra.' },
    orders: { icon: ShoppingCart, defaultTitle: 'Nenhum pedido encontrado', defaultDesc: 'Os pedidos da sua loja aparecerão aqui.' },
    data: { icon: TrendingUp, defaultTitle: 'Sem dados disponíveis', defaultDesc: 'Não há dados suficientes para exibir.' },
  };

  const config = configs[type];
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <Icon className="w-10 h-10 text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-800 mb-2">{title || config.defaultTitle}</h3>
      <p className="text-gray-500 text-center max-w-sm mb-6">{description || config.defaultDesc}</p>
      {action}
    </div>
  );
}
