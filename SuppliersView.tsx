
import React, { useState, useMemo } from 'react';
import { 
  Truck, Plus, Search, Edit3, Trash2, Mail, 
  Phone, Star, Calendar, Filter, X, Save,
  CheckCircle2, AlertCircle, Info, ChevronRight,
  TrendingUp, Activity, BadgeCheck
} from 'lucide-react';
import { Supplier, ModalState, ErrorModalState } from './types';
import { Badge } from './Badge';

interface SuppliersViewProps {
  suppliers: Supplier[];
  setSuppliers: (s: Supplier[]) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  setConfirmModal: (state: ModalState) => void;
  setErrorModal: (state: ErrorModalState) => void;
}

export const SuppliersView = ({ suppliers, setSuppliers, notify, setConfirmModal, setErrorModal }: SuppliersViewProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('Tous');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const [formData, setFormData] = useState<Omit<Supplier, 'id'>>({
    name: '',
    contact: '',
    email: '',
    category: 'Logistique',
    rating: 5,
    leadTimeDays: 3
  });

  const categories = useMemo(() => {
    const cats = new Set(suppliers.map(s => s.category));
    return ['Tous', ...Array.from(cats)];
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           s.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'Tous' || s.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [suppliers, searchTerm, filterCategory]);

  const stats = useMemo(() => {
    const avgRating = suppliers.length ? (suppliers.reduce((acc, s) => acc + s.rating, 0) / suppliers.length).toFixed(1) : 0;
    const topRated = suppliers.filter(s => s.rating >= 4.5).length;
    return { count: suppliers.length, avgRating, topRated };
  }, [suppliers]);

  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData({ name: '', contact: '', email: '', category: 'Logistique', rating: 5, leadTimeDays: 3 });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormData({ ...supplier });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    const supplier = suppliers.find(s => s.id === id);
    setConfirmModal({
      isOpen: true,
      title: "Suppression Fournisseur",
      message: `ALERTE SUPPRESSION : Voulez-vous supprimer définitivement le partenaire "${supplier?.name}" ? Cette action est irréversible.`,
      type: 'danger',
      icon: 'trash',
      onConfirm: () => {
        setSuppliers(suppliers.filter(s => s.id !== id));
        notify(`Fournisseur "${supplier?.name}" supprimé.`, 'error');
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const confirmMsg = editingSupplier 
      ? `MODIFICATION : Voulez-vous enregistrer les nouveaux contacts pour "${formData.name}" ?`
      : `CRÉATION : Ajouter "${formData.name}" à votre carnet de partenaires ?`;

    setConfirmModal({
      isOpen: true,
      title: editingSupplier ? "Modifier Fournisseur" : "Nouveau Fournisseur",
      message: confirmMsg,
      type: 'info',
      onConfirm: () => {
        if (editingSupplier) {
          setSuppliers(suppliers.map(s => s.id === editingSupplier.id ? { ...formData, id: s.id } as Supplier : s));
          notify(`Fiche fournisseur "${formData.name}" mise à jour.`);
        } else {
          const newSupplier: Supplier = { ...formData, id: `SUP-${Date.now()}` };
          setSuppliers([newSupplier, ...suppliers]);
          notify(`Nouveau fournisseur "${formData.name}" enregistré.`);
        }
        setIsModalOpen(false);
      }
    });
  };

  return (
    <div className="space-y-10 animate-fade-in pb-32">
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col justify-between">
             <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Partenaires Référencés</p>
             <h4 className="text-3xl font-black italic tracking-tighter text-slate-900">{stats.count}</h4>
          </div>
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col justify-between">
             <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Satisfaction Moyenne</p>
             <h4 className="text-3xl font-black italic tracking-tighter text-slate-900">{stats.avgRating} / 5</h4>
          </div>
          <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col justify-between">
             <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Élite (Note &gt; 4.5)</p>
             <h4 className="text-3xl font-black italic tracking-tighter text-emerald-600">{stats.topRated}</h4>
          </div>
       </div>

       <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-6 no-print">
          <div className="flex items-center gap-4 flex-1 min-w-[300px]">
             <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                <input type="text" placeholder="Rechercher un fournisseur..." className="w-full bg-slate-50 border border-slate-100 pl-12 pr-4 py-3.5 rounded-2xl text-[11px] font-black uppercase italic outline-none focus:ring-2 focus:ring-[#1a3a22]" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
             </div>
          </div>
          <button onClick={handleOpenAdd} className="flex items-center gap-3 px-8 py-4.5 bg-[#1a3a22] text-white rounded-3xl font-black text-[11px] uppercase shadow-xl hover:bg-emerald-900 transition-all"><Plus className="w-4 h-4" /> Nouveau Fournisseur</button>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredSuppliers.map(s => (
            <div key={s.id} className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all group flex flex-col justify-between">
               <div>
                  <div className="flex justify-between items-start mb-6">
                     <div className="p-4 bg-slate-50 rounded-[1.5rem] text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all"><Truck className="w-6 h-6" /></div>
                     <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleOpenEdit(s)} className="p-2 text-slate-300 hover:text-indigo-600"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(s.id)} className="p-2 text-slate-300 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                     </div>
                  </div>
                  <h4 className="text-2xl font-header italic text-slate-900 uppercase leading-none mb-1">{s.name}</h4>
                  <Badge variant="info">{s.category}</Badge>
               </div>
            </div>
          ))}
       </div>

       {isModalOpen && (
         <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in no-print">
            <form onSubmit={handleSubmit} className="bg-white w-full max-w-xl rounded-[3.5rem] shadow-2xl p-12 space-y-8 overflow-y-auto max-h-[90vh]">
               <h3 className="text-3xl font-header italic uppercase">{editingSupplier ? 'Modifier Fournisseur' : 'Nouveau Partenaire'}</h3>
               <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2 space-y-2">
                     <label className="text-[10px] font-black uppercase text-slate-400">Raison Sociale</label>
                     <input required type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border border-slate-100 p-5 rounded-2xl text-[12px] font-black uppercase italic outline-none" />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase text-slate-400">Email Contact</label>
                     <input required type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full bg-slate-50 border border-slate-100 p-5 rounded-2xl text-[12px] font-bold outline-none" />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase text-slate-400">Téléphone</label>
                     <input required type="text" value={formData.contact} onChange={(e) => setFormData({...formData, contact: e.target.value})} className="w-full bg-slate-50 border border-slate-100 p-5 rounded-2xl text-[12px] font-bold outline-none" />
                  </div>
               </div>
               <button type="submit" className="w-full bg-indigo-600 text-white py-6 rounded-3xl font-black text-[12px] uppercase shadow-xl hover:bg-indigo-800 transition-all flex items-center justify-center gap-3"><Save className="w-5 h-5" /> {editingSupplier ? 'Mettre à jour' : 'Enregistrer le partenaire'}</button>
            </form>
         </div>
       )}
    </div>
  );
};
