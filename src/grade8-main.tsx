import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Grade8Site } from './components/Grade8Site';
import { QuizAttempt } from './types/curriculum';
import { clearGradeAttempts, loadAttempts, saveAttempt } from './utils/storage';
import './index.css';

function Grade8StandaloneApp() {
  const [attempts, setAttempts] = useState<QuizAttempt[]>(() => loadAttempts());

  const handleSaveAttempt = (attempt: QuizAttempt) => {
    setAttempts(saveAttempt(attempt));
  };

  const handleClearProgress = () => {
    setAttempts(clearGradeAttempts('8'));
  };

  return (
    <Grade8Site
      attempts={attempts}
      onSaveAttempt={handleSaveAttempt}
      onClearProgress={handleClearProgress}
    />
  );
}

createRoot(document.getElementById('root')!).render(<Grade8StandaloneApp />);
