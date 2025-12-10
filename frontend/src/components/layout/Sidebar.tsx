'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard, Package, Users, ShoppingCart, BarChart3, Settings, Menu,
  ChevronLeft, Moon, Sun, Search, Bell, LogOut, Shield, UserCog
} from 'lucide-react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
  { icon: Package, label: 'Produtos', href: '/produtos' },
  { icon: Users, label: 'Clientes', href: '/clientes' },
  { icon: ShoppingCart, label: 'Pedidos', href: '/pedidos' },
  { icon: BarChart3, label: 'Relatórios', href: '/relatorios' },
  { icon: Settings, label: 'Configurações', href: '/admin' },
];

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  manager: 'Gerente',
  seller: 'Vendedor',
};

const roleColors: Record<string, string> = {
  admin: 'bg-purple-500',
  manager: 'bg-blue-500',
  seller: 'bg-green-500',
};

export default function Sidebar({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isAdmin } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  // Filtrar menu baseado no role
  const filteredMenu = menuItems.filter(item => {
    if (item.href === '/admin' && !isAdmin) return false;
    if (item.href === '/relatorios' && user?.role === 'seller') return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white z-50 transition-all duration-300 flex flex-col
        ${isCollapsed ? 'w-20' : 'w-64'} 
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        
        {/* Logo */}
        <div className={`p-4 border-b border-white/10 flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <ShoppingCart className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden">
              <h1 className="font-bold text-lg truncate">E-Commerce</h1>
              <p className="text-xs text-gray-400">Sistema de Gestão</p>
            </div>
          )}
        </div>

        {/* User Info */}
        {!isCollapsed && user && (
          <div className="p-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${roleColors[user.role] || 'bg-gray-500'}`}>
                {user.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{user.name}</p>
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  {roleLabels[user.role] || user.role}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Menu */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {filteredMenu.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setIsMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${isActive ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' : 'text-gray-300 hover:bg-white/10'} ${isCollapsed ? 'justify-center' : ''}`}>
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && <span className="font-medium">{item.label}</span>}
              </Link>
            );
          })}

          {/* Link para Gerenciar Usuários (só admin) */}
          {isAdmin && (
            <Link href="/usuarios" onClick={() => setIsMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${pathname === '/usuarios' ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' : 'text-gray-300 hover:bg-white/10'} ${isCollapsed ? 'justify-center' : ''}`}>
              <UserCog className="w-5 h-5 flex-shrink-0" />
              {!isCollapsed && <span className="font-medium">Usuários</span>}
            </Link>
          )}
        </nav>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-white/10 space-y-2">
          <button onClick={() => setIsDarkMode(!isDarkMode)}
            className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-gray-300 hover:bg-white/10 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {!isCollapsed && <span>Modo {isDarkMode ? 'Claro' : 'Escuro'}</span>}
          </button>
          
          <button onClick={handleLogout}
            className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
            <LogOut className="w-5 h-5" />
            {!isCollapsed && <span>Sair</span>}
          </button>

          <button onClick={() => setIsCollapsed(!isCollapsed)}
            className={`hidden lg:flex items-center gap-3 w-full px-3 py-2 rounded-lg text-gray-300 hover:bg-white/10 transition-colors ${isCollapsed ? 'justify-center' : ''}`}>
            <ChevronLeft className={`w-5 h-5 transition-transform ${isCollapsed ? 'rotate-180' : ''}`} />
            {!isCollapsed && <span>Recolher</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`transition-all duration-300 ${isCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        {/* Top Bar */}
        <header className="bg-white shadow-sm sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsMobileOpen(true)} className="lg:hidden p-2 hover:bg-gray-100 rounded-lg">
                <Menu className="w-6 h-6" />
              </button>
              <div className="hidden sm:flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-2 w-64">
                <Search className="w-5 h-5 text-gray-400" />
                <input type="text" placeholder="Buscar produtos, clientes..." className="bg-transparent outline-none flex-1 text-sm" />
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button className="relative p-2 hover:bg-gray-100 rounded-lg">
                <Bell className="w-5 h-5 text-gray-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* User Menu */}
              <div className="flex items-center gap-3 pl-3 border-l">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold ${roleColors[user?.role || 'seller']}`}>
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="hidden md:block">
                  <p className="font-medium text-sm text-gray-800">{user?.name || 'Usuário'}</p>
                  <p className="text-xs text-gray-500">{roleLabels[user?.role || 'seller']}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
