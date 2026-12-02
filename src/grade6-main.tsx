import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Grade6Site } from './components/Grade6Site';
import { QuizAttempt } from './types/curriculum';
import {
  clearGradeAttempts,
  loadAttempts,
  loadMutedPref,
  saveAttempt,
  saveMutedPref,
} from './utils/storage';
import './index.css';

function Grade6StandaloneApp() {
  const [attempts, setAttempts] = useState<QuizAttempt[]>(() => loadAttempts());
  const [muted, setMuted] = useState<boolean>(() => loadMutedPref());

  const handleSaveAttempt = (attempt: QuizAttempt) => {
    setAttempts(saveAttempt(attempt));
  };

  const handleClearProgress = () => {
    setAttempts(clearGradeAttempts('6'));
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      saveMutedPref(next);
      return next;
    });
  };

  return (
    <Grade6Site
      attempts={attempts}
      onSaveAttempt={handleSaveAttempt}
      onClearProgress={handleClearProgress}
      muted={muted}
      onToggleMute={handleToggleMute}
    />
  );
}

createRoot(document.getElementById('root')!).render(<Grade6StandaloneApp />);
