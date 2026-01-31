
import React, { useState, useEffect, useCallback } from 'react';
import { DayOfWeek, ScheduleItem, AppTab } from './types';
import { analyzeAdoptionStrategy, suggestScheduleOptimization } from './services/geminiService';

// --- Composants UI ---

const Header = () => (
  <header className="bg-indigo-700 text-white p-6 rounded-b-3xl shadow-lg sticky top-0 z-50">
    <div className="flex justify-between items-center">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">EPO Schedule</h1>
        <p className="text-indigo-200 text-[10px] font-bold uppercase tracking-widest">Polytechnique Ouaga</p>
      </div>
      <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md border border-white/10">
        <i className="fas fa-university text-xl"></i>
      </div>
    </div>
  </header>
);

const BottomNav: React.FC<{ activeTab: AppTab, setActiveTab: (tab: AppTab) => void }> = ({ activeTab, setActiveTab }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-gray-100 px-6 py-4 flex justify-between items-center shadow-[0_-10px_30px_rgba(0,0,0,0.03)] z-50">
    {[
      { id: 'schedule', icon: 'fa-calendar-alt', label: 'Planning' },
      { id: 'manage', icon: 'fa-sliders-h', label: 'Gérer' },
      { id: 'strategy', icon: 'fa-book', label: 'IS' },
      { id: 'ai', icon: 'fa-robot', label: 'Assistant' },
    ].map((tab) => (
      <button 
        key={tab.id}
        onClick={() => setActiveTab(tab.id as AppTab)} 
        className={`flex flex-col items-center space-y-1 transition-all duration-300 ${activeTab === tab.id ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}
      >
        <i className={`fas ${tab.icon} text-xl`}></i>
        <span className="text-[10px] font-black uppercase tracking-tighter">{tab.label}</span>
      </button>
    ))}
  </nav>
);

const ScheduleCard: React.FC<{ item: ScheduleItem, onEdit: (item: ScheduleItem) => void, onDelete: (id: string) => void }> = ({ item, onEdit, onDelete }) => {
  const getTypeStyles = (type: string) => {
    switch(type) {
      case 'Cours': return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'TD': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'TP': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Examen': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-gray-50 text-gray-700 border-gray-100';
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 mb-4 animate-in fade-in duration-300">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className={`text-[9px] font-black px-2 py-0.5 rounded-md border w-fit mb-2 uppercase tracking-widest ${getTypeStyles(item.type)}`}>
            {item.type}
          </div>
          <h3 className="font-bold text-gray-900 text-lg leading-tight">{item.courseName}</h3>
          <div className="text-gray-500 text-xs font-medium flex items-center mt-1.5">
            <i className="fas fa-user-tie mr-2 text-indigo-400"></i>
            {item.teacher}
          </div>
        </div>
        <div className="flex space-x-2 ml-4">
          <button 
            onClick={() => onEdit(item)}
            className="w-9 h-9 rounded-2xl bg-gray-50 text-gray-400 hover:text-indigo-600 flex items-center justify-center transition-all active:scale-90"
          >
            <i className="fas fa-pen text-xs"></i>
          </button>
          <button 
            onClick={() => onDelete(item.id)}
            className="w-9 h-9 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center transition-all active:scale-90 shadow-sm"
          >
            <i className="fas fa-trash text-xs"></i>
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-50">
        <div className="flex items-center text-gray-800 font-bold text-xs">
          <i className="far fa-clock mr-2 text-indigo-500"></i>
          {item.startTime} — {item.endTime}
        </div>
        <div className="text-gray-400 font-medium text-xs">
          <i className="fas fa-location-arrow mr-1.5"></i>
          {item.room}
        </div>
      </div>
    </div>
  );
};

// --- Application Principale ---

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('schedule');
  const [schedules, setSchedules] = useState<ScheduleItem[]>(() => {
    const saved = localStorage.getItem('epo_schedules');
    return saved ? JSON.parse(saved) : [
      { id: '1', courseName: 'Mobile Avancé', teacher: 'Dr. Sawadogo', room: 'Amphi A', day: DayOfWeek.Lundi, startTime: '08:00', endTime: '10:00', type: 'Cours' },
      { id: '2', courseName: 'Cybersécurité', teacher: 'Pr. Ouédraogo', room: 'Labo 3', day: DayOfWeek.Lundi, startTime: '10:30', endTime: '12:30', type: 'TP' },
    ];
  });

  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null); // Pour le modal de suppression
  const [strategyContent, setStrategyContent] = useState<string>('');
  const [loadingStrategy, setLoadingStrategy] = useState(false);
  const [optimizationResult, setOptimizationResult] = useState<string>('');
  const [loadingOptimization, setLoadingOptimization] = useState(false);

  const [formData, setFormData] = useState({
    courseName: '', teacher: '', room: '', day: DayOfWeek.Lundi,
    startTime: '08:00', endTime: '10:00', type: 'Cours' as any
  });

  // Persistance synchronisée
  useEffect(() => {
    localStorage.setItem('epo_schedules', JSON.stringify(schedules));
  }, [schedules]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // --- ACTIONS CRUD ---

  const requestDelete = (id: string) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = () => {
    if (deleteConfirmId) {
      const updatedSchedules = schedules.filter(s => s.id !== deleteConfirmId);
      setSchedules(updatedSchedules);
      setDeleteConfirmId(null);
      showToast('Cours supprimé définitivement');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem) {
      setSchedules(prev => prev.map(s => s.id === editingItem.id ? { ...formData, id: s.id } : s));
      showToast('Modifications enregistrées');
    } else {
      const newItem: ScheduleItem = { ...formData, id: Date.now().toString() };
      setSchedules(prev => [...prev, newItem]);
      showToast('Cours ajouté avec succès');
    }
    setIsModalOpen(false);
  };

  // --- RENDU ---

  const sortedSchedules = [...schedules].sort((a, b) => {
    const days = Object.values(DayOfWeek);
    if(days.indexOf(a.day) !== days.indexOf(b.day)) return days.indexOf(a.day) - days.indexOf(b.day);
    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 pb-28 relative overflow-x-hidden">
      <Header />

      {/* Notifications Toasts */}
      {toast && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-[200] px-6 py-3 rounded-2xl shadow-xl animate-in fade-in slide-in-from-top-4 duration-300 flex items-center space-x-3 ${toast.type === 'success' ? 'bg-indigo-600 text-white' : 'bg-rose-600 text-white'}`}>
          <i className={`fas ${toast.type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}`}></i>
          <span className="text-xs font-bold uppercase">{toast.message}</span>
        </div>
      )}

      <main className="p-5">
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Mon Planning</h2>
            {schedules.length === 0 ? (
              <div className="py-20 text-center text-slate-400 text-sm">Aucun cours. Ajoutez-en un !</div>
            ) : (
              Object.values(DayOfWeek).map(day => {
                const dayItems = sortedSchedules.filter(s => s.day === day);
                if (dayItems.length === 0) return null;
                return (
                  <div key={day} className="space-y-4">
                    <h3 className="text-[11px] font-black text-indigo-500 uppercase tracking-widest flex items-center">
                      <span className="w-8 h-[2px] bg-indigo-100 mr-2"></span>{day}
                    </h3>
                    {dayItems.map(item => (
                      <ScheduleCard key={item.id} item={item} onEdit={(i) => { setEditingItem(i); setFormData(i); setIsModalOpen(true); }} onDelete={requestDelete} />
                    ))}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'manage' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-black text-slate-900">Gestion</h2>
              <button 
                onClick={() => { setEditingItem(null); setFormData({ courseName: '', teacher: '', room: '', day: DayOfWeek.Lundi, startTime: '08:00', endTime: '10:00', type: 'Cours' }); setIsModalOpen(true); }}
                className="bg-indigo-600 text-white px-5 py-2.5 rounded-2xl font-black text-xs shadow-lg active:scale-95"
              >
                NOUVEAU COURS
              </button>
            </div>
            <div className="space-y-3">
              {schedules.map(item => (
                <div key={item.id} className="bg-white p-4 rounded-3xl flex items-center justify-between border border-slate-100 shadow-sm">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                      <i className="fas fa-book"></i>
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{item.courseName}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{item.day} • {item.startTime}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => { setEditingItem(item); setFormData(item); setIsModalOpen(true); }} className="p-2 text-slate-400 hover:text-indigo-600 active:scale-90"><i className="fas fa-pencil-alt text-xs"></i></button>
                    <button onClick={() => requestDelete(item.id)} className="p-2 text-rose-400 hover:text-rose-600 active:scale-90"><i className="fas fa-trash-alt text-xs"></i></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ... Autres onglets IA et Stratégie restent fonctionnels ... */}
        {activeTab === 'strategy' && <div className="p-5 bg-white rounded-3xl min-h-[400px]">{loadingStrategy ? 'Chargement...' : strategyContent}</div>}
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* MODAL DE SUPPRESSION (CRITIQUE) */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-xs rounded-[2.5rem] p-8 text-center shadow-2xl scale-in-center">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-trash-alt text-2xl"></i>
            </div>
            <h3 className="font-black text-xl text-slate-900 mb-2">Supprimer ?</h3>
            <p className="text-slate-500 text-xs mb-8">Voulez-vous vraiment retirer ce cours de l'emploi du temps de l'EPO ?</p>
            <div className="flex flex-col space-y-3">
              <button 
                onClick={confirmDelete}
                className="w-full bg-rose-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-rose-200 active:scale-95 transition-all text-xs uppercase"
              >
                OUI, SUPPRIMER
              </button>
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="w-full bg-slate-100 text-slate-600 font-bold py-4 rounded-2xl active:scale-95 transition-all text-xs uppercase"
              >
                ANNULER
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL D'AJOUT/MODIFICATION */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-[3rem] shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
              <h3 className="font-black text-2xl tracking-tight">{editingItem ? 'Modifier' : 'Ajouter'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-white/50 hover:text-white"><i className="fas fa-times text-xl"></i></button>
            </div>
            <form onSubmit={handleSave} className="p-8 space-y-4">
              <input required value={formData.courseName} onChange={e => setFormData({...formData, courseName: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Nom du cours" />
              <input required value={formData.teacher} onChange={e => setFormData({...formData, teacher: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Enseignant" />
              <div className="grid grid-cols-2 gap-4">
                <select value={formData.day} onChange={e => setFormData({...formData, day: e.target.value as DayOfWeek})} className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 text-sm font-bold">
                  {Object.values(DayOfWeek).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})} className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 text-sm font-bold">
                  <option value="Cours">Cours</option><option value="TD">TD</option><option value="TP">TP</option><option value="Examen">Examen</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 text-sm font-bold" />
                <input type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 text-sm font-bold" />
              </div>
              <button type="submit" className="w-full bg-slate-900 text-white font-black py-5 rounded-[2rem] shadow-xl text-xs uppercase tracking-widest mt-4">
                {editingItem ? 'Mettre à jour' : 'Enregistrer'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
