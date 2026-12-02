export type GradeLevel = '6' | '8';

export interface FormulaExample {
  problem: string;
  solution: string;
}

export interface FormulaEntry {
  title: string;
  expression: string;
  notes: string;
  example: FormulaExample;
}

export interface SubLesson {
  id: string;
  code: string;
  title: string;
  summary: string;
  formulas: FormulaEntry[];
}

export interface QuizQuestion {
  id: string;
  subLessonId: string;
  subLessonCode: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: 'Core' | 'Challenge';
}

export interface TopicChapter {
  id: string;
  grade: GradeLevel;
  number: number;
  title: string;
  subtitle: string;
  diagramType: string;
  subLessons: SubLesson[];
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  grade: GradeLevel;
  topicId: string;
  topicNumber: number;
  topicTitle: string;
  mode: 'topic' | 'lesson';
  subLessonCode?: string;
  score: number;
  total: number;
  accuracy: number;
  timeSeconds: number;
  bestStreak: number;
  xpEarned: number;
  answers: Record<string, number>;
  questionIds: string[];
  completedAt: string;
}
