import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, CheckCircle, Coffee, Brain, Volume2, VolumeX } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { Subject, StudySession } from '../types/study';

const PRESETS = [25, 45, 60];

// Beépített kellemes hangjelzés külső fájl nélkül
function playAlarmSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 akkord
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.5);
    });
  } catch {
    // Ha a böngésző blokkolja az audio contextet
  }
}

export default function Fokusz() {
  const [subjects] = useLocalStorage<Subject[]>('study_subjects', []);
  const [sessions, setSessions] = useLocalStorage<StudySession[]>('study_sessions', []);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id ?? '');
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [focusMinutes, setFocusMinutes] = useState<number>(45);
  const [secondsLeft, setSecondsLeft] = useState<number>(45 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (soundEnabled) playAlarmSound();
          if (mode === 'focus' && selectedSubjectId) {
            saveSession(focusMinutes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, mode, focusMinutes, selectedSubjectId, soundEnabled]);

  const saveSession = (minutes: number) => {
    if (!selectedSubjectId || minutes <= 0) return;
    const newSession: StudySession = {
      id: crypto.randomUUID(),
      subjectId: selectedSubjectId,
      durationMinutes: minutes,
      completedAt: new Date().toISOString(),
    };
    setSessions([newSession, ...sessions]);
  };

  const handleModeSwitch = (newMode: 'focus' | 'break') => {
    setIsRunning(false);
    setMode(newMode);
    setSecondsLeft(newMode === 'focus' ? focusMinutes * 60 : 5 * 60);
  };

  const handlePresetChange = (mins: number) => {
    setIsRunning(false);
    setMode('focus');
    setFocusMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(mode === 'focus' ? focusMinutes * 60 : 5 * 60);
  };

  const handleFinishEarly = () => {
    const elapsedMinutes = Math.floor((focusMinutes * 60 - secondsLeft) / 60);
    if (mode === 'focus' && elapsedMinutes >= 1 && selectedSubjectId) {
      saveSession(elapsedMinutes);
    }
    handleReset();
  };

  const mins = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const secs = (secondsLeft % 60).toString().padStart(2, '0');

  const todayStr = new Date().toISOString().split('T')[0];
  const todayMinutes = sessions
    .filter((s) => s.completedAt.startsWith(todayStr))
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Fókusz Időzítő</h1>
          <p className="text-sm text-slate-400">Mérd a tiszta tanulási idődet tantárgyakra bontva</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playAlarmSound();
            }}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            title={soundEnabled ? 'Hangjelzés bekapcsolva' : 'Hangjelzés némítva'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-indigo-400" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <div className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-right">
            <div className="text-xs text-slate-400">Mai fókusz</div>
            <div className="text-lg font-bold text-indigo-400">{todayMinutes} perc</div>
          </div>
        </div>
      </div>

      <div className="p-8 rounded-3xl bg-slate-900/60 border border-slate-800 flex flex-col items-center space-y-6">
        <div className="flex gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            onClick={() => handleModeSwitch('focus')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              mode === 'focus' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-4 h-4" /> Tanulás
          </button>
          <button
            onClick={() => handleModeSwitch('break')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              mode === 'break' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Coffee className="w-4 h-4" /> Szünet (5p)
          </button>
        </div>

        {mode === 'focus' && (
          <div className="w-full max-w-xs">
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {subjects.length === 0 && <option value="">Nincs még tantárgy felvéve</option>}
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="text-7xl font-bold tracking-tight text-white font-mono py-4">
          {mins}:{secs}
        </div>

        {mode === 'focus' && (
          <div className="flex gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                onClick={() => handlePresetChange(preset)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  focusMinutes === preset
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {preset} perc
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors"
          >
            {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {isRunning ? 'Szünet' : 'Indítás'}
          </button>

          <button
            onClick={handleReset}
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Visszaállítás"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {mode === 'focus' && secondsLeft < focusMinutes * 60 && (
            <button
              onClick={handleFinishEarly}
              className="flex items-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-sm font-medium transition-colors"
              title="Eddigi idő mentése"
            >
              <CheckCircle className="w-4 h-4" /> Mentés most
            </button>
          )}
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-400">Legutóbbi fókuszblokkok</h3>
          <div className="space-y-2">
            {sessions.slice(0, 5).map((session) => {
              const sub = subjects.find((s) => s.id === session.subjectId);
              return (
                <div
                  key={session.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/40 border border-slate-800/80 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: sub?.color ?? '#64748b' }}
                    />
                    <span className="text-slate-200 font-medium">{sub?.name ?? 'Törölt tantárgy'}</span>
                  </div>
                  <span className="text-slate-400 font-mono">{session.durationMinutes} perc</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}