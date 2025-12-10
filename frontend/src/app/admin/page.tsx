'use client';

import { useState } from 'react';
import { Settings, Database, UserPlus, Trash2, RefreshCw, Shield, CheckCircle } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import ProtectedRoute from '@/components/ProtectedRoute';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useToast } from '@/contexts/ToastContext';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { seedFirebase, clearFirebase } from '@/lib/seedData';

const roleLabels: Record<UserRole, string> = {
  admin: 'Administrador',
  manager: 'Gerente',
  seller: 'Vendedor',
};

function AdminContent() {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dados');
  
  // Form criar usuário
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('seller');
  const [creatingUser, setCreatingUser] = useState(false);
  
  const { showToast } = useToast();
  const confirm = useConfirm();
  const { register, isAdmin } = useAuth();

  const handleSeed = async () => {
    const confirmed = await confirm({
      title: 'Criar dados de exemplo',
      message: 'Isso irá adicionar produtos, clientes e pedidos de exemplo. Continuar?',
      confirmText: 'Criar Dados',
      type: 'info',
    });
    if (confirmed) {
      setLoading(true);
      try {
        await seedFirebase();
        showToast('success', 'Dados criados!', 'Produtos, clientes e pedidos foram adicionados.');
      } catch (error) {
        showToast('error', 'Erro ao criar dados');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleClear = async () => {
    const confirmed = await confirm({
      title: 'Limpar todos os dados',
      message: 'ATENÇÃO: Isso irá excluir TODOS os produtos, clientes e pedidos. Esta ação não pode ser desfeita!',
      confirmText: 'Limpar Tudo',
      type: 'danger',
    });
    if (confirmed) {
      setLoading(true);
      try {
        await clearFirebase();
        showToast('success', 'Dados removidos', 'Todos os dados foram excluídos.');
      } catch (error) {
        showToast('error', 'Erro ao limpar dados');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !userEmail || !userPassword) {
      showToast('error', 'Preencha todos os campos');
      return;
    }
    setCreatingUser(true);
    try {
      const result = await register(userEmail, userPassword, userName, userRole);
      if (result.success) {
        showToast('success', 'Usuário criado!', `${userName} foi cadastrado como ${roleLabels[userRole]}`);
        setUserName('');
        setUserEmail('');
        setUserPassword('');
        setUserRole('seller');
      } else {
        showToast('error', 'Erro ao criar usuário', result.error);
      }
    } catch (error) {
      showToast('error', 'Erro ao criar usuário');
    } finally {
      setCreatingUser(false);
    }
  };

  return (
    <Sidebar>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Settings className="w-7 h-7 text-gray-600" /> Configurações
          </h1>
          <p className="text-gray-500">Gerencie o sistema e os dados</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="flex border-b">
            <button onClick={() => setActiveTab('dados')}
              className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === 'dados' ? 'text-purple-600 border-b-2 border-purple-600' : 'text-gray-500 hover:text-gray-700'}`}>
              <Database className="w-4 h-4 inline mr-2" /> Gerenciar Dados
            </button>
            {isAdmin && (
              <button onClick={() => setActiveTab('usuarios')}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === 'usuarios' ? 'text-purple-600 border-b-2 border-purple-600' : 'text-gray-500 hover:text-gray-700'}`}>
                <UserPlus className="w-4 h-4 inline mr-2" /> Criar Usuário
              </button>
            )}
          </div>

          <div className="p-6">
            {/* Tab Dados */}
            {activeTab === 'dados' && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Criar dados */}
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
                        <Database className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800">Criar Dados de Exemplo</h3>
                        <p className="text-sm text-gray-500">Popula o banco com dados fictícios</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">
                      Cria 10 produtos, 10 clientes e aproximadamente 100 pedidos para testar o sistema.
                    </p>
                    <Button onClick={handleSeed} loading={loading} icon={<RefreshCw className="w-4 h-4" />} className="w-full">
                      Criar Dados
                    </Button>
                  </div>

                  {/* Limpar dados */}
                  <div className="bg-gradient-to-br from-red-50 to-orange-50 p-6 rounded-xl border border-red-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
                        <Trash2 className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800">Limpar Todos os Dados</h3>
                        <p className="text-sm text-gray-500">Remove tudo do banco de dados</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">
                      ⚠️ Cuidado! Esta ação irá excluir permanentemente todos os produtos, clientes e pedidos.
                    </p>
                    <Button onClick={handleClear} loading={loading} variant="danger" icon={<Trash2 className="w-4 h-4" />} className="w-full">
                      Limpar Tudo
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Usuários */}
            {activeTab === 'usuarios' && isAdmin && (
              <div className="max-w-md mx-auto">
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <UserPlus className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-bold text-gray-800">Criar Novo Usuário</h3>
                  <p className="text-sm text-gray-500">Adicione membros à sua equipe</p>
                </div>

                <form onSubmit={handleCreateUser} className="space-y-4">
                  <Input label="Nome completo" value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="João da Silva" required />
                  <Input label="Email" type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} placeholder="joao@email.com" required />
                  <Input label="Senha" type="password" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} placeholder="Mínimo 6 caracteres" required minLength={6} />
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Função</label>
                    <div className="space-y-2">
                      {(['seller', 'manager', 'admin'] as UserRole[]).map(role => (
                        <button key={role} type="button" onClick={() => setUserRole(role)}
                          className={`w-full p-3 rounded-lg border-2 text-left transition-all flex items-center gap-3 ${userRole === role ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-gray-300'}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${role === 'admin' ? 'bg-purple-500' : role === 'manager' ? 'bg-blue-500' : 'bg-green-500'}`}>
                            <Shield className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{roleLabels[role]}</p>
                            <p className="text-xs text-gray-500">
                              {role === 'admin' && 'Acesso total'}
                              {role === 'manager' && 'Gerenciar vendas'}
                              {role === 'seller' && 'Realizar vendas'}
                            </p>
                          </div>
                          {userRole === role && <CheckCircle className="w-5 h-5 text-purple-500 ml-auto" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button type="submit" loading={creatingUser} className="w-full" icon={<UserPlus className="w-4 h-4" />}>
                    Criar Usuário
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </Sidebar>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute>
      <AdminContent />
    </ProtectedRoute>
  );
}
