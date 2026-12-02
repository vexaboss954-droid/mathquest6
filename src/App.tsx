import { useState } from 'react';
import { PortalLanding } from './components/PortalLanding';
import { QuizAttempt } from './types/curriculum';
import { loadAttempts } from './utils/storage';

export default function App() {
  const [attempts] = useState<QuizAttempt[]>(() => loadAttempts());

  return <PortalLanding attempts={attempts} />;
}
