import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { GRADE6_CURRICULUM } from '../data/curriculum';
import { QuizAttempt, QuizQuestion, SubLesson, TopicChapter } from '../types/curriculum';
import { getGrade6Rank, getGrade6Stars } from '../utils/storage';
import { playTone } from '../utils/soundFx';
import { MathDiagram } from './MathDiagram';

interface Grade6SiteProps {
  attempts: QuizAttempt[];
  onSaveAttempt: (attempt: QuizAttempt) => void;
  onClearProgress: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

type G6View = 'map' | 'formulas' | 'quiz' | 'report';

export const Grade6Site: React.FC<Grade6SiteProps> = ({
  attempts,
  onSaveAttempt,
  onClearProgress,
  muted,
  onToggleMute,
}) => {
  const [view, setView] = useState<G6View>('map');
  const [selectedTopic, setSelectedTopic] = useState<TopicChapter>(GRADE6_CURRICULUM[0]);
  const [activeLessonId, setActiveLessonId] = useState<string>(GRADE6_CURRICULUM[0].subLessons[0].id);

  // Quiz state machine
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizMode, setQuizMode] = useState<'topic' | 'lesson'>('topic');
  const [quizLessonCode, setQuizLessonCode] = useState<string | undefined>(undefined);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checked, setChecked] = useState<boolean>(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [sessionXp, setSessionXp] = useState<number>(0);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);

  const g6Attempts = useMemo(() => attempts.filter((a) => a.grade === '6'), [attempts]);

  // Compute best star & score per topic
  const topicStats = useMemo(() => {
    const map: Record<string, { bestAccuracy: number; stars: number; attemptsCount: number }> = {};
    for (const topic of GRADE6_CURRICULUM) {
      const relevant = g6Attempts.filter((a) => a.topicId === topic.id && a.mode === 'topic');
      if (relevant.length === 0) {
        map[topic.id] = { bestAccuracy: 0, stars: 0, attemptsCount: 0 };
      } else {
        const bestAcc = Math.max(...relevant.map((a) => a.accuracy));
        map[topic.id] = {
          bestAccuracy: bestAcc,
          stars: getGrade6Stars(bestAcc),
          attemptsCount: relevant.length,
        };
      }
    }
    return map;
  }, [g6Attempts]);

  const totalXp = useMemo(
    () => g6Attempts.reduce((sum, a) => sum + a.xpEarned, 0),
    [g6Attempts]
  );
  const totalStars = useMemo(
    () => Object.values(topicStats).reduce((sum, s) => sum + s.stars, 0),
    [topicStats]
  );
  const maxStars = GRADE6_CURRICULUM.length * 3;
  const rank = getGrade6Rank(totalXp);

  // Quiz live timer
  useEffect(() => {
    if (view !== 'quiz') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [view, startTime]);

  const startQuiz = (topic: TopicChapter, lesson?: SubLesson) => {
    const pool = lesson
      ? topic.questions.filter((q) => q.subLessonId === lesson.id)
      : topic.questions;
    const chosenPool = pool.length > 0 ? pool : topic.questions;

    setSelectedTopic(topic);
    setQuizMode(lesson ? 'lesson' : 'topic');
    setQuizLessonCode(lesson?.code);
    setQuizQuestions(chosenPool);
    setCurrentIdx(0);
    setSelectedOption(null);
    setChecked(false);
    setAnswers({});
    setStreak(0);
    setBestStreak(0);
    setSessionXp(0);
    setStartTime(Date.now());
    setElapsedSeconds(0);
    setView('quiz');
    playTone('click', muted);
  };

  const handleCheckAnswer = () => {
    if (selectedOption === null || checked) return;
    const q = quizQuestions[currentIdx];
    const isCorrect = selectedOption === q.correctIndex;
    setAnswers((prev) => ({ ...prev, [q.id]: selectedOption }));
    setChecked(true);

    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      const bonus = nextStreak >= 3 ? 25 : 0;
      setSessionXp((prev) => prev + 50 + bonus);
      playTone(nextStreak >= 3 ? 'combo' : 'correct', muted);
    } else {
      setStreak(0);
      setSessionXp((prev) => prev + 10);
      playTone('wrong', muted);
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 < quizQuestions.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
      setChecked(false);
      playTone('click', muted);
    } else {
      // Finish quiz & create report
      const total = quizQuestions.length;
      const score = quizQuestions.reduce(
        (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
        0
      );
      const accuracy = Math.round((score / total) * 100);
      const finalTime = Math.max(1, Math.floor((Date.now() - startTime) / 1000));
      const attempt: QuizAttempt = {
        id: `att-${Date.now()}`,
        grade: '6',
        topicId: selectedTopic.id,
        topicNumber: selectedTopic.number,
        topicTitle: selectedTopic.title,
        mode: quizMode,
        subLessonCode: quizLessonCode,
        score,
        total,
        accuracy,
        timeSeconds: finalTime,
        bestStreak,
        xpEarned: sessionXp + (accuracy >= 70 ? 100 : 25),
        answers,
        questionIds: quizQuestions.map((q) => q.id),
        completedAt: new Date().toISOString(),
      };
      onSaveAttempt(attempt);
      setLatestAttempt(attempt);
      setView('report');
      playTone('victory', muted);
    }
  };

  // Keyboard support during quiz
  useEffect(() => {
    if (view !== 'quiz') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!checked) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          setSelectedOption(Number(e.key) - 1);
        } else if (['a', 'b', 'c', 'd'].includes(e.key.toLowerCase())) {
          setSelectedOption(e.key.toLowerCase().charCodeAt(0) - 97);
        } else if (e.key === 'Enter' && selectedOption !== null) {
          handleCheckAnswer();
        }
      } else if (e.key === 'Enter') {
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const openFormulaVault = (topic: TopicChapter) => {
    setSelectedTopic(topic);
    setActiveLessonId(topic.subLessons[0].id);
    setView('formulas');
  };

  const nextRecommendedTopic = useMemo(() => {
    return (
      GRADE6_CURRICULUM.find((t) => topicStats[t.id].stars < 3) || GRADE6_CURRICULUM[0]
    );
  }, [topicStats]);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="w-full bg-white border-b-2 border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('map')}
            className="font-display-g6 text-xl font-extrabold tracking-tight text-emerald-700 hover:text-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            QuestMath 6
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setView('map')}
              className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'map' ? 'text-emerald-700 underline underline-offset-4 decoration-2' : ''
              }`}
            >
              Quest Map
            </button>
            <button
              type="button"
              onClick={() => setView('formulas')}
              className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'formulas' ? 'text-emerald-700 underline underline-offset-4 decoration-2' : ''
              }`}
            >
              Formula Vault
            </button>
            <button
              type="button"
              onClick={() => setView('report')}
              className={`hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'report' ? 'text-emerald-700 underline underline-offset-4 decoration-2' : ''
              }`}
            >
              Report Card
            </button>
            <a
              href="/"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => startQuiz(nextRecommendedTopic)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-display-g6 text-xs font-bold rounded-xl shadow-[0_3px_0_#047857] active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Play Next Quest
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Secondary Quick Nav */}
      <div className="md:hidden flex items-center justify-around bg-white border-b border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">
        <button type="button" onClick={() => setView('map')} className="px-2 py-1 whitespace-nowrap">Quest Map</button>
        <button type="button" onClick={() => setView('formulas')} className="px-2 py-1 whitespace-nowrap">Formulas</button>
        <button type="button" onClick={() => setView('report')} className="px-2 py-1 whitespace-nowrap">Report</button>
        <a href="/" className="px-2 py-1 whitespace-nowrap text-slate-500">Home</a>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {/* VIEW 1: QUEST MAP */}
        {view === 'map' && (
          <div className="space-y-8">
            {/* Hero Adventure Banner + Player HUD */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-[0_5px_0_#E2E8F0]">
              <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-bold tracking-wide text-emerald-700 uppercase">
                    Grade 6 Math Adventure · 13 World Stages
                  </p>
                  <h1 className="font-display-g6 text-3xl md:text-4xl font-extrabold text-slate-900 mt-1 text-balance leading-tight">
                    Master Formulas, Beat 20-Question Quests, Collect All 39 Stars
                  </h1>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-xl">
                    Study the formula scroll for any stage, build combo streaks inside the quiz arena, and unlock your full Quest Report Card.
                  </p>
                </div>

                {/* Tactile Player HUD */}
                <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-amber-400 bg-amber-50 shrink-0">
                      <img
                        src="/src/assets/images/grade6_hero_mascot_1796208277490.jpg"
                        alt="Professor Owl explorer mascot"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="font-display-g6 text-sm font-extrabold text-slate-900">
                        {rank.title}
                      </div>
                      <div className="text-xs text-slate-500 font-math tabular-nums">
                        {totalXp} XP · Next Rank at {rank.nextXp} XP
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 tabular-nums">
                    <div className="flex items-center gap-1.5 text-amber-600 font-display-g6 font-bold text-sm">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                      <span>{totalStars} / {maxStars} Stars</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      aria-label={muted ? 'Unmute game sound' : 'Mute game sound'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
                      <span>{muted ? 'Muted' : 'Sound On'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl overflow-hidden border-2 border-slate-200 bg-emerald-50 min-h-[220px]">
                <img
                  src="/src/assets/images/portal_grade6_quest_1796208276585.jpg"
                  alt="QuestMath 6 floating islands world map"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {/* 13 Quest Stages Grid */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display-g6 text-2xl font-extrabold text-slate-900">
                  All 13 Curriculum Stages
                </h2>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  20 Questions per Stage · 260 Total
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {GRADE6_CURRICULUM.map((topic) => {
                  const stat = topicStats[topic.id];
                  const stageNum = topic.number.toString().padStart(2, '0');
                  return (
                    <article
                      key={topic.id}
                      className="bg-white border-2 border-slate-200 rounded-2xl p-5 shadow-[0_4px_0_#E2E8F0] flex flex-col justify-between gap-4 hover:border-emerald-400 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold tracking-wide text-emerald-700 font-math">
                            Stage {stageNum} · {topic.questions.length} Qs
                          </span>
                          <div className="flex items-center gap-0.5" aria-label={`${stat.stars} out of 3 stars`}>
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-4 h-4 ${
                                  s <= stat.stars
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <h3 className="font-display-g6 text-lg font-extrabold text-slate-900 leading-snug">
                          {topic.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {topic.subtitle}
                        </p>

                        <div className="mt-3 text-xs text-slate-500 tabular-nums">
                          {topic.subLessons.length} Lessons
                          <span aria-hidden="true"> · </span>
                          {stat.attemptsCount > 0 ? `Best: ${stat.bestAccuracy}%` : 'Not attempted yet'}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openFormulaVault(topic)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Formulas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startQuiz(topic)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-[0_3px_0_#047857] active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Start Quest</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: FORMULA VAULT */}
        {view === 'formulas' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Topic Selector Sidebar */}
            <aside className="lg:col-span-4 bg-white border-2 border-slate-200 rounded-2xl p-4 shadow-[0_4px_0_#E2E8F0]">
              <h2 className="font-display-g6 text-base font-extrabold text-slate-900 px-2 mb-3">
                Select Stage Scroll
              </h2>
              <div className="space-y-1">
                {GRADE6_CURRICULUM.map((topic) => {
                  const active = topic.id === selectedTopic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        setSelectedTopic(topic);
                        setActiveLessonId(topic.subLessons[0].id);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">
                        {topic.number.toString().padStart(2, '0')}. {topic.title}
                      </span>
                      <span className={`font-math shrink-0 ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                        {topic.subLessons.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Active Topic Formulas */}
            <section className="lg:col-span-8 space-y-6">
              <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-[0_4px_0_#E2E8F0]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-emerald-700 font-math">
                      Stage {selectedTopic.number.toString().padStart(2, '0')} Formula Scroll
                    </p>
                    <h1 className="font-display-g6 text-2xl md:text-3xl font-extrabold text-slate-900 mt-1">
                      {selectedTopic.title}
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">{selectedTopic.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startQuiz(selectedTopic)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-[0_3px_0_#047857] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Start 20-Q Quest</span>
                  </button>
                </div>

                {/* Interactive Diagram */}
                <div className="mt-5">
                  <MathDiagram type={selectedTopic.diagramType} theme="light-game" />
                </div>

                {/* Sub-lesson Filter Tabs */}
                <div className="mt-5 flex flex-wrap gap-2">
                  {selectedTopic.subLessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {lesson.code} {lesson.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Render Selected Lesson Formulas (or all lessons) */}
              {selectedTopic.subLessons
                .filter((l) => l.id === activeLessonId)
                .map((lesson) => {
                  const lessonQsCount = selectedTopic.questions.filter(
                    (q) => q.subLessonId === lesson.id
                  ).length;
                  return (
                    <div
                      key={lesson.id}
                      className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-[0_4px_0_#E2E8F0] space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                        <div>
                          <h2 className="font-display-g6 text-xl font-extrabold text-slate-900">
                            {lesson.code}. {lesson.title}
                          </h2>
                          <p className="text-sm text-slate-600 mt-1">{lesson.summary}</p>
                        </div>
                        {lessonQsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => startQuiz(selectedTopic, lesson)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold rounded-xl shadow-[0_3px_0_#B45309] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lesson Drill ({lessonQsCount} Qs)</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-4">
                        {lesson.formulas.map((f, idx) => (
                          <div key={idx} className="bg-slate-50 border-2 border-slate-200 rounded-xl p-4 space-y-3">
                            <div className="text-xs font-bold text-blue-700 uppercase tracking-wide">
                              {f.title}
                            </div>
                            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 font-math text-sm md:text-base font-bold text-slate-900">
                              {f.expression}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{f.notes}</p>
                            <div className="pt-2 border-t border-slate-200 text-xs space-y-1">
                              <div className="font-bold text-slate-800">
                                Example: <span className="font-normal">{f.example.problem}</span>
                              </div>
                              <div className="font-math text-emerald-700 font-semibold">
                                Solution: {f.example.solution}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </section>
          </div>
        )}

        {/* VIEW 3: GAMEY QUIZ ARENA */}
        {view === 'quiz' && quizQuestions.length > 0 && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Quiz Game HUD */}
            <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 shadow-[0_4px_0_#E2E8F0] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setView('map')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Exit Quest</span>
              </button>

              <div className="flex items-center gap-5 text-xs font-bold tabular-nums">
                <span className="flex items-center gap-1 text-amber-600">
                  <Flame className="w-4 h-4 fill-amber-400 text-amber-500" />
                  <span>Streak: {streak}x</span>
                </span>
                <span className="font-math text-emerald-700">+{sessionXp} XP</span>
                <span className="font-math text-slate-600">{formatDuration(elapsedSeconds)}</span>
              </div>
            </div>

            {/* Progress Track */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 tabular-nums">
                <span>
                  Stage {selectedTopic.number}: {selectedTopic.title}
                  {quizLessonCode ? ` · Lesson ${quizLessonCode}` : ''}
                </span>
                <span>
                  Question {currentIdx + 1} of {quizQuestions.length}
                </span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-200"
                  style={{
                    width: `${((currentIdx + (checked ? 1 : 0)) / quizQuestions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Question Card */}
            {(() => {
              const q = quizQuestions[currentIdx];
              const letters = ['A', 'B', 'C', 'D'];
              const isCorrect = checked && selectedOption === q.correctIndex;
              return (
                <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 md:p-8 shadow-[0_5px_0_#E2E8F0] space-y-6">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Lesson {q.subLessonCode}</span>
                    <span>{q.difficulty}</span>
                  </div>

                  <h2 className="font-display-g6 text-xl md:text-2xl font-extrabold text-slate-900 leading-snug">
                    {q.prompt}
                  </h2>

                  <div className="grid grid-cols-1 gap-3">
                    {q.options.map((opt, idx) => {
                      const isSelected = selectedOption === idx;
                      const isRightOption = idx === q.correctIndex;

                      let btnStyle =
                        'bg-white border-2 border-slate-200 hover:border-blue-400 text-slate-800 shadow-[0_3px_0_#E2E8F0]';
                      if (checked) {
                        if (isRightOption) {
                          btnStyle =
                            'bg-emerald-50 border-2 border-emerald-600 text-emerald-950 shadow-[0_3px_0_#059669]';
                        } else if (isSelected && !isRightOption) {
                          btnStyle =
                            'bg-rose-50 border-2 border-rose-500 text-rose-950 shadow-[0_3px_0_#E11D48]';
                        } else {
                          btnStyle = 'bg-slate-50 border-2 border-slate-200 text-slate-400';
                        }
                      } else if (isSelected) {
                        btnStyle =
                          'bg-blue-50 border-2 border-blue-600 text-blue-950 shadow-[0_3px_0_#2563EB]';
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={checked}
                          onClick={() => setSelectedOption(idx)}
                          className={`w-full text-left px-4 py-3.5 rounded-xl font-semibold text-sm md:text-base transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center font-math text-xs font-bold text-slate-700 shrink-0">
                              {letters[idx]}
                            </span>
                            <span className="font-math">{opt}</span>
                          </div>
                          {checked && isRightOption && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Correct</span>
                            </span>
                          )}
                          {checked && isSelected && !isRightOption && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 shrink-0">
                              <XCircle className="w-4 h-4" />
                              <span>Incorrect</span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Step-by-step Worked Explanation after checking */}
                  {checked && (
                    <div
                      className={`rounded-xl p-4 border-2 ${
                        isCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-amber-50 border-amber-200 text-amber-950'
                      }`}
                    >
                      <div className="font-display-g6 font-extrabold text-sm mb-1">
                        {isCorrect ? 'Awesome! +50 XP' : 'Not quite — Review the solution:'}
                      </div>
                      <p className="text-sm leading-relaxed">{q.explanation}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-slate-400">
                      Tip: Press A–D or 1–4, then Enter
                    </span>
                    {!checked ? (
                      <button
                        type="button"
                        disabled={selectedOption === null}
                        onClick={handleCheckAnswer}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 disabled:shadow-none text-white font-display-g6 font-bold text-sm rounded-xl shadow-[0_3px_0_#1D4ED8] transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                      >
                        Check Answer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-display-g6 font-bold text-sm rounded-xl shadow-[0_3px_0_#047857] transition-all cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>
                          {currentIdx + 1 < quizQuestions.length ? 'Next Question' : 'View Final Report'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* VIEW 4: REPORT CARD (Latest Quiz Report + Overall Grade 6 Report Card) */}
        {view === 'report' && (
          <div className="space-y-8">
            {latestAttempt && (
              <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 md:p-8 shadow-[0_5px_0_#E2E8F0] space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      Quest Victory Report · Stage {latestAttempt.topicNumber}
                    </p>
                    <h1 className="font-display-g6 text-2xl md:text-3xl font-extrabold text-slate-900 mt-1">
                      {latestAttempt.topicTitle}
                      {latestAttempt.subLessonCode ? ` (Lesson ${latestAttempt.subLessonCode})` : ''}
                    </h1>
                  </div>
                  <div className="flex items-center gap-1.5" aria-label={`Earned ${getGrade6Stars(latestAttempt.accuracy)} stars`}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-8 h-8 ${
                          s <= getGrade6Stars(latestAttempt.accuracy)
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* 4-Metric KPI Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="text-xs font-semibold text-slate-500">Score</div>
                    <div className="font-display-g6 text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                      {latestAttempt.score} / {latestAttempt.total}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="text-xs font-semibold text-slate-500">Accuracy</div>
                    <div className="font-display-g6 text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                      {latestAttempt.accuracy}%
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="text-xs font-semibold text-slate-500">Best Streak &amp; XP</div>
                    <div className="font-display-g6 text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
                      {latestAttempt.bestStreak}x · +{latestAttempt.xpEarned}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="text-xs font-semibold text-slate-500">Time Taken</div>
                    <div className="font-display-g6 text-2xl font-extrabold text-blue-700 font-math mt-1">
                      {formatDuration(latestAttempt.timeSeconds)}
                    </div>
                  </div>
                </div>

                {/* Sub-lesson Accuracy Breakdown */}
                {(() => {
                  const topic = GRADE6_CURRICULUM.find((t) => t.id === latestAttempt.topicId);
                  if (!topic) return null;
                  const qsInAttempt = topic.questions.filter((q) =>
                    latestAttempt.questionIds.includes(q.id)
                  );
                  return (
                    <div className="space-y-4">
                      <h2 className="font-display-g6 text-lg font-extrabold text-slate-900">
                        Sub-Lesson Breakdown
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {topic.subLessons.map((lesson) => {
                          const lQs = qsInAttempt.filter((q) => q.subLessonId === lesson.id);
                          if (lQs.length === 0) return null;
                          const lCorrect = lQs.filter(
                            (q) => latestAttempt.answers[q.id] === q.correctIndex
                          ).length;
                          const pct = Math.round((lCorrect / lQs.length) * 100);
                          return (
                            <div key={lesson.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                              <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1.5">
                                <span>{lesson.code} {lesson.title}</span>
                                <span className="font-math">{lCorrect}/{lQs.length} ({pct}%)</span>
                              </div>
                              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${pct >= 70 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Full Question-by-Question Review */}
                      <h2 className="font-display-g6 text-lg font-extrabold text-slate-900 pt-4">
                        Question-by-Question Review
                      </h2>
                      <div className="space-y-3">
                        {qsInAttempt.map((q, i) => {
                          const userAns = latestAttempt.answers[q.id];
                          const right = userAns === q.correctIndex;
                          return (
                            <div
                              key={q.id}
                              className={`rounded-xl p-4 border ${
                                right
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : 'bg-rose-50/60 border-rose-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="font-bold text-sm text-slate-900">
                                  Q{i + 1}. {q.prompt}
                                </div>
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                                    right ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {right ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                  <span>{right ? 'Correct' : 'Missed'}</span>
                                </span>
                              </div>
                              <div className="mt-2 text-xs font-math flex flex-wrap gap-4">
                                <span className={right ? 'text-emerald-800' : 'text-rose-800'}>
                                  Your Answer: {userAns !== undefined ? q.options[userAns] : 'None'}
                                </span>
                                {!right && (
                                  <span className="text-emerald-800 font-bold">
                                    Correct Answer: {q.options[q.correctIndex]}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1.5 text-xs text-slate-600">{q.explanation}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      const topic = GRADE6_CURRICULUM.find((t) => t.id === latestAttempt.topicId);
                      if (topic) startQuiz(topic);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-display-g6 font-bold text-sm rounded-xl shadow-[0_3px_0_#047857] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('map')}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-display-g6 font-bold text-sm rounded-xl cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Back to Quest Map
                  </button>
                </div>
              </section>
            )}

            {/* Overall Grade 6 Report Card */}
            <section className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-[0_4px_0_#E2E8F0] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Trophy className="w-6 h-6 text-amber-500" aria-hidden="true" />
                  <div>
                    <h2 className="font-display-g6 text-xl font-extrabold text-slate-900">
                      Overall Grade 6 Report Card
                    </h2>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Rank: {rank.title} · {totalXp} XP · {totalStars} / {maxStars} Stars
                    </p>
                  </div>
                </div>
                {g6Attempts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearProgress();
                      setLatestAttempt(null);
                    }}
                    className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Reset Grade 6 Progress
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-4">Stage</th>
                      <th className="py-2.5 pr-4">Topic</th>
                      <th className="py-2.5 pr-4">Best Score</th>
                      <th className="py-2.5 pr-4">Stars</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {GRADE6_CURRICULUM.map((topic) => {
                      const st = topicStats[topic.id];
                      return (
                        <tr key={topic.id}>
                          <td className="py-3 pr-4 font-math text-xs text-slate-500">
                            {topic.number.toString().padStart(2, '0')}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-slate-900">{topic.title}</td>
                          <td className="py-3 pr-4 font-math text-xs">
                            {st.attemptsCount > 0 ? `${st.bestAccuracy}%` : '—'}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-4 h-4 ${
                                    s <= st.stars
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => startQuiz(topic)}
                              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer whitespace-nowrap"
                            >
                              {st.attemptsCount > 0 ? 'Retake 20 Qs' : 'Start 20 Qs'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {g6Attempts.length === 0 && !latestAttempt && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-3">
                  <Award className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    Complete your first 20-question Stage Quest to unlock your full performance breakdown!
                  </p>
                  <button
                    type="button"
                    onClick={() => startQuiz(GRADE6_CURRICULUM[0])}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-[0_3px_0_#047857] cursor-pointer"
                  >
                    Start Stage 01 Quest
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
