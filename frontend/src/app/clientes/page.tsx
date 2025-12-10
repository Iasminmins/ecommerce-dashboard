'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { Users, Plus, Pencil, Trash2, Search, Eye, Mail, Phone, Calendar, ShoppingCart, DollarSign, UserCheck, UserX } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  totalSpent: number;
  totalOrders: number;
  createdAt: any;
  lastPurchaseAt: any;
}

interface Order {
  id: string;
  customerId: string;
  totalAmount: number;
  status: string;
  orderDate: any;
  items: any[];
}

function ClientesPageContent() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { showToast } = useToast();
  const confirm = useConfirm();
  const { user } = useAuth();
  const companyId = user?.companyId;

  const fetchData = async () => {
    if (!companyId) return;
    try {
      setLoading(true);
      const [customersSnap, ordersSnap] = await Promise.all([
        getDocs(query(collection(db, 'customers'), where('companyId', '==', companyId))),
        getDocs(query(collection(db, 'orders'), where('companyId', '==', companyId)))
      ]);

      const ordersData = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() } as Order));
      setOrders(ordersData);

      // Calcular totais por cliente
      const customerTotals: Record<string, { spent: number; orders: number; lastPurchase: any }> = {};
      ordersData.forEach(order => {
        if (order.status === 'Completed') {
          if (!customerTotals[order.customerId]) {
            customerTotals[order.customerId] = { spent: 0, orders: 0, lastPurchase: null };
          }
          customerTotals[order.customerId].spent += order.totalAmount;
          customerTotals[order.customerId].orders++;
          const orderDate = order.orderDate?.toDate ? order.orderDate.toDate() : new Date(order.orderDate);
          if (!customerTotals[order.customerId].lastPurchase || orderDate > customerTotals[order.customerId].lastPurchase) {
            customerTotals[order.customerId].lastPurchase = orderDate;
          }
        }
      });

      const customersData = customersSnap.docs.map(doc => {
        const d = doc.data();
        const totals = customerTotals[doc.id] || { spent: 0, orders: 0, lastPurchase: null };
        return {
          id: doc.id,
          name: d.name || '',
          email: d.email || '',
          phone: d.phone || '',
          isActive: d.isActive !== false,
          totalSpent: totals.spent,
          totalOrders: totals.orders,
          createdAt: d.createdAt,
          lastPurchaseAt: totals.lastPurchase,
        } as Customer;
      });
      setCustomers(customersData.sort((a, b) => b.totalSpent - a.totalSpent));
    } catch (error) {
      showToast('error', 'Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [companyId]);

  const stats = {
    total: customers.length,
    active: customers.filter(c => c.isActive).length,
    totalSpent: customers.reduce((sum, c) => sum + c.totalSpent, 0),
    avgSpent: customers.length > 0 ? customers.reduce((sum, c) => sum + c.totalSpent, 0) / customers.filter(c => c.totalOrders > 0).length || 0 : 0,
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!formData.email.trim()) newErrors.email = 'Email é obrigatório';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Email inválido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const customerData = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        isActive: true,
        updatedAt: new Date(),
      };

      if (editingCustomer) {
        await updateDoc(doc(db, 'customers', editingCustomer.id), customerData);
        showToast('success', 'Cliente atualizado!');
      } else {
        await addDoc(collection(db, 'customers'), { ...customerData, createdAt: new Date(), companyId });
        showToast('success', 'Cliente cadastrado!');
      }
      handleCloseModal();
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({ name: customer.name, email: customer.email, phone: customer.phone || '' });
    setErrors({});
    setShowModal(true);
  };

  const handleView = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowViewModal(true);
  };

  const handleToggleActive = async (customer: Customer) => {
    try {
      await updateDoc(doc(db, 'customers', customer.id), { isActive: !customer.isActive });
      showToast('success', `Cliente ${customer.isActive ? 'desativado' : 'ativado'}`);
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao atualizar');
    }
  };

  const handleDelete = async (customer: Customer) => {
    const confirmed = await confirm({
      title: 'Excluir cliente',
      message: `Excluir "${customer.name}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      type: 'danger',
    });
    if (confirmed) {
      try {
        await deleteDoc(doc(db, 'customers', customer.id));
        showToast('success', 'Cliente excluído');
        fetchData();
      } catch (error) {
        showToast('error', 'Erro ao excluir');
      }
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCustomer(null);
    setFormData({ name: '', email: '', phone: '' });
    setErrors({});
  };

  const filteredCustomers = customers.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.email.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? c.isActive : !c.isActive);
    return matchSearch && matchStatus;
  });

  const getCustomerOrders = (customerId: string) => orders.filter(o => o.customerId === customerId);

  return (
    <Sidebar>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-7 h-7 text-orange-600" /> Clientes
            </h1>
            <p className="text-gray-500">{customers.length} clientes cadastrados</p>
          </div>
          <Button onClick={() => setShowModal(true)} icon={<Plus className="w-5 h-5" />}>Novo Cliente</Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <div className="flex items-center gap-2 mb-1"><Users className="w-4 h-4 text-blue-500" /><p className="text-xs text-gray-500">Total</p></div>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <div className="flex items-center gap-2 mb-1"><UserCheck className="w-4 h-4 text-green-500" /><p className="text-xs text-gray-500">Ativos</p></div>
            <p className="text-2xl font-bold text-green-600">{stats.active}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <div className="flex items-center gap-2 mb-1"><DollarSign className="w-4 h-4 text-purple-500" /><p className="text-xs text-gray-500">Receita Total</p></div>
            <p className="text-lg font-bold text-purple-600">{formatCurrency(stats.totalSpent)}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <div className="flex items-center gap-2 mb-1"><ShoppingCart className="w-4 h-4 text-orange-500" /><p className="text-xs text-gray-500">Ticket Médio</p></div>
            <p className="text-lg font-bold text-orange-600">{formatCurrency(stats.avgSpent)}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
          <div className="flex-1"><Input placeholder="Buscar clientes..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="w-5 h-5" />} /></div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2.5 border rounded-lg">
            <option value="all">Todos</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {loading ? <TableSkeleton rows={5} cols={6} /> : filteredCustomers.length === 0 ? (
            <EmptyState type="customers" action={<Button onClick={() => setShowModal(true)} icon={<Plus className="w-5 h-5" />}>Adicionar Cliente</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-4 px-4 font-semibold text-gray-600">Cliente</th>
                    <th className="text-left py-4 px-4 font-semibold text-gray-600">Contato</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Pedidos</th>
                    <th className="text-right py-4 px-4 font-semibold text-gray-600">Total Gasto</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Status</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer, index) => (
                    <tr key={customer.id} className="border-b hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${index < 3 ? 'bg-gradient-to-br from-yellow-400 to-orange-500' : 'bg-gradient-to-br from-gray-400 to-gray-500'}`}>
                            {customer.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{customer.name}</p>
                            <p className="text-xs text-gray-500">Cliente desde {formatDate(customer.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-gray-600">{customer.email}</p>
                        <p className="text-xs text-gray-400">{customer.phone || '-'}</p>
                      </td>
                      <td className="py-4 px-4 text-center"><span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full text-sm font-medium">{customer.totalOrders}</span></td>
                      <td className="py-4 px-4 text-right font-bold text-green-600">{formatCurrency(customer.totalSpent)}</td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${customer.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                          {customer.isActive ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                          {customer.isActive ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleView(customer)} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg" title="Ver"><Eye className="w-4 h-4" /></button>
                          <button onClick={() => handleToggleActive(customer)} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg" title="Status">
                            {customer.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>
                          <button onClick={() => handleEdit(customer)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(customer)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Criar/Editar */}
        <Modal isOpen={showModal} onClose={handleCloseModal} title={editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Nome Completo" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} error={errors.name} placeholder="João da Silva" required />
            <Input label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} error={errors.email} placeholder="joao@email.com" required />
            <Input label="Telefone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="(11) 99999-9999" />
            <div className="flex gap-3 pt-4">
              <Button type="button" variant="secondary" onClick={handleCloseModal} className="flex-1">Cancelar</Button>
              <Button type="submit" loading={saving} className="flex-1">{editingCustomer ? 'Salvar' : 'Cadastrar'}</Button>
            </div>
          </form>
        </Modal>

        {/* Modal Ver Detalhes */}
        <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Detalhes do Cliente" size="lg">
          {selectedCustomer && (
            <div className="space-y-6">
              {/* Cabeçalho */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-pink-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                  {selectedCustomer.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-800">{selectedCustomer.name}</h3>
                  <p className="text-gray-500">{selectedCustomer.email}</p>
                  <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium mt-1 ${selectedCustomer.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {selectedCustomer.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              {/* Info de contato */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-gray-400" /><span className="text-sm">{selectedCustomer.email}</span></div>
                <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-gray-400" /><span className="text-sm">{selectedCustomer.phone || '-'}</span></div>
                <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-gray-400" /><span className="text-sm">Desde {formatDate(selectedCustomer.createdAt)}</span></div>
                <div className="flex items-center gap-2"><ShoppingCart className="w-4 h-4 text-gray-400" /><span className="text-sm">Última compra: {selectedCustomer.lastPurchaseAt ? formatDate(selectedCustomer.lastPurchaseAt) : 'Nunca'}</span></div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Pedidos</p>
                  <p className="text-2xl font-bold text-blue-600">{selectedCustomer.totalOrders}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Total Gasto</p>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(selectedCustomer.totalSpent)}</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Ticket Médio</p>
                  <p className="text-xl font-bold text-purple-600">{formatCurrency(selectedCustomer.totalOrders > 0 ? selectedCustomer.totalSpent / selectedCustomer.totalOrders : 0)}</p>
                </div>
              </div>

              {/* Histórico de pedidos */}
              <div>
                <h4 className="font-semibold mb-3">Últimos Pedidos</h4>
                <div className="space-y-2 max-h-48 overflow-auto">
                  {getCustomerOrders(selectedCustomer.id).slice(0, 5).map(order => (
                    <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-sm">#{order.id.slice(0, 8)}</p>
                        <p className="text-xs text-gray-500">{formatDate(order.orderDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600">{formatCurrency(order.totalAmount)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${order.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                          {order.status === 'Completed' ? 'Concluído' : order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {getCustomerOrders(selectedCustomer.id).length === 0 && (
                    <p className="text-center text-gray-500 py-4">Nenhum pedido encontrado</p>
                  )}
                </div>
              </div>

              <Button variant="secondary" onClick={() => setShowViewModal(false)} className="w-full">Fechar</Button>
            </div>
          )}
        </Modal>
      </div>
    </Sidebar>
  );
}

import ProtectedRoute from '@/components/ProtectedRoute';

export default function ClientesPage() {
  return (
    <ProtectedRoute>
      <ClientesPageContent />
    </ProtectedRoute>
  );
}
