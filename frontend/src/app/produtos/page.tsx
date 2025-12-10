'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { Package, Plus, Pencil, Trash2, Search, Eye, ToggleLeft, ToggleRight, AlertTriangle, CheckCircle, ShoppingCart, Zap, TrendingUp, DollarSign, Archive } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/utils';

interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  status: 'active' | 'inactive' | 'out_of_stock';
  totalSold: number;
  imageUrl: string;
  createdAt: any;
}

interface Customer {
  id: string;
  name: string;
  email: string;
}

const CATEGORIES = [
  { value: 'Eletrônicos', label: 'Eletrônicos' },
  { value: 'Computadores', label: 'Computadores' },
  { value: 'Tablets', label: 'Tablets' },
  { value: 'Acessórios', label: 'Acessórios' },
  { value: 'Wearables', label: 'Wearables' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'out_of_stock', label: 'Sem Estoque' },
];

function ProdutosPageContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showQuickSaleModal, setShowQuickSaleModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '', description: '', category: 'Eletrônicos', price: '', stock: '', status: 'active', imageUrl: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Quick Sale Form
  const [saleCustomer, setSaleCustomer] = useState('');
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [salePayment, setSalePayment] = useState('PIX');
  
  const { showToast } = useToast();
  const confirm = useConfirm();
  const { user } = useAuth();
  const companyId = user?.companyId;

  // Stats
  const stats = {
    total: products.length,
    active: products.filter(p => p.status === 'active').length,
    outOfStock: products.filter(p => p.stock === 0 || p.status === 'out_of_stock').length,
    totalValue: products.reduce((sum, p) => sum + (p.price * p.stock), 0),
    totalSold: products.reduce((sum, p) => sum + (p.totalSold || 0), 0),
    totalRevenue: products.reduce((sum, p) => sum + ((p.totalSold || 0) * p.price), 0),
  };

  const fetchData = async () => {
    if (!companyId) return;
    try {
      setLoading(true);
      const [productsSnap, customersSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), where('companyId', '==', companyId))),
        getDocs(query(collection(db, 'customers'), where('companyId', '==', companyId)))
      ]);
      
      const productsData = productsSnap.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          name: d.name || '',
          description: d.description || '',
          category: d.category || 'Outros',
          price: d.price || 0,
          stock: d.stock || 0,
          status: d.status || (d.stock === 0 ? 'out_of_stock' : 'active'),
          totalSold: d.totalSold || 0,
          imageUrl: d.imageUrl || '',
          createdAt: d.createdAt,
        } as Product;
      });
      setProducts(productsData.sort((a, b) => a.name.localeCompare(b.name)));
      setCustomers(customersSnap.docs.map(d => ({ id: d.id, ...d.data() } as Customer)));
    } catch (error) {
      showToast('error', 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [companyId]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!formData.price || parseFloat(formData.price) <= 0) newErrors.price = 'Preço inválido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const stock = parseInt(formData.stock) || 0;
      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category,
        price: parseFloat(formData.price),
        stock: stock,
        status: stock === 0 ? 'out_of_stock' : formData.status,
        imageUrl: formData.imageUrl.trim(),
        updatedAt: new Date(),
      };

      if (editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), productData);
        showToast('success', 'Produto atualizado!');
      } else {
        await addDoc(collection(db, 'products'), { ...productData, totalSold: 0, createdAt: new Date(), companyId });
        showToast('success', 'Produto criado!');
      }
      handleCloseModal();
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  // 🚀 VENDA RÁPIDA
  const handleQuickSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !saleCustomer) {
      showToast('error', 'Selecione um cliente');
      return;
    }
    if (saleQuantity > selectedProduct.stock) {
      showToast('error', 'Quantidade maior que o estoque disponível');
      return;
    }

    setSaving(true);
    try {
      const customer = customers.find(c => c.id === saleCustomer);
      const total = selectedProduct.price * saleQuantity;

      // Criar o pedido
      await addDoc(collection(db, 'orders'), {
        customerId: saleCustomer,
        customerName: customer?.name || 'Cliente',
        customerEmail: customer?.email || '',
        orderDate: new Date(),
        totalAmount: total,
        status: 'Completed',
        paymentMethod: salePayment,
        items: [{
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          category: selectedProduct.category,
          quantity: saleQuantity,
          unitPrice: selectedProduct.price
        }],
        createdAt: new Date(),
        companyId
      });

      // Atualizar o produto (estoque e vendidos)
      const newStock = selectedProduct.stock - saleQuantity;
      await updateDoc(doc(db, 'products', selectedProduct.id), {
        stock: newStock,
        totalSold: (selectedProduct.totalSold || 0) + saleQuantity,
        status: newStock === 0 ? 'out_of_stock' : selectedProduct.status
      });

      showToast('success', '🎉 Venda realizada!', `${saleQuantity}x ${selectedProduct.name} vendido por ${formatCurrency(total)}`);
      setShowQuickSaleModal(false);
      setSaleCustomer('');
      setSaleQuantity(1);
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao processar venda');
    } finally {
      setSaving(false);
    }
  };

  const openQuickSale = (product: Product) => {
    if (product.stock === 0) {
      showToast('warning', 'Sem estoque', 'Este produto não possui estoque disponível');
      return;
    }
    setSelectedProduct(product);
    setSaleQuantity(1);
    setSaleCustomer('');
    setShowQuickSaleModal(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: product.price.toString(),
      stock: product.stock.toString(),
      status: product.status,
      imageUrl: product.imageUrl || '',
    });
    setErrors({});
    setShowModal(true);
  };

  const handleView = (product: Product) => {
    setSelectedProduct(product);
    setShowViewModal(true);
  };

  const handleToggleStatus = async (product: Product) => {
    const newStatus = product.status === 'active' ? 'inactive' : 'active';
    try {
      await updateDoc(doc(db, 'products', product.id), { status: newStatus });
      showToast('success', `Produto ${newStatus === 'active' ? 'ativado' : 'desativado'}`);
      fetchData();
    } catch (error) {
      showToast('error', 'Erro ao atualizar status');
    }
  };

  const handleDelete = async (product: Product) => {
    const confirmed = await confirm({
      title: 'Excluir produto',
      message: `Excluir "${product.name}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      type: 'danger',
    });
    if (confirmed) {
      try {
        await deleteDoc(doc(db, 'products', product.id));
        showToast('success', 'Produto excluído');
        fetchData();
      } catch (error) {
        showToast('error', 'Erro ao excluir');
      }
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setFormData({ name: '', description: '', category: 'Eletrônicos', price: '', stock: '', status: 'active', imageUrl: '' });
    setErrors({});
  };

  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === 'all' || p.category === categoryFilter;
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchCategory && matchStatus;
  });

  const getStatusBadge = (status: string, stock: number) => {
    if (stock === 0 || status === 'out_of_stock') return { label: 'Sem Estoque', class: 'bg-red-100 text-red-800', icon: AlertTriangle };
    if (status === 'inactive') return { label: 'Inativo', class: 'bg-gray-100 text-gray-800', icon: Archive };
    return { label: 'Ativo', class: 'bg-green-100 text-green-800', icon: CheckCircle };
  };

  return (
    <Sidebar>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Package className="w-7 h-7 text-blue-600" /> Produtos
            </h1>
            <p className="text-gray-500">{products.length} produtos cadastrados</p>
          </div>
          <Button onClick={() => setShowModal(true)} icon={<Plus className="w-5 h-5" />}>Novo Produto</Button>
        </div>

        {/* Stats Cards - Melhorado */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Package className="w-4 h-4 text-blue-500" />
              <p className="text-xs text-gray-500">Total</p>
            </div>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <p className="text-xs text-gray-500">Ativos</p>
            </div>
            <p className="text-2xl font-bold text-green-600">{stats.active}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <p className="text-xs text-gray-500">Sem Estoque</p>
            </div>
            <p className="text-2xl font-bold text-red-600">{stats.outOfStock}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Archive className="w-4 h-4 text-purple-500" />
              <p className="text-xs text-gray-500">Valor Estoque</p>
            </div>
            <p className="text-lg font-bold text-purple-600">{formatCurrency(stats.totalValue)}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <ShoppingCart className="w-4 h-4 text-orange-500" />
              <p className="text-xs text-gray-500">Vendidos</p>
            </div>
            <p className="text-2xl font-bold text-orange-600">{stats.totalSold}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-emerald-500" />
              <p className="text-xs text-gray-500">Receita Total</p>
            </div>
            <p className="text-lg font-bold text-emerald-600">{formatCurrency(stats.totalRevenue)}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
          <div className="flex-1">
            <Input placeholder="Buscar produtos..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="w-5 h-5" />} />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500">
            <option value="all">Todas Categorias</option>
            {CATEGORIES.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500">
            <option value="all">Todos Status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
            <option value="out_of_stock">Sem Estoque</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {loading ? <TableSkeleton rows={5} cols={7} /> : filteredProducts.length === 0 ? (
            <EmptyState type="products" action={<Button onClick={() => setShowModal(true)} icon={<Plus className="w-5 h-5" />}>Adicionar Produto</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-4 px-4 font-semibold text-gray-600">Produto</th>
                    <th className="text-left py-4 px-4 font-semibold text-gray-600">Categoria</th>
                    <th className="text-right py-4 px-4 font-semibold text-gray-600">Preço</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Estoque</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Vendidos</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Status</th>
                    <th className="text-center py-4 px-4 font-semibold text-gray-600">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const statusBadge = getStatusBadge(product.status, product.stock);
                    const StatusIcon = statusBadge.icon;
                    return (
                      <tr key={product.id} className="border-b hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                              <Package className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-800">{product.name}</p>
                              {product.description && <p className="text-xs text-gray-500 truncate max-w-[200px]">{product.description}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium">{product.category}</span>
                        </td>
                        <td className="py-4 px-4 text-right font-semibold text-green-600">{formatCurrency(product.price)}</td>
                        <td className="py-4 px-4 text-center">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${product.stock === 0 ? 'bg-red-100 text-red-800' : product.stock <= 10 ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                            {product.stock} un
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <TrendingUp className="w-4 h-4 text-purple-500" />
                            <span className="font-medium text-purple-600">{product.totalSold || 0}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${statusBadge.class}`}>
                            <StatusIcon className="w-3 h-3" /> {statusBadge.label}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-center gap-1">
                            {/* Botão de Venda Rápida */}
                            <button 
                              onClick={() => openQuickSale(product)} 
                              className={`p-2 rounded-lg transition-colors ${product.stock > 0 ? 'text-emerald-600 hover:bg-emerald-50' : 'text-gray-300 cursor-not-allowed'}`}
                              title={product.stock > 0 ? 'Venda Rápida' : 'Sem estoque'}
                              disabled={product.stock === 0}
                            >
                              <Zap className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleView(product)} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg" title="Ver detalhes"><Eye className="w-4 h-4" /></button>
                            <button onClick={() => handleToggleStatus(product)} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg" title="Alternar status">
                              {product.status === 'active' ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                            </button>
                            <button onClick={() => handleEdit(product)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete(product)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Criar/Editar Produto */}
        <Modal isOpen={showModal} onClose={handleCloseModal} title={editingProduct ? 'Editar Produto' : 'Novo Produto'} size="lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Nome do Produto" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} error={errors.name} placeholder="Ex: iPhone 15 Pro" required />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Descrição</label>
              <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" rows={2} placeholder="Descrição do produto..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Categoria" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} options={CATEGORIES} required />
              <Select label="Status" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} options={STATUS_OPTIONS} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Preço (R$)" type="number" step="0.01" min="0" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} error={errors.price} placeholder="0,00" required />
              <Input label="Estoque" type="number" min="0" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} placeholder="0" />
            </div>
            <Input label="URL da Imagem (opcional)" value={formData.imageUrl} onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })} placeholder="https://..." />
            <div className="flex gap-3 pt-4">
              <Button type="button" variant="secondary" onClick={handleCloseModal} className="flex-1">Cancelar</Button>
              <Button type="submit" loading={saving} className="flex-1">{editingProduct ? 'Salvar' : 'Adicionar'}</Button>
            </div>
          </form>
        </Modal>

        {/* Modal Visualização */}
        <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Detalhes do Produto" size="lg">
          {selectedProduct && (
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center">
                  <Package className="w-10 h-10 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-800">{selectedProduct.name}</h3>
                  <p className="text-gray-500">{selectedProduct.category}</p>
                  <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium mt-2 ${getStatusBadge(selectedProduct.status, selectedProduct.stock).class}`}>
                    {getStatusBadge(selectedProduct.status, selectedProduct.stock).label}
                  </span>
                </div>
              </div>
              {selectedProduct.description && <p className="text-gray-600 bg-gray-50 p-4 rounded-lg">{selectedProduct.description}</p>}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Preço</p>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(selectedProduct.price)}</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Estoque</p>
                  <p className="text-xl font-bold text-blue-600">{selectedProduct.stock} un</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Vendidos</p>
                  <p className="text-xl font-bold text-purple-600">{selectedProduct.totalSold || 0}</p>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-500">Receita</p>
                  <p className="text-xl font-bold text-orange-600">{formatCurrency((selectedProduct.totalSold || 0) * selectedProduct.price)}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setShowViewModal(false)} className="flex-1">Fechar</Button>
                <Button onClick={() => { setShowViewModal(false); openQuickSale(selectedProduct); }} icon={<Zap className="w-4 h-4" />} className="flex-1" disabled={selectedProduct.stock === 0}>
                  Venda Rápida
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* ⚡ Modal Venda Rápida */}
        <Modal isOpen={showQuickSaleModal} onClose={() => setShowQuickSaleModal(false)} title="⚡ Venda Rápida" size="md">
          {selectedProduct && (
            <form onSubmit={handleQuickSale} className="space-y-4">
              {/* Produto selecionado */}
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white rounded-lg flex items-center justify-center shadow-sm">
                    <Package className="w-7 h-7 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800">{selectedProduct.name}</h3>
                    <p className="text-sm text-gray-500">{selectedProduct.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(selectedProduct.price)}</p>
                    <p className="text-xs text-gray-500">{selectedProduct.stock} em estoque</p>
                  </div>
                </div>
              </div>

              {/* Cliente */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Cliente *</label>
                <select value={saleCustomer} onChange={(e) => setSaleCustomer(e.target.value)} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" required>
                  <option value="">Selecione um cliente</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} - {c.email}</option>)}
                </select>
              </div>

              {/* Quantidade */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Quantidade</label>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setSaleQuantity(Math.max(1, saleQuantity - 1))} className="w-10 h-10 bg-gray-100 rounded-lg hover:bg-gray-200 font-bold text-xl">-</button>
                  <input type="number" value={saleQuantity} onChange={(e) => setSaleQuantity(Math.min(selectedProduct.stock, Math.max(1, parseInt(e.target.value) || 1)))} min="1" max={selectedProduct.stock} className="flex-1 text-center text-xl font-bold border rounded-lg py-2" />
                  <button type="button" onClick={() => setSaleQuantity(Math.min(selectedProduct.stock, saleQuantity + 1))} className="w-10 h-10 bg-gray-100 rounded-lg hover:bg-gray-200 font-bold text-xl">+</button>
                </div>
              </div>

              {/* Pagamento */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Forma de Pagamento</label>
                <div className="grid grid-cols-2 gap-2">
                  {['PIX', 'Cartão de Crédito', 'Cartão de Débito', 'Boleto'].map(method => (
                    <button key={method} type="button" onClick={() => setSalePayment(method)}
                      className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${salePayment === method ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-gray-300'}`}>
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-500">Total da Venda</p>
                    <p className="text-xs text-gray-400">{saleQuantity}x {formatCurrency(selectedProduct.price)}</p>
                  </div>
                  <p className="text-3xl font-bold text-green-600">{formatCurrency(selectedProduct.price * saleQuantity)}</p>
                </div>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={() => setShowQuickSaleModal(false)} className="flex-1">Cancelar</Button>
                <Button type="submit" loading={saving} icon={<Zap className="w-4 h-4" />} className="flex-1 !bg-gradient-to-r !from-emerald-500 !to-green-600">
                  Confirmar Venda
                </Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    </Sidebar>
  );
}

import ProtectedRoute from '@/components/ProtectedRoute';

export default function ProdutosPage() {
  return (
    <ProtectedRoute>
      <ProdutosPageContent />
    </ProtectedRoute>
  );
}
