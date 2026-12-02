import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, CheckSquare, Square, GraduationCap, Calendar as CalendarIcon } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { Subject, DailyTask } from '../types/study';

const DAYS_HU = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
const MONTHS_HU = [
  'Január', 'Február', 'Március', 'Április', 'Május', 'Június',
  'Július', 'Augusztus', 'Szeptember', 'Október', 'November', 'December'
];

export default function Naptar() {
  const [subjects, setSubjects] = useLocalStorage<Subject[]>('study_subjects', []);
  const [tasks, setTasks] = useLocalStorage<DailyTask[]>('study_tasks', []);

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskSubjectId, setNewTaskSubjectId] = useState('');
  const [examSubjectId, setExamSubjectId] = useState('');

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells: (string | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }),
  ];

  const selectedDayExams = subjects.filter((s) => s.examDate === selectedDate);
  const selectedDayTasks = tasks.filter((t) => t.date === selectedDate);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    setTasks([
      {
        id: crypto.randomUUID(),
        text: newTaskText.trim(),
        completed: false,
        date: selectedDate,
        subjectId: newTaskSubjectId || undefined,
      },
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

  const handleAssignExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examSubjectId) return;
    setSubjects(
      subjects.map((s) => (s.id === examSubjectId ? { ...s, examDate: selectedDate } : s))
    );
    setExamSubjectId('');
  };

  const handleRemoveExam = (subjectId: string) => {
    setSubjects(
      subjects.map((s) => (s.id === subjectId ? { ...s, examDate: undefined } : s))
    );
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-5">
      {/* BAL OLDAL: Havi naptár rács */}
      <div className="flex-1 p-4 md:p-6 rounded-3xl bg-slate-900/50 border border-slate-800 space-y-4 md:space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-indigo-400" />
            {year}. {MONTHS_HU[month]}
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelectedDate(todayStr);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300"
            >
              Ma
            </button>
            <button
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 md:gap-2 text-center text-xs font-medium text-slate-500">
          {DAYS_HU.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {calendarCells.map((dateStr, idx) => {
            if (!dateStr) return <div key={`empty-${idx}`} className="h-14 md:h-24 rounded-xl md:rounded-2xl bg-slate-950/20" />;

            const dayNumber = parseInt(dateStr.split('-')[2], 10);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === todayStr;

            const dayExams = subjects.filter((s) => s.examDate === dateStr);
            const dayTasks = tasks.filter((t) => t.date === dateStr);
            const completedCount = dayTasks.filter((t) => t.completed).length;

            return (
              <div
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                className={`h-14 md:h-24 p-1.5 md:p-2 rounded-xl md:rounded-2xl border cursor-pointer flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'bg-indigo-600/20 border-indigo-500'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold w-5 h-5 md:w-6 md:h-6 flex items-center justify-center rounded-full ${
                      isToday ? 'bg-indigo-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    {dayNumber}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="hidden sm:inline text-[10px] text-slate-400 font-mono">
                      {completedCount}/{dayTasks.length}
                    </span>
                  )}
                </div>

                {/* Mobilon színes pöttyök, gépen szöveges címke */}
                <div className="flex md:hidden items-center gap-1 justify-center">
                  {dayExams.map((exam) => (
                    <span
                      key={exam.id}
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: exam.color }}
                    />
                  ))}
                  {dayTasks.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  )}
                </div>

                <div className="hidden md:block space-y-1 overflow-hidden">
                  {dayExams.map((exam) => (
                    <div
                      key={exam.id}
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium truncate text-white"
                      style={{ backgroundColor: exam.color }}
                    >
                      Vizsga: {exam.name}
                    </div>
                  ))}
                  {dayExams.length === 0 && dayTasks.length > 0 && (
                    <div className="text-[10px] text-slate-400 truncate">
                      • {dayTasks[0].text}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* JOBB OLDAL: Kiválasztott nap részletei */}
      <div className="w-full lg:w-96 p-5 md:p-6 rounded-3xl bg-slate-900/60 border border-slate-800 flex flex-col space-y-5">
        <div>
          <div className="text-xs text-indigo-400 font-medium">Kiválasztott nap</div>
          <h2 className="text-xl font-bold text-white mt-0.5">{selectedDate}</h2>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-rose-400" /> Vizsgák ezen a napon
          </h3>

          {selectedDayExams.map((exam) => (
            <div
              key={exam.id}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: exam.color }} />
                <span className="text-sm font-medium text-white">{exam.name}</span>
              </div>
              <button
                onClick={() => handleRemoveExam(exam.id)}
                className="text-xs text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {subjects.length > 0 && (
            <form onSubmit={handleAssignExam} className="flex gap-2">
              <select
                value={examSubjectId}
                onChange={(e) => setExamSubjectId(e.target.value)}
                className="flex-1 px-2.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-300"
              >
                <option value="">Vizsga beírása erre a napra...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-medium"
              >
                Rögzít
              </button>
            </form>
          )}
        </div>

        <div className="flex-1 flex flex-col space-y-3 border-t border-slate-800 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Mit szeretnék aznap csinálni?
          </h3>

          <form onSubmit={handleAddTask} className="space-y-2">
            <input
              type="text"
              placeholder="Pl. 1-5. tétel átnézése..."
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500"
            />
            <div className="flex gap-2">
              <select
                value={newTaskSubjectId}
                onChange={(e) => setNewTaskSubjectId(e.target.value)}
                className="flex-1 px-2.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-400"
              >
                <option value="">Tantárgy nélkül</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="flex items-center gap-1 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Hozzáadás
              </button>
            </div>
          </form>

          <div className="space-y-2 overflow-y-auto flex-1 pt-1">
            {selectedDayTasks.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">Nincs még terv beírva erre a napra.</p>
            ) : (
              selectedDayTasks.map((task) => {
                const sub = subjects.find((s) => s.id === task.subjectId);
                return (
                  <div
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className="group flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5">
                      {task.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className={`text-sm ${task.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                          {task.text}
                        </div>
                        {sub && (
                          <span
                            className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-white"
                            style={{ backgroundColor: sub.color }}
                          >
                            {sub.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTask(task.id);
                      }}
                      className="md:opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}