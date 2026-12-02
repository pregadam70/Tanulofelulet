import { useState, useRef } from 'react';
import { LayoutDashboard, BookOpen, Layers, Timer, CalendarDays, Download, Upload } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Tantargyak from './pages/Tantargyak';
import Villamkartyak from './pages/Villamkartyak';
import Fokusz from './pages/Fokusz';
import Naptar from './pages/Naptar';

type Page = 'dashboard' | 'naptar' | 'tantargyak' | 'villamkartyak' | 'fokusz';

export default function App() {
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const navItems = [
    { id: 'dashboard', label: 'Áttekintés', shortLabel: 'Főoldal', icon: LayoutDashboard },
    { id: 'naptar', label: 'Naptár', shortLabel: 'Naptár', icon: CalendarDays },
    { id: 'tantargyak', label: 'Tantárgyak', shortLabel: 'Tárgyak', icon: BookOpen },
    { id: 'villamkartyak', label: 'Villámkártyák', shortLabel: 'Kártyák', icon: Layers },
    { id: 'fokusz', label: 'Fókusz', shortLabel: 'Fókusz', icon: Timer },
  ] as const;

  const handleExport = () => {
    const backup = {
      study_subjects: JSON.parse(localStorage.getItem('study_subjects') || '[]'),
      study_topics: JSON.parse(localStorage.getItem('study_topics') || '[]'),
      study_flashcards: JSON.parse(localStorage.getItem('study_flashcards') || '[]'),
      study_sessions: JSON.parse(localStorage.getItem('study_sessions') || '[]'),
      study_tasks: JSON.parse(localStorage.getItem('study_tasks') || '[]'),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tanulofelulet-mentes-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.study_subjects) localStorage.setItem('study_subjects', JSON.stringify(data.study_subjects));
        if (data.study_topics) localStorage.setItem('study_topics', JSON.stringify(data.study_topics));
        if (data.study_flashcards) localStorage.setItem('study_flashcards', JSON.stringify(data.study_flashcards));
        if (data.study_sessions) localStorage.setItem('study_sessions', JSON.stringify(data.study_sessions));
        if (data.study_tasks) localStorage.setItem('study_tasks', JSON.stringify(data.study_tasks));
        window.location.reload();
      } catch {
        alert('Hibás mentési fájl formátum!');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] bg-slate-950 text-slate-100 overflow-hidden">
      {/* MOBIL FELSŐ FEJLÉC */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/80 shrink-0">
        <span className="text-base font-bold tracking-tight text-white">Tanulófelület</span>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300"
            title="Mentés letöltése"
          >
            <Download className="w-3.5 h-3.5" /> Mentés
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300"
            title="Mentés visszatöltése"
          >
            <Upload className="w-3.5 h-3.5" /> Betöltés
          </button>
        </div>
      </header>

      {/* ASZTALI BAL OLDALI MENÜ */}
      <aside className="hidden md:flex w-64 border-r border-slate-800 bg-slate-900/50 p-4 flex-col shrink-0">
        <div className="px-3 py-2 mb-6 text-lg font-bold tracking-tight text-white">
          Tanulófelület
        </div>
        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-800 space-y-1.5">
          <div className="px-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Adatmentés
          </div>
          <button
            onClick={handleExport}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Mentés letöltése (.json)
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" /> Mentés visszatöltése
          </button>
        </div>
      </aside>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImport}
        className="hidden"
      />

      {/* FŐ TARTALOM */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
        {activePage === 'dashboard' && <Dashboard />}
        {activePage === 'naptar' && <Naptar />}
        {activePage === 'tantargyak' && <Tantargyak />}
        {activePage === 'villamkartyak' && <Villamkartyak />}
        {activePage === 'fokusz' && <Fokusz />}
      </main>

      {/* MOBIL ALSÓ NAVIGÁCIÓS SÁV */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900/95 backdrop-blur border-t border-slate-800 flex justify-around py-2 px-1 z-50">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                isActive ? 'text-indigo-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}