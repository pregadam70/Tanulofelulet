import { useState } from 'react';
import { Calendar, Clock, CheckCircle2, Layers, TrendingUp, BookOpen, ListTodo, Plus, Trash2, CheckSquare, Square } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { Subject, Topic, Flashcard, StudySession, DailyTask } from '../types/study';

export default function Dashboard() {
  const [subjects] = useLocalStorage<Subject[]>('study_subjects', []);
  const [topics] = useLocalStorage<Topic[]>('study_topics', []);
  const [cards] = useLocalStorage<Flashcard[]>('study_flashcards', []);
  const [sessions] = useLocalStorage<StudySession[]>('study_sessions', []);
  const [tasks, setTasks] = useLocalStorage<DailyTask[]>('study_tasks', []);

  const [newTaskText, setNewTaskText] = useState('');

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const dueCardsCount = cards.filter((c) => c.nextReview <= now.toISOString()).length;
  const masteredTopicsCount = topics.filter((t) => t.status === 'mastered').length;

  const upcomingExams = subjects
    .filter((s) => s.examDate)
    .map((s) => {
      const exam = new Date(s.examDate!);
      const diffTime = exam.getTime() - new Date(todayStr).getTime();
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return { ...s, daysLeft };
    })
    .filter((s) => s.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateKey = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('hu-HU', { weekday: 'short' });
    const mins = sessions
      .filter((s) => s.completedAt.startsWith(dateKey))
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    return { dateKey, dayLabel, mins };
  });

  const maxDailyMins = Math.max(...last7Days.map((d) => d.mins), 60);

  // Napi teendők kezelése
  const todayTasks = tasks.filter((t) => t.date === todayStr);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    setTasks([
      { id: crypto.randomUUID(), text: newTaskText.trim(), completed: false, date: todayStr },
      ...tasks,
    ]);
    setNewTaskText('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Áttekintés</h1>
        <p className="text-sm text-slate-400">Vizsgaidőszaki felkészülésed és napi ütemterved</p>
      </div>

      {/* 4 Mérőszám */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Összes tanult idő</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalHours} óra</div>
          <div className="text-xs text-slate-500 mt-1">{totalMinutes} perc fókusz</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Vizsgakész tételek</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {masteredTopicsCount} <span className="text-sm font-normal text-slate-500">/ {topics.length}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {topics.length > 0 ? Math.round((masteredTopicsCount / topics.length) * 100) : 0}%-os készültség
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Esedékes kártyák</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">{dueCardsCount} db</div>
          <div className="text-xs text-slate-500 mt-1">Összesen {cards.length} kártyából</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Következő vizsga</span>
            <Calendar className="w-4 h-4 text-rose-400" />
          </div>
          {upcomingExams.length > 0 ? (
            <>
              <div className="text-2xl font-bold text-white">
                {upcomingExams[0].daysLeft === 0 ? 'Ma!' : `${upcomingExams[0].daysLeft} nap`}
              </div>
              <div className="text-xs text-slate-400 truncate mt-1">{upcomingExams[0].name}</div>
            </>
          ) : (
            <>
              <div className="text-2xl font-bold text-slate-500">-</div>
              <div className="text-xs text-slate-500 mt-1">Nincs megadott dátum</div>
            </>
          )}
        </div>
      </div>

      {/* Tantárgyi haladás + Heti grafikon */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-5">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-400" /> Tantárgyi készültség & Napi tempó
          </h2>

          {subjects.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Vegyél fel tantárgyakat a Tantárgyak menüpontban, hogy itt lásd a haladásodat.
            </p>
          ) : (
            <div className="space-y-4">
              {subjects.map((sub) => {
                const subTopics = topics.filter((t) => t.subjectId === sub.id);
                const mastered = subTopics.filter((t) => t.status === 'mastered').length;
                const inProgress = subTopics.filter((t) => t.status === 'in_progress').length;
                const remainingTopics = subTopics.length - mastered;

                const progressPercent =
                  subTopics.length > 0
                    ? Math.round(((mastered + inProgress * 0.5) / subTopics.length) * 100)
                    : 0;

                const subMinutes = sessions
                  .filter((s) => s.subjectId === sub.id)
                  .reduce((acc, s) => acc + s.durationMinutes, 0);

                // Napi ajánlott tempó számítása vizsgáig
                let dailyPaceText = '';
                if (sub.examDate && remainingTopics > 0) {
                  const daysLeft = Math.ceil(
                    (new Date(sub.examDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24)
                  );
                  if (daysLeft > 0) {
                    const perDay = (remainingTopics / daysLeft).toFixed(1);
                    dailyPaceText = ` • Napi ${perDay} tétel kell`;
                  }
                }

                return (
                  <div key={sub.id} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                        <span className="font-medium text-slate-200">{sub.name}</span>
                        <span className="text-xs text-indigo-400">{dailyPaceText}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span>{subMinutes} perc</span>
                        <span className="font-semibold text-white">{progressPercent}%</span>
                      </div>
                    </div>

                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${progressPercent}%`, backgroundColor: sub.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between space-y-6">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> Elmúlt 7 nap
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Napi fókuszidő (percben)</p>
          </div>

          <div className="flex items-end justify-between gap-2 h-40 pt-4">
            {last7Days.map((day) => {
              const heightPercent = Math.max(6, Math.round((day.mins / maxDailyMins) * 100));
              return (
                <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] text-slate-400 font-mono">
                    {day.mins > 0 ? day.mins : ''}
                  </span>
                  <div className="w-full bg-slate-800/50 rounded-t-lg h-full flex items-end">
                    <div
                      className="w-full bg-indigo-500 rounded-t-lg transition-all duration-500"
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-400 capitalize">{day.dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Napi teendők listája */}
      <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <ListTodo className="w-4 h-4 text-amber-400" /> Mai teendők & Célok
          </h2>
          <span className="text-xs text-slate-400">
            {todayTasks.filter((t) => t.completed).length} / {todayTasks.length} kész
          </span>
        </div>

        <form onSubmit={handleAddTask} className="flex gap-2">
          <input
            type="text"
            placeholder="Pl. 1-4. tétel kidolgozása, vagy 2 fókuszblokk..."
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            className="flex-1 px-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" /> Hozzáadás
          </button>
        </form>

        <div className="space-y-2">
          {todayTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-3 text-center">Még nincs mai cél felvéve.</p>
          ) : (
            todayTasks.map((task) => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className="group flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  {task.completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span className={`text-sm ${task.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                    {task.text}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteTask(task.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}