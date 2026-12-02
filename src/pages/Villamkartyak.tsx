import { useState } from 'react';
import { Plus, RotateCw, Trash2, Check, X, HelpCircle, Layers, Award } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { Subject, Flashcard } from '../types/study';

interface QuizQuestion {
  card: Flashcard;
  options: string[];
}

export default function Villamkartyak() {
  const [subjects] = useLocalStorage<Subject[]>('study_subjects', []);
  const [cards, setCards] = useLocalStorage<Flashcard[]>('study_flashcards', []);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [isAdding, setIsAdding] = useState(false);

  const [newCardSubjectId, setNewCardSubjectId] = useState<string>(subjects[0]?.id ?? '');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  // Gyakorló mód
  const [practiceMode, setPracticeMode] = useState(false);
  const [practiceAll, setPracticeAll] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Kvíz mód
  const [quizMode, setQuizMode] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  const now = new Date().toISOString();

  const filteredCards = cards.filter((c) =>
    selectedSubjectId === 'all' ? true : c.subjectId === selectedSubjectId
  );

  const dueCards = filteredCards.filter((c) => c.nextReview <= now);
  const activeDeck = practiceAll ? filteredCards : dueCards;

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const targetSubject = newCardSubjectId || subjects[0]?.id;
    if (!front.trim() || !back.trim() || !targetSubject) return;

    const newCard: Flashcard = {
      id: crypto.randomUUID(),
      subjectId: targetSubject,
      front: front.trim(),
      back: back.trim(),
      nextReview: new Date().toISOString(),
      interval: 1,
    };

    setCards([newCard, ...cards]);
    setFront('');
    setBack('');
    setIsAdding(false);
  };

  const handleDeleteCard = (id: string) => {
    setCards(cards.filter((c) => c.id !== id));
  };

  const handleRate = (rating: 'again' | 'hard' | 'easy') => {
    const currentCard = activeDeck[currentIndex];
    if (!currentCard || isTransitioning) return;

    let nextInterval = 1;
    if (rating === 'hard') nextInterval = Math.max(2, Math.round(currentCard.interval * 1.5));
    if (rating === 'easy') nextInterval = Math.max(3, currentCard.interval * 2);

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + (rating === 'again' ? 0 : nextInterval));

    setIsTransitioning(true);
    setIsFlipped(false);

    setTimeout(() => {
      setCards(
        cards.map((c) =>
          c.id === currentCard.id
            ? {
                ...c,
                interval: nextInterval,
                nextReview: rating === 'again' ? new Date().toISOString() : nextDate.toISOString(),
              }
            : c
        )
      );

      if (currentIndex + 1 < activeDeck.length) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setPracticeMode(false);
        setCurrentIndex(0);
      }
      setIsTransitioning(false);
    }, 280);
  };

  const startPractice = (all: boolean) => {
    setPracticeAll(all);
    setCurrentIndex(0);
    setIsFlipped(false);
    setPracticeMode(true);
  };

  const startQuiz = () => {
    if (filteredCards.length < 4) return;
    const shuffled = [...filteredCards].sort(() => Math.random() - 0.5);
    const questions: QuizQuestion[] = shuffled.map((card) => {
      const wrongAnswers = cards
        .filter((c) => c.id !== card.id)
        .map((c) => c.back)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const options = [card.back, ...wrongAnswers].sort(() => Math.random() - 0.5);
      return { card, options };
    });

    setQuizQuestions(questions);
    setQuizIndex(0);
    setQuizScore(0);
    setSelectedOption(null);
    setQuizFinished(false);
    setQuizMode(true);
  };

  const handleQuizAnswer = (option: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(option);
    if (option === quizQuestions[quizIndex].card.back) {
      setQuizScore((s) => s + 1);
    }

    setTimeout(() => {
      if (quizIndex + 1 < quizQuestions.length) {
        setQuizIndex((i) => i + 1);
        setSelectedOption(null);
      } else {
        setQuizFinished(true);
      }
    }, 1000);
  };

  // KVÍZ NÉZET
  if (quizMode && quizQuestions.length > 0) {
    if (quizFinished) {
      const percent = Math.round((quizScore / quizQuestions.length) * 100);
      return (
        <div className="max-w-lg mx-auto text-center p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-6">
          <Award className="w-12 h-12 text-amber-400 mx-auto" />
          <div>
            <h2 className="text-2xl font-bold text-white">Kvíz befejezve!</h2>
            <p className="text-slate-400 text-sm mt-1">
              Eredményed: <strong className="text-white">{quizScore} / {quizQuestions.length}</strong> ({percent}%)
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              onClick={startQuiz}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
            >
              Újra próbálom
            </button>
            <button
              onClick={() => setQuizMode(false)}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
            >
              Vissza a kártyákhoz
            </button>
          </div>
        </div>
      );
    }

    const q = quizQuestions[quizIndex];
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between text-sm text-slate-400">
          <span>
            Kérdés: <strong className="text-white">{quizIndex + 1}</strong> / {quizQuestions.length}
          </span>
          <button onClick={() => setQuizMode(false)} className="hover:text-white">
            Kilépés
          </button>
        </div>

        <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-xs uppercase tracking-wider text-indigo-400 mb-2">Válaszd ki a helyes választ</div>
          <h3 className="text-xl font-semibold text-white">{q.card.front}</h3>
        </div>

        <div className="space-y-3">
          {q.options.map((opt, idx) => {
            const isCorrect = opt === q.card.back;
            const isSelected = opt === selectedOption;
            let style = 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-200';
            if (selectedOption !== null) {
              if (isCorrect) style = 'bg-emerald-500/20 border-emerald-500 text-emerald-300';
              else if (isSelected) style = 'bg-rose-500/20 border-rose-500 text-rose-300';
            }

            return (
              <button
                key={idx}
                onClick={() => handleQuizAnswer(opt)}
                className={`w-full p-4 rounded-xl border text-left text-sm transition-all ${style}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // GYAKORLÓ NÉZET (3D FLIP)
  if (practiceMode && activeDeck.length > 0) {
    const card = activeDeck[currentIndex];
    const subject = subjects.find((s) => s.id === card?.subjectId);

    return (
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-400">
            Kártya: <strong className="text-white">{currentIndex + 1}</strong> / {activeDeck.length}
          </span>
          <button
            onClick={() => setPracticeMode(false)}
            className="text-sm text-slate-400 hover:text-white transition-colors"
          >
            Kilépés a gyakorlásból
          </button>
        </div>

        <div
          onClick={() => !isTransitioning && setIsFlipped(!isFlipped)}
          style={{ perspective: '1200px' }}
          className={`h-80 w-full cursor-pointer select-none transition-all duration-300 ${
            isTransitioning ? 'opacity-0 -translate-x-6 scale-95' : 'opacity-100 translate-x-0 scale-100'
          }`}
        >
          <div
            style={{
              transformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            }}
            className="relative w-full h-full transition-transform duration-500 ease-out"
          >
            <div
              style={{ backfaceVisibility: 'hidden' }}
              className="absolute inset-0 p-8 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 flex flex-col justify-between shadow-xl"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: subject?.color ?? '#6366f1' }} />
                  {subject?.name ?? 'Tantárgy'}
                </span>
                <span className="flex items-center gap-1 text-indigo-400">
                  <RotateCw className="w-3.5 h-3.5" /> Kattints a fordításhoz
                </span>
              </div>
              <div className="my-auto py-6 text-center">
                <div className="text-xs uppercase tracking-wider text-slate-500 mb-3">Kérdés / Fogalom</div>
                <p className="text-xl font-medium text-white whitespace-pre-wrap">{card.front}</p>
              </div>
              <div className="h-4" />
            </div>

            <div
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
              className="absolute inset-0 p-8 rounded-3xl bg-slate-900 border border-indigo-500/60 flex flex-col justify-between shadow-xl shadow-indigo-950/20"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: subject?.color ?? '#6366f1' }} />
                  {subject?.name ?? 'Tantárgy'}
                </span>
                <span className="flex items-center gap-1 text-slate-400">
                  <RotateCw className="w-3.5 h-3.5" /> Visszafordítás
                </span>
              </div>
              <div className="my-auto py-6 text-center">
                <div className="text-xs uppercase tracking-wider text-indigo-400 mb-3">Válasz / Magyarázat</div>
                <p className="text-xl font-medium text-white whitespace-pre-wrap">{card.back}</p>
              </div>
              <div className="h-4" />
            </div>
          </div>
        </div>

        <div className="h-16">
          {isFlipped ? (
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => handleRate('again')}
                className="flex flex-col items-center gap-1 p-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-sm font-medium transition-colors"
              >
                <X className="w-4 h-4" /> Nem ment
              </button>
              <button
                onClick={() => handleRate('hard')}
                className="flex flex-col items-center gap-1 p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-sm font-medium transition-colors"
              >
                <HelpCircle className="w-4 h-4" /> Nehezen (2n)
              </button>
              <button
                onClick={() => handleRate('easy')}
                className="flex flex-col items-center gap-1 p-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-sm font-medium transition-colors"
              >
                <Check className="w-4 h-4" /> Könnyen ({Math.max(3, card.interval * 2)}n)
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsFlipped(true)}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors"
            >
              Válasz mutatása
            </button>
          )}
        </div>
      </div>
    );
  }

  // LISTA ÉS LÉTREHOZÓ NÉZET
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Villámkártyák</h1>
          <p className="text-sm text-slate-400">
            Ma esedékes: <strong className="text-indigo-400">{dueCards.length} db</strong> (összesen {filteredCards.length} kártya)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-900 border border-slate-800 rounded-xl text-slate-200"
          >
            <option value="all">Minden tantárgy</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>

          {filteredCards.length >= 4 && (
            <button
              onClick={startQuiz}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-sm font-medium transition-colors"
            >
              <Award className="w-4 h-4" /> Kvíz indítása
            </button>
          )}

          {dueCards.length > 0 && (
            <button
              onClick={() => startPractice(false)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
            >
              Esedékesek ({dueCards.length})
            </button>
          )}

          {filteredCards.length > 0 && (
            <button
              onClick={() => startPractice(true)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
            >
              Összes átpörgetése
            </button>
          )}

          <button
            onClick={() => {
              if (!newCardSubjectId && subjects.length > 0) setNewCardSubjectId(subjects[0].id);
              setIsAdding(!isAdding);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Új kártya
          </button>
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleAddCard} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Tantárgy</label>
            <select
              value={newCardSubjectId}
              onChange={(e) => setNewCardSubjectId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Előlap (Kérdés / Fogalom)</label>
              <textarea
                rows={3}
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Pl. Mi a Kanban rendszer fő célja?"
                className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Hátlap (Válasz / Definíció)</label>
              <textarea
                rows={3}
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Pl. Húzóelvű készletszabályozás..."
                className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-sm text-slate-400 hover:text-white">
              Mégse
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium">
              Kártya mentése
            </button>
          </div>
        </form>
      )}

      {filteredCards.length === 0 ? (
        <div className="py-16 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl">
          <Layers className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Még nincs kártyád ebben a nézetben. Hozz létre egyet fent!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCards.map((card) => {
            const sub = subjects.find((s) => s.id === card.subjectId);
            const isDue = card.nextReview <= now;
            return (
              <div
                key={card.id}
                className="group p-4 rounded-2xl bg-slate-900/50 border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sub?.color ?? '#6366f1' }} />
                      {sub?.name}
                    </span>
                    <div className="flex items-center gap-2">
                      {isDue && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/20 text-indigo-300">
                          Esedékes
                        </span>
                      )}
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-white mb-2">{card.front}</p>
                  <p className="text-xs text-slate-400 border-t border-slate-800/80 pt-2">{card.back}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}