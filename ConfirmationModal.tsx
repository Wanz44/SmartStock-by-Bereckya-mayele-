
import React from 'react';
import { X, AlertTriangle, CheckCircle2, Info, Trash2, LogOut, RotateCcw } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: 'danger' | 'warning' | 'info' | 'success';
  icon?: 'trash' | 'logout' | 'reset' | 'info';
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  type = 'info',
  icon = 'info'
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (icon) {
      case 'trash': return <Trash2 className="w-8 h-8 text-rose-500" />;
      case 'logout': return <LogOut className="w-8 h-8 text-amber-500" />;
      case 'reset': return <RotateCcw className="w-8 h-8 text-rose-600" />;
      default: return <Info className="w-8 h-8 text-blue-500" />;
    }
  };

  const getTypeStyles = () => {
    switch (type) {
      case 'danger': return 'bg-rose-600 hover:bg-rose-700 shadow-rose-200';
      case 'warning': return 'bg-amber-500 hover:bg-amber-600 shadow-amber-200';
      case 'success': return 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200';
      default: return 'bg-[#1a3a22] hover:bg-emerald-900 shadow-emerald-200';
    }
  };

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in no-print">
      <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl p-10 space-y-8 animate-slide-in">
        <div className="flex justify-between items-start">
          <div className="p-4 bg-slate-50 rounded-3xl">
            {getIcon()}
          </div>
          <button onClick={onClose} className="p-2 bg-slate-50 rounded-full hover:bg-slate-200 transition-all">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        
        <div className="space-y-3">
          <h3 className="text-2xl font-header italic uppercase text-slate-900">{title}</h3>
          <p className="text-sm font-medium text-slate-500 leading-relaxed">{message}</p>
        </div>

        <div className="flex gap-4 pt-4">
          <button 
            onClick={onClose}
            className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-200 transition-all"
          >
            {cancelLabel}
          </button>
          <button 
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-5 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl transition-all ${getTypeStyles()}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
