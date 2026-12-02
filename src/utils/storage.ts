import { GradeLevel, QuizAttempt } from '../types/curriculum';

const ATTEMPTS_KEY = 'math_dual_portal_attempts_v1';
const SOUND_KEY = 'math_g6_muted_v1';

export function loadAttempts(): QuizAttempt[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: QuizAttempt): QuizAttempt[] {
  const existing = loadAttempts();
  const updated = [attempt, ...existing].slice(0, 100);
  try {
    window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota errors
  }
  return updated;
}

export function clearGradeAttempts(grade: GradeLevel): QuizAttempt[] {
  const remaining = loadAttempts().filter((a) => a.grade !== grade);
  try {
    window.localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }
  return remaining;
}

export function loadMutedPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutedPref(muted: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getGrade6Stars(accuracy: number): number {
  if (accuracy >= 85) return 3;
  if (accuracy >= 65) return 2;
  if (accuracy >= 40) return 1;
  return 0;
}

export function getGrade6Rank(xp: number): { title: string; nextXp: number } {
  if (xp >= 6000) return { title: 'Grand Theorem Champion', nextXp: 8000 };
  if (xp >= 3500) return { title: 'Prime Master', nextXp: 6000 };
  if (xp >= 1800) return { title: 'Geometry Voyager', nextXp: 3500 };
  if (xp >= 700) return { title: 'Fraction Knight', nextXp: 1800 };
  return { title: 'Number Apprentice', nextXp: 700 };
}

export function getGrade8Band(accuracy: number): string {
  if (accuracy >= 90) return 'A*';
  if (accuracy >= 80) return 'A';
  if (accuracy >= 70) return 'B';
  if (accuracy >= 60) return 'C';
  if (accuracy >= 50) return 'D';
  return 'Needs Review';
}
