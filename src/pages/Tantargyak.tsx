import { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Calendar, BookOpen, CheckCircle2, Clock, Circle, Sparkles, Check, FileUp, FileText, Columns, ArrowLeft } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { savePdfFile, getPdfFile, deletePdfFile } from '../utils/pdfStorage';
import type { Subject, Topic, TopicStatus, Flashcard } from '../types/study';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];

const STATUS_CONFIG: Record<TopicStatus, { label: string; color: string; icon: typeof Circle }> = {
  unseen: { label: 'Még nem láttam', color: 'text-slate-400 bg-slate-800', icon: Circle },
  in_progress: { label: 'Folyamatban', color: 'text-amber-400 bg-amber-500/10', icon: Clock },
  mastered: { label: 'Vizsgakész', color: 'text-emerald-400 bg-emerald-500/10', icon: CheckCircle2 },
};

export default function Tantargyak() {
  const [subjects, setSubjects] = useLocalStorage<Subject[]>('study_subjects', []);
  const [topics, setTopics] = useLocalStorage<Topic[]>('study_topics', []);
  const [cards, setCards] = useLocalStorage<Flashcard[]>('study_flashcards', []);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [cardCreatedToast, setCardCreatedToast] = useState(false);

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'note' | 'pdf' | 'split'>('note');
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectExam, setNewSubjectExam] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(COLORS[0]);
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const subjectTopics = topics.filter((t) => t.subjectId === selectedSubjectId);
  const selectedTopic = topics.find((t) => t.id === selectedTopicId);

  useEffect(() => {
    let activeUrl: string | null = null;

    async function loadPdf() {
      if (selectedTopic?.pdf?.id) {
        const file = await getPdfFile(selectedTopic.pdf.id);
        if (file) {
          activeUrl = URL.createObjectURL(file);
          setPdfUrl(activeUrl);
          return;
        }
      }
      setPdfUrl(null);
      setViewMode('note');
    }

    loadPdf();
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [selectedTopic?.id, selectedTopic?.pdf?.id]);

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    const newSub: Subject = {
      id: crypto.randomUUID(),
      name: newSubjectName.trim(),
      color: newSubjectColor,
      examDate: newSubjectExam || undefined,
    };

    setSubjects([...subjects, newSub]);
    setSelectedSubjectId(newSub.id);
    setSelectedTopicId(null);
    setNewSubjectName('');
    setNewSubjectExam('');
    setIsAddingSubject(false);
  };

  const handleDeleteSubject = (id: string) => {
    setSubjects(subjects.filter((s) => s.id !== id));
    setTopics(topics.filter((t) => t.subjectId !== id));
    if (selectedSubjectId === id) {
      setSelectedSubjectId(null);
      setSelectedTopicId(null);
    }
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim() || !selectedSubjectId) return;

    const newTop: Topic = {
      id: crypto.randomUUID(),
      subjectId: selectedSubjectId,
      title: newTopicTitle.trim(),
      content: '',
      status: 'unseen',
      updatedAt: new Date().toISOString(),
    };

    setTopics([...topics, newTop]);
    setSelectedTopicId(newTop.id);
    setNewTopicTitle('');
  };

  const updateTopic = (id: string, updates: Partial<Topic>) => {
    setTopics(
      topics.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
      )
    );
  };

  const handleDeleteTopic = async (topic: Topic) => {
    if (topic.pdf?.id) {
      await deletePdfFile(topic.pdf.id);
    }
    setTopics(topics.filter((t) => t.id !== topic.id));
    if (selectedTopicId === topic.id) setSelectedTopicId(null);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedTopic) return;

    if (selectedTopic.pdf?.id) {
      await deletePdfFile(selectedTopic.pdf.id);
    }

    const pdfId = crypto.randomUUID();
    await savePdfFile(pdfId, file);

    updateTopic(selectedTopic.id, {
      pdf: { id: pdfId, name: file.name, size: file.size },
    });
    setViewMode(window.innerWidth < 768 ? 'pdf' : 'split');
    e.target.value = '';
  };

  const handleRemovePdf = async () => {
    if (!selectedTopic?.pdf) return;
    await deletePdfFile(selectedTopic.pdf.id);
    updateTopic(selectedTopic.id, { pdf: undefined });
    setPdfUrl(null);
    setViewMode('note');
  };

  const handleCreateCardFromNote = () => {
    if (!selectedTopic || !selectedSubjectId) return;

    let answerText = selectedTopic.content.trim();
    if (textareaRef.current) {
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      const selectedText = selectedTopic.content.substring(start, end).trim();
      if (selectedText) {
        answerText = selectedText;
      }
    }

    if (!answerText) return;

    const newCard: Flashcard = {
      id: crypto.randomUUID(),
      subjectId: selectedSubjectId,
      front: selectedTopic.title,
      back: answerText,
      nextReview: new Date().toISOString(),
      interval: 1,
    };

    setCards([newCard, ...cards]);
    setCardCreatedToast(true);
    setTimeout(() => setCardCreatedToast(false), 2500);
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100dvh-8.5rem)] md:h-[calc(100vh-4rem)] gap-5">
      {/* 1. OSZLOP: Tantárgyak (mobilon csak akkor látszik, ha nincs kiválasztva tantárgy) */}
      <div className={`${selectedSubjectId ? 'hidden md:flex' : 'flex'} w-full md:w-56 flex-col md:border-r border-slate-800 md:pr-4 shrink-0 h-full`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Tantárgyak</h2>
          <button
            onClick={() => setIsAddingSubject(!isAddingSubject)}
            className="p-2 md:p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            title="Új tantárgy"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {isAddingSubject && (
          <form onSubmit={handleAddSubject} className="mb-4 p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <input
              type="text"
              placeholder="Tantárgy neve..."
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              className="w-full px-2.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            <div>
              <label className="block text-xs text-slate-400 mb-1">Vizsga dátuma (opcionális)</label>
              <input
                type="date"
                value={newSubjectExam}
                onChange={(e) => setNewSubjectExam(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-300"
              />
            </div>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setNewSubjectColor(c)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    newSubjectColor === c ? 'scale-125 ring-2 ring-white' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg"
            >
              Hozzáadás
            </button>
          </form>
        )}

        <div className="space-y-2 overflow-y-auto flex-1">
          {subjects.length === 0 && !isAddingSubject && (
            <p className="text-xs text-slate-500 text-center py-8">
              Még nincs tantárgyad. Kattints a + gombra!
            </p>
          )}
          {subjects.map((sub) => {
            const isSelected = sub.id === selectedSubjectId;
            return (
              <div
                key={sub.id}
                onClick={() => {
                  setSelectedSubjectId(sub.id);
                  setSelectedTopicId(null);
                }}
                className={`group flex items-center justify-between p-3 md:p-2.5 rounded-xl cursor-pointer transition-colors ${
                  isSelected ? 'bg-slate-800 text-white' : 'bg-slate-900/50 md:bg-transparent text-slate-300 md:text-slate-400 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="w-3 h-3 md:w-2.5 md:h-2.5 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                  <div className="truncate">
                    <div className="text-sm font-medium truncate">{sub.name}</div>
                    {sub.examDate && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="w-3 h-3" /> {sub.examDate}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSubject(sub.id);
                  }}
                  className="md:opacity-0 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-rose-400 transition-opacity"
                >
                  <Trash2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. OSZLOP: Tételek (mobilon csak akkor látszik, ha van tantárgy, de nincs kiválasztva tétel) */}
      <div className={`${selectedSubjectId && !selectedTopicId ? 'flex' : 'hidden md:flex'} w-full md:w-64 flex-col md:border-r border-slate-800 md:pr-4 shrink-0 h-full`}>
        {selectedSubject ? (
          <>
            <button
              onClick={() => setSelectedSubjectId(null)}
              className="md:hidden flex items-center gap-1.5 text-xs text-indigo-400 font-medium mb-3"
            >
              <ArrowLeft className="w-4 h-4" /> Vissza a tantárgyakhoz
            </button>

            <div className="mb-4">
              <h3 className="text-lg md:text-base font-semibold text-white truncate">{selectedSubject.name}</h3>
              <p className="text-xs text-slate-400">{subjectTopics.length} tétel</p>
            </div>

            <form onSubmit={handleAddTopic} className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Új tétel címe..."
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                className="flex-1 px-3 py-2 md:py-1.5 text-sm bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 md:py-1.5 bg-indigo-600 md:bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2 overflow-y-auto flex-1">
              {subjectTopics.map((topic) => {
                const statusInfo = STATUS_CONFIG[topic.status];
                const StatusIcon = statusInfo.icon;
                const isSelected = topic.id === selectedTopicId;

                return (
                  <div
                    key={topic.id}
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`group p-3.5 md:p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-900 border-indigo-500/60'
                        : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-sm font-medium text-slate-200 leading-snug">{topic.title}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTopic(topic);
                        }}
                        className="md:opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium ${statusInfo.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {statusInfo.label}
                      </div>
                      {topic.pdf && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 font-medium">
                          PDF
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm">
            <BookOpen className="w-8 h-8 mb-2 opacity-40" />
            Válassz ki egy tantárgyat
          </div>
        )}
      </div>

      {/* 3. OSZLOP: Jegyzetszerkesztő & PDF Néző */}
      <div className={`${selectedTopicId ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0 h-full`}>
        {selectedTopic ? (
          <>
            <button
              onClick={() => setSelectedTopicId(null)}
              className="md:hidden flex items-center gap-1.5 text-xs text-indigo-400 font-medium mb-3"
            >
              <ArrowLeft className="w-4 h-4" /> Vissza a tételekhez
            </button>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800">
              <input
                type="text"
                value={selectedTopic.title}
                onChange={(e) => updateTopic(selectedTopic.id, { title: e.target.value })}
                className="text-lg md:text-xl font-bold text-white bg-transparent focus:outline-none flex-1 min-w-40"
              />

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  onChange={handlePdfUpload}
                  className="hidden"
                />
                <button
                  onClick={() => pdfInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium transition-colors"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  {selectedTopic.pdf ? 'PDF csere' : 'PDF'}
                </button>

                {pdfUrl && (
                  <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                    <button
                      onClick={() => setViewMode('note')}
                      className={`px-2 py-1 rounded-lg text-xs ${viewMode === 'note' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                    >
                      Jegyzet
                    </button>
                    <button
                      onClick={() => setViewMode('split')}
                      className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${viewMode === 'split' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                    >
                      <Columns className="w-3 h-3" /> Osztott
                    </button>
                    <button
                      onClick={() => setViewMode('pdf')}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${viewMode === 'pdf' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                    >
                      <FileText className="w-3 h-3" /> PDF
                    </button>
                  </div>
                )}

                {selectedTopic.content.trim().length > 0 && (
                  <button
                    onClick={handleCreateCardFromNote}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-medium transition-colors"
                  >
                    {cardCreatedToast ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Kész!
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" /> Kártya
                      </>
                    )}
                  </button>
                )}

                <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 overflow-x-auto">
                  {(Object.keys(STATUS_CONFIG) as TopicStatus[]).map((statusKey) => {
                    const cfg = STATUS_CONFIG[statusKey];
                    const Icon = cfg.icon;
                    const active = selectedTopic.status === statusKey;
                    return (
                      <button
                        key={statusKey}
                        onClick={() => updateTopic(selectedTopic.id, { status: statusKey })}
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] md:text-xs font-medium transition-colors whitespace-nowrap ${
                          active ? cfg.color : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <Icon className="w-3 h-3 md:w-3.5 md:h-3.5" />
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {selectedTopic.pdf && (
              <div className="flex items-center justify-between px-3 py-2 mb-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                <span className="text-slate-300 truncate flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  {selectedTopic.pdf.name}
                </span>
                <button
                  onClick={handleRemovePdf}
                  className="text-slate-500 hover:text-rose-400 ml-2 shrink-0"
                >
                  Törlés
                </button>
              </div>
            )}

            <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
              {pdfUrl && (viewMode === 'pdf' || viewMode === 'split') && (
                <iframe
                  src={pdfUrl}
                  title={selectedTopic.pdf?.name || 'PDF előnézet'}
                  className="flex-1 w-full h-full rounded-2xl border border-slate-800 bg-slate-900"
                />
              )}

              {(viewMode === 'note' || viewMode === 'split' || !pdfUrl) && (
                <textarea
                  ref={textareaRef}
                  value={selectedTopic.content}
                  onChange={(e) => updateTopic(selectedTopic.id, { content: e.target.value })}
                  placeholder="Írd ide a tétel kidolgozását, képleteket, definíciókat..."
                  className="flex-1 w-full h-full bg-slate-900/30 border border-slate-800/80 rounded-2xl p-4 md:p-5 text-slate-200 text-sm leading-relaxed resize-none focus:outline-none focus:border-slate-700"
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
            Válassz ki vagy hozz létre egy tételt a jegyzeteléshez
          </div>
        )}
      </div>
    </div>
  );
}