export type TopicStatus = 'unseen' | 'in_progress' | 'mastered';

export interface PdfAttachment {
  id: string;
  name: string;
  size: number;
}

export interface Topic {
  id: string;
  subjectId: string;
  title: string;
  content: string;
  status: TopicStatus;
  updatedAt: string;
  pdf?: PdfAttachment;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  examDate?: string;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  front: string;
  back: string;
  nextReview: string;
  interval: number;
}

export interface StudySession {
  id: string;
  subjectId: string;
  durationMinutes: number;
  completedAt: string;
}

export interface DailyTask {
  id: string;
  text: string;
  completed: boolean;
  date: string; // YYYY-MM-DD
  subjectId?: string;
}