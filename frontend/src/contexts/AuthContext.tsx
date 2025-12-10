'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { db } from '@/lib/firebase';
import { collection, doc, getDoc, setDoc, getDocs, query, where } from 'firebase/firestore';

export type UserRole = 'admin' | 'manager' | 'seller';

export interface User {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  password?: string;
  createdAt: any;
  lastLogin: any;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, name: string, role?: UserRole) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isManager: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Chave para salvar sessão no localStorage
const SESSION_KEY = 'ecommerce_user_session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Carregar sessão do localStorage ao iniciar
  useEffect(() => {
    const loadSession = async () => {
      try {
        const savedSession = localStorage.getItem(SESSION_KEY);
        if (savedSession) {
          const userData = JSON.parse(savedSession);
          // Verificar se o usuário ainda existe no banco
          const userDoc = await getDoc(doc(db, 'users', userData.uid));
          if (userDoc.exists()) {
            setUser({ ...userDoc.data() as User, uid: userData.uid });
          } else {
            localStorage.removeItem(SESSION_KEY);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar sessão:', error);
        localStorage.removeItem(SESSION_KEY);
      } finally {
        setLoading(false);
      }
    };
    loadSession();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Buscar usuário pelo email
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email.toLowerCase()));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return { success: false, error: 'Usuário não encontrado' };
      }

      const userDoc = snapshot.docs[0];
      const userData = userDoc.data() as User;

      // Verificar senha (em produção, use hash!)
      if (userData.password !== password) {
        return { success: false, error: 'Senha incorreta' };
      }

      // Atualizar último login
      await setDoc(doc(db, 'users', userDoc.id), { lastLogin: new Date() }, { merge: true });

      const userWithId = { ...userData, uid: userDoc.id };
      setUser(userWithId);
      localStorage.setItem(SESSION_KEY, JSON.stringify({ uid: userDoc.id }));
      
      return { success: true };
    } catch (error) {
      console.error('Erro no login:', error);
      return { success: false, error: 'Erro ao fazer login. Tente novamente.' };
    }
  };

  const register = async (email: string, password: string, name: string, role: UserRole = 'seller') => {
    try {
      // Verificar se email já existe
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email.toLowerCase()));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        return { success: false, error: 'Este email já está em uso' };
      }

      // Criar novo usuário
      const newUserRef = doc(collection(db, 'users'));
      const userData = {
        email: email.toLowerCase(),
        name,
        role,
        password, // Em produção, use hash!
        createdAt: new Date(),
        lastLogin: new Date(),
      };
      
      await setDoc(newUserRef, userData);
      
      const userWithId = { ...userData, uid: newUserRef.id };
      setUser(userWithId);
      localStorage.setItem(SESSION_KEY, JSON.stringify({ uid: newUserRef.id }));
      
      return { success: true };
    } catch (error) {
      console.error('Erro no registro:', error);
      return { success: false, error: 'Erro ao criar conta. Tente novamente.' };
    }
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  };

  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager' || isAdmin;
  const canEdit = true;
  const canDelete = user?.role !== 'seller';

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAdmin, isManager, canEdit, canDelete }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
