'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { ShoppingCart, Plus, Search, Eye, X, Filter, Calendar, DollarSign } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  orderDate: any;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  items: any[];
}

interface Product { id: string; name: string; price: number; stock: number; category: string; }
interface Customer { id: string; name: string; email: string; }

function PedidosPageContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  // Form para novo pedido
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedItems, setSelectedItems] = useState<{ productId: string; quantity: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  
  const { showToast } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordersSnap, productsSnap, customersSnap] = await Promise.all([
        getDocs(collection(db, 'orders')),
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'customers'))
      ]);
      
      const ordersData = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() } as Order));
      ordersData.sort((a, b) => {
        const dateA = a.orderDate?.toDate ? a.orderDate.toDate() : new Date(a.orderDate);
        const dateB = b.orderDate?.toDate ? b.orderDate.toDate() : new Date(b.orderDate);
        return dateB.getTime() - dateA.getTime();
      });
      setOrders(ordersData);
      setProducts(productsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
      setCustomers(customersSnap.docs.map(d => ({ id: d.id, ...d.data() } as Customer)));
    } catch (error) {
      showToast('error', 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const stats = {
    total: orders.length,
    completed: orders.filter(o => o.status === 'Completed').length,
    pending: orders.filter(o => o.status === 'Pending').length,
    revenue: orders.filter(o => o.status === 'Completed').reduce((sum, o) => sum + o.totalAmount, 0),
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || selectedItems.length === 0) {
      showToast('error', 'Selecione cliente e produtos');
      return;
    }

    setSaving(true);
    try {
      const customer = customers.find(c => c.id === selectedCustomer);
      const items = selectedItems.map(item => {
        const product = products.find(p => p.id === item.productId)!;
        return {
          productId: product.id,
          productName: product.name,
          category: product.category,
          quantity: item.quantity,
          unitPrice: product.price
        };
      });
      const total = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);

      await addDoc(collection(db, 'orders'), {
        customerId: selectedCustomer,
        customerName: customer?.name,
        customerEmail: customer?.email,
        orderDate: new Date(),
        totalAmount: total,
        status: 'Pending',
        paymentMethod,
        items,
        createdAt: new Date()
      });

      // Atualizar estoque dos produtos
      for (const item of selectedItems) {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          await updateDoc(doc(db, 'products', item.productId), {
            stock: Math.max(0, product.stock - item.quantity),
            totalSold: (product as any).totalSold ? (product as any).totalSold + item.quantity : item.quantity
          });
        }
      }

      showToast('success', 'Pedido criado!', `Pedido no valor de ${formatCurrency(total)} criado com sucesso.`);
      setShowModal(false);
      setSelectedCustomer('');
      setSelectedItems([]);
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao criar pedido');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      showToast('success', 'Status atualizado');
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao atualizar');
    }
  };

  const addItem = () => {
    setSelectedItems([...selectedItems, { productId: '', quantity: 1 }]);
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...selectedItems];
    (newItems[index] as any)[field] = value;
    setSelectedItems(newItems);
  };

  const removeItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return selectedItems.reduce((sum, item) => {
      const product = products.find(p => p.id === item.productId);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
  };

  const filteredOrders = orders.filter(o => {
    const matchSearch = o.customerName?.toLowerCase().includes(search.toLowerCase()) || o.id.includes(search);
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Completed: 'bg-green-100 text-green-800',
      Pending: 'bg-yellow-100 text-yellow-800',
      Shipped: 'bg-blue-100 text-blue-800',
      Cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = { Completed: 'Concluído', Pending: 'Pendente', Shipped: 'Enviado', Cancelled: 'Cancelado' };
    return labels[status] || status;
  };

  return (
    <Sidebar>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingCart className="w-7 h-7 text-purple-600" /> Pedidos
            </h1>
            <p className="text-gray-500">{orders.length} pedidos no total</p>
          </div>
          <Button onClick={() => { setShowModal(true); setSelectedItems([{ productId: '', quantity: 1 }]); }} icon={<Plus className="w-5 h-5" />}>
            Novo Pedido
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-sm text-gray-500">Total</p><p className="text-2xl font-bold">{stats.total}</p></div>
          <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-sm text-gray-500">Concluídos</p><p className="text-2xl font-bold text-green-600">{stats.completed}</p></div>
          <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-sm text-gray-500">Pendentes</p><p className="text-2xl font-bold text-yellow-600">{stats.pending}</p></div>
          <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-sm text-gray-500">Receita</p><p className="text-2xl font-bold text-purple-600">{formatCurrency(stats.revenue)}</p></div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
          <div className="flex-1"><Input placeholder="Buscar pedidos..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="w-5 h-5" />} /></div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2.5 border rounded-lg">
            <option value="all">Todos Status</option>
            <option value="Pending">Pendentes</option>
            <option value="Shipped">Enviados</option>
            <option value="Completed">Concluídos</option>
            <option value="Cancelled">Cancelados</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {loading ? <TableSkeleton rows={5} cols={6} /> : filteredOrders.length === 0 ? (
            <EmptyState type="orders" action={<Button onClick={() => setShowModal(true)} icon={<Plus className="w-5 h-5" />}>Criar Pedido</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600">Pedido</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600">Cliente</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600">Data</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-600">Itens</th>
                    <th className="text-right py-4 px-6 font-semibold text-gray-600">Total</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-600">Status</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-600">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="border-b hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <p className="font-medium text-gray-800">#{order.id.slice(0, 8)}</p>
                        <p className="text-xs text-gray-500">{order.paymentMethod}</p>
                      </td>
                      <td className="py-4 px-6">
                        <p className="font-medium">{order.customerName || 'Cliente'}</p>
                        <p className="text-xs text-gray-500">{order.customerEmail}</p>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-600">{formatDateTime(order.orderDate)}</td>
                      <td className="py-4 px-6 text-center"><span className="bg-gray-100 px-2 py-1 rounded-full text-sm">{order.items?.length || 0}</span></td>
                      <td className="py-4 px-6 text-right font-bold text-green-600">{formatCurrency(order.totalAmount)}</td>
                      <td className="py-4 px-6 text-center">
                        <select value={order.status} onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className={`text-xs px-3 py-1.5 rounded-full font-medium border-0 cursor-pointer ${getStatusColor(order.status)}`}>
                          <option value="Pending">Pendente</option>
                          <option value="Shipped">Enviado</option>
                          <option value="Completed">Concluído</option>
                          <option value="Cancelled">Cancelado</option>
                        </select>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <button onClick={() => { setSelectedOrder(order); setShowViewModal(true); }} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg">
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Criar Pedido */}
        <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Novo Pedido" size="lg">
          <form onSubmit={handleCreateOrder} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Cliente *</label>
              <select value={selectedCustomer} onChange={(e) => setSelectedCustomer(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg" required>
                <option value="">Selecione um cliente</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name} - {c.email}</option>)}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">Produtos *</label>
                <button type="button" onClick={addItem} className="text-sm text-blue-600 hover:text-blue-700">+ Adicionar item</button>
              </div>
              <div className="space-y-2">
                {selectedItems.map((item, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <select value={item.productId} onChange={(e) => updateItem(index, 'productId', e.target.value)} className="flex-1 px-3 py-2 border rounded-lg text-sm">
                      <option value="">Selecione um produto</option>
                      {products.filter(p => p.stock > 0).map(p => <option key={p.id} value={p.id}>{p.name} - {formatCurrency(p.price)} ({p.stock} un)</option>)}
                    </select>
                    <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)} className="w-20 px-3 py-2 border rounded-lg text-sm" />
                    {selectedItems.length > 1 && <button type="button" onClick={() => removeItem(index)} className="p-2 text-red-600 hover:bg-red-50 rounded"><X className="w-4 h-4" /></button>}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Forma de Pagamento</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-4 py-2.5 border rounded-lg">
                <option>PIX</option>
                <option>Cartão de Crédito</option>
                <option>Cartão de Débito</option>
                <option>Boleto</option>
              </select>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total do Pedido:</span>
                <span className="text-2xl font-bold text-green-600">{formatCurrency(calculateTotal())}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancelar</Button>
              <Button type="submit" loading={saving} className="flex-1">Criar Pedido</Button>
            </div>
          </form>
        </Modal>

        {/* Modal Ver Detalhes */}
        <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title={`Pedido #${selectedOrder?.id.slice(0, 8)}`} size="lg">
          {selectedOrder && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-gray-500">Cliente</p><p className="font-medium">{selectedOrder.customerName}</p></div>
                <div><p className="text-sm text-gray-500">Email</p><p className="font-medium">{selectedOrder.customerEmail}</p></div>
                <div><p className="text-sm text-gray-500">Data</p><p className="font-medium">{formatDateTime(selectedOrder.orderDate)}</p></div>
                <div><p className="text-sm text-gray-500">Pagamento</p><p className="font-medium">{selectedOrder.paymentMethod}</p></div>
              </div>
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Itens do Pedido</h3>
                <div className="space-y-2">
                  {selectedOrder.items?.map((item, i) => (
                    <div key={i} className="flex justify-between items-center py-2 border-b">
                      <div><p className="font-medium">{item.productName}</p><p className="text-sm text-gray-500">{item.quantity}x {formatCurrency(item.unitPrice)}</p></div>
                      <p className="font-medium">{formatCurrency(item.quantity * item.unitPrice)}</p>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center pt-4 mt-4 border-t">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-2xl font-bold text-green-600">{formatCurrency(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </Sidebar>
  );
}

import ProtectedRoute from '@/components/ProtectedRoute';

export default function PedidosPage() {
  return (
    <ProtectedRoute>
      <PedidosPageContent />
    </ProtectedRoute>
  );
}
