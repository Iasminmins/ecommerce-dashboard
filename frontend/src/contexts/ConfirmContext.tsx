'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [resolvePromise, setResolvePromise] = useState<((value: boolean) => void) | null>(null);

  const confirm = (opts: ConfirmOptions): Promise<boolean> => {
    setOptions(opts);
    setIsOpen(true);
    return new Promise(resolve => setResolvePromise(() => resolve));
  };

  const handleConfirm = () => {
    resolvePromise?.(true);
    setIsOpen(false);
  };

  const handleCancel = () => {
    resolvePromise?.(false);
    setIsOpen(false);
  };

  const getButtonStyle = () => {
    switch (options?.type) {
      case 'danger': return 'bg-red-600 hover:bg-red-700';
      case 'warning': return 'bg-yellow-600 hover:bg-yellow-700';
      default: return 'bg-blue-600 hover:bg-blue-700';
    }
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      
      {isOpen && options && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4 animate-fade-in">
          <div className="bg-white rounded-xl w-full max-w-md shadow-2xl animate-scale-in">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className={`p-3 rounded-full ${options.type === 'danger' ? 'bg-red-100' : options.type === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'}`}>
                  <AlertTriangle className={`w-6 h-6 ${options.type === 'danger' ? 'text-red-600' : options.type === 'warning' ? 'text-yellow-600' : 'text-blue-600'}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{options.title}</h3>
                  <p className="text-gray-600">{options.message}</p>
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-4 bg-gray-50 rounded-b-xl">
              <button onClick={handleCancel} className="flex-1 py-2.5 px-4 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-100 transition-colors">
                {options.cancelText || 'Cancelar'}
              </button>
              <button onClick={handleConfirm} className={`flex-1 py-2.5 px-4 rounded-lg text-white font-medium transition-colors ${getButtonStyle()}`}>
                {options.confirmText || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used within ConfirmProvider');
  return context.confirm;
};
