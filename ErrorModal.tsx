
import React from 'react';
import { X, AlertTriangle, Info, AlertCircle } from 'lucide-react';

interface ErrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: 'error' | 'warning' | 'info';
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  type = 'error'
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'warning': return <AlertTriangle className="w-10 h-10 text-amber-500" />;
      case 'info': return <Info className="w-10 h-10 text-blue-500" />;
      default: return <AlertCircle className="w-10 h-10 text-rose-500" />;
    }
  };

  const getButtonStyles = () => {
    switch (type) {
      case 'warning': return 'bg-amber-500 hover:bg-amber-600 shadow-amber-200';
      case 'info': return 'bg-blue-600 hover:bg-blue-700 shadow-blue-200';
      default: return 'bg-rose-600 hover:bg-rose-700 shadow-rose-200';
    }
  };

  return (
    <div className="fixed inset-0 z-[4000] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in no-print">
      <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl p-12 space-y-10 animate-slide-in text-center">
        <div className="flex justify-center">
          <div className="p-6 bg-slate-50 rounded-full animate-pulse">
            {getIcon()}
          </div>
        </div>
        
        <div className="space-y-4">
          <h3 className="text-3xl font-header italic uppercase text-slate-900 leading-tight">{title}</h3>
          <p className="text-sm font-bold text-slate-400 leading-relaxed italic">{message}</p>
        </div>

        <button 
          onClick={onClose}
          className={`w-full py-6 text-white rounded-3xl font-black text-[12px] uppercase shadow-2xl transition-all ${getButtonStyles()}`}
        >
          Compris
        </button>
      </div>
    </div>
  );
};
