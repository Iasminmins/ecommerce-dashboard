'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { UserCog, Plus, Shield, Trash2, Search, Mail, Calendar } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import ProtectedRoute from '@/components/ProtectedRoute';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useAuth, User, UserRole } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/utils';

const roleLabels: Record<UserRole, string> = {
  admin: 'Administrador',
  manager: 'Gerente',
  seller: 'Vendedor',
};

const roleColors: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-800',
  manager: 'bg-blue-100 text-blue-800',
  seller: 'bg-green-100 text-green-800',
};

function UsuariosContent() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [newRole, setNewRole] = useState<UserRole>('seller');
  
  const { showToast } = useToast();
  const confirm = useConfirm();
  const { user: currentUser } = useAuth();

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'users'));
      const data = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User));
      setUsers(data.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
      showToast('error', 'Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleChangeRole = async () => {
    if (!selectedUser) return;
    try {
      await updateDoc(doc(db, 'users', selectedUser.uid), { role: newRole });
      showToast('success', 'Permissão alterada', `${selectedUser.name} agora é ${roleLabels[newRole]}`);
      setShowModal(false);
      fetchUsers();
    } catch (error) {
      showToast('error', 'Erro ao alterar permissão');
    }
  };

  const handleDelete = async (user: User) => {
    if (user.uid === currentUser?.uid) {
      showToast('error', 'Você não pode excluir seu próprio usuário');
      return;
    }
    const confirmed = await confirm({
      title: 'Excluir usuário',
      message: `Excluir "${user.name}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      type: 'danger',
    });
    if (confirmed) {
      try {
        await deleteDoc(doc(db, 'users', user.uid));
        showToast('success', 'Usuário excluído');
        fetchUsers();
      } catch (error) {
        showToast('error', 'Erro ao excluir');
      }
    }
  };

  const openRoleModal = (user: User) => {
    setSelectedUser(user);
    setNewRole(user.role);
    setShowModal(true);
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Sidebar>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <UserCog className="w-7 h-7 text-purple-600" /> Gerenciar Usuários
            </h1>
            <p className="text-gray-500">{users.length} usuários cadastrados</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Administradores</p>
            <p className="text-2xl font-bold text-purple-600">{users.filter(u => u.role === 'admin').length}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Gerentes</p>
            <p className="text-2xl font-bold text-blue-600">{users.filter(u => u.role === 'manager').length}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Vendedores</p>
            <p className="text-2xl font-bold text-green-600">{users.filter(u => u.role === 'seller').length}</p>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white p-4 rounded-xl shadow-sm">
          <Input placeholder="Buscar usuários..." value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="w-5 h-5" />} />
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {loading ? <TableSkeleton rows={5} cols={5} /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600">Usuário</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-600">Email</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-600">Função</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-600">Último Acesso</th>
                    <th className="text-center py-4 px-6 font-semibold text-gray-600">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.uid} className="border-b hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${user.role === 'admin' ? 'bg-purple-500' : user.role === 'manager' ? 'bg-blue-500' : 'bg-green-500'}`}>
                            {user.name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{user.name}</p>
                            {user.uid === currentUser?.uid && <span className="text-xs text-purple-600">(Você)</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-gray-600">{user.email}</td>
                      <td className="py-4 px-6 text-center">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${roleColors[user.role]}`}>
                          <Shield className="w-3 h-3" />
                          {roleLabels[user.role]}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center text-sm text-gray-500">
                        {user.lastLogin ? formatDate(user.lastLogin) : '-'}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openRoleModal(user)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Alterar função">
                            <Shield className="w-4 h-4" />
                          </button>
                          {user.uid !== currentUser?.uid && (
                            <button onClick={() => handleDelete(user)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Excluir">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Alterar Função */}
        <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Alterar Função do Usuário">
          {selectedUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${selectedUser.role === 'admin' ? 'bg-purple-500' : selectedUser.role === 'manager' ? 'bg-blue-500' : 'bg-green-500'}`}>
                  {selectedUser.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium">{selectedUser.name}</p>
                  <p className="text-sm text-gray-500">{selectedUser.email}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Selecione a nova função:</label>
                <div className="space-y-2">
                  {(['seller', 'manager', 'admin'] as UserRole[]).map(role => (
                    <button key={role} type="button" onClick={() => setNewRole(role)}
                      className={`w-full p-4 rounded-lg border-2 text-left transition-all ${newRole === role ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${role === 'admin' ? 'bg-purple-500' : role === 'manager' ? 'bg-blue-500' : 'bg-green-500'}`}>
                          <Shield className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium">{roleLabels[role]}</p>
                          <p className="text-xs text-gray-500">
                            {role === 'admin' && 'Acesso total ao sistema'}
                            {role === 'manager' && 'Gerenciar vendas e relatórios'}
                            {role === 'seller' && 'Realizar vendas'}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancelar</Button>
                <Button onClick={handleChangeRole} className="flex-1">Salvar Alteração</Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </Sidebar>
  );
}

export default function UsuariosPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <UsuariosContent />
    </ProtectedRoute>
  );
}
