import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { GRADE8_CURRICULUM } from '../data/curriculum';
import { QuizAttempt, QuizQuestion, SubLesson, TopicChapter } from '../types/curriculum';
import { getGrade8Band } from '../utils/storage';
import { MathDiagram } from './MathDiagram';

interface Grade8SiteProps {
  attempts: QuizAttempt[];
  onSaveAttempt: (attempt: QuizAttempt) => void;
  onClearProgress: () => void;
}

type G8View = 'curriculum' | 'formulas' | 'quiz' | 'report';
type AssessmentStyle = 'practice' | 'exam';

export const Grade8Site: React.FC<Grade8SiteProps> = ({
  attempts,
  onSaveAttempt,
  onClearProgress,
}) => {
  const [view, setView] = useState<G8View>('curriculum');
  const [selectedChapter, setSelectedChapter] = useState<TopicChapter>(GRADE8_CURRICULUM[0]);
  const [activeLessonId, setActiveLessonId] = useState<string>(GRADE8_CURRICULUM[0].subLessons[0].id);

  // Assessment state
  const [assessmentStyle, setAssessmentStyle] = useState<AssessmentStyle>('practice');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizMode, setQuizMode] = useState<'topic' | 'lesson'>('topic');
  const [quizLessonCode, setQuizLessonCode] = useState<string | undefined>(undefined);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);

  const g8Attempts = useMemo(() => attempts.filter((a) => a.grade === '8'), [attempts]);

  const chapterStats = useMemo(() => {
    const map: Record<string, { bestAccuracy: number; band: string; attemptsCount: number }> = {};
    for (const ch of GRADE8_CURRICULUM) {
      const relevant = g8Attempts.filter((a) => a.topicId === ch.id && a.mode === 'topic');
      if (relevant.length === 0) {
        map[ch.id] = { bestAccuracy: 0, band: '—', attemptsCount: 0 };
      } else {
        const bestAcc = Math.max(...relevant.map((a) => a.accuracy));
        map[ch.id] = {
          bestAccuracy: bestAcc,
          band: getGrade8Band(bestAcc),
          attemptsCount: relevant.length,
        };
      }
    }
    return map;
  }, [g8Attempts]);

  const summaryMetrics = useMemo(() => {
    const completedChapters = Object.values(chapterStats).filter((s) => s.attemptsCount > 0).length;
    const meanAccuracy =
      g8Attempts.length > 0
        ? Math.round(g8Attempts.reduce((sum, a) => sum + a.accuracy, 0) / g8Attempts.length)
        : 0;
    const questionsSolved = g8Attempts.reduce((sum, a) => sum + a.total, 0);
    const bestOverall =
      g8Attempts.length > 0 ? getGrade8Band(Math.max(...g8Attempts.map((a) => a.accuracy))) : '—';
    return { completedChapters, meanAccuracy, questionsSolved, bestOverall };
  }, [chapterStats, g8Attempts]);

  useEffect(() => {
    if (view !== 'quiz') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view, startTime]);

  const startAssessment = (
    chapter: TopicChapter,
    style: AssessmentStyle,
    lesson?: SubLesson
  ) => {
    const pool = lesson
      ? chapter.questions.filter((q) => q.subLessonId === lesson.id)
      : chapter.questions;
    const chosenPool = pool.length > 0 ? pool : chapter.questions;

    setSelectedChapter(chapter);
    setAssessmentStyle(style);
    setQuizMode(lesson ? 'lesson' : 'topic');
    setQuizLessonCode(lesson?.code);
    setQuizQuestions(chosenPool);
    setCurrentIdx(0);
    setAnswers({});
    setCheckedMap({});
    setFlaggedMap({});
    setStartTime(Date.now());
    setElapsedSeconds(0);
    setView('quiz');
  };

  const selectOption = (qId: string, optionIdx: number) => {
    if (assessmentStyle === 'practice' && checkedMap[qId]) return;
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const checkPracticeQuestion = (qId: string) => {
    if (answers[qId] === undefined) return;
    setCheckedMap((prev) => ({ ...prev, [qId]: true }));
  };

  const toggleFlag = (qId: string) => {
    setFlaggedMap((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const submitAssessment = () => {
    const total = quizQuestions.length;
    const score = quizQuestions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const accuracy = Math.round((score / total) * 100);
    const finalTime = Math.max(1, Math.floor((Date.now() - startTime) / 1000));

    let curStreak = 0;
    let maxStreak = 0;
    for (const q of quizQuestions) {
      if (answers[q.id] === q.correctIndex) {
        curStreak += 1;
        maxStreak = Math.max(maxStreak, curStreak);
      } else {
        curStreak = 0;
      }
    }

    const attempt: QuizAttempt = {
      id: `g8-att-${Date.now()}`,
      grade: '8',
      topicId: selectedChapter.id,
      topicNumber: selectedChapter.number,
      topicTitle: selectedChapter.title,
      mode: quizMode,
      subLessonCode: quizLessonCode,
      score,
      total,
      accuracy,
      timeSeconds: finalTime,
      bestStreak: maxStreak,
      xpEarned: score * 20,
      answers,
      questionIds: quizQuestions.map((q) => q.id),
      completedAt: new Date().toISOString(),
    };
    onSaveAttempt(attempt);
    setLatestAttempt(attempt);
    setView('report');
  };

  const nextRecommendedChapter = useMemo(() => {
    return (
      GRADE8_CURRICULUM.find((ch) => chapterStats[ch.id].attemptsCount === 0) ||
      GRADE8_CURRICULUM[0]
    );
  }, [chapterStats]);

  const openFormulaLab = (chapter: TopicChapter) => {
    setSelectedChapter(chapter);
    setActiveLessonId(chapter.subLessons[0].id);
    setView('formulas');
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="w-full bg-[#0B0F19]/95 backdrop-blur border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('curriculum')}
            className="font-display-g8 text-lg font-extrabold tracking-tight text-white hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Axiom 8
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => setView('curriculum')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'curriculum' ? 'text-sky-400 underline underline-offset-4' : ''
              }`}
            >
              Curriculum
            </button>
            <button
              type="button"
              onClick={() => setView('formulas')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'formulas' ? 'text-sky-400 underline underline-offset-4' : ''
              }`}
            >
              Formula Lab
            </button>
            <button
              type="button"
              onClick={() => setView('report')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'report' ? 'text-sky-400 underline underline-offset-4' : ''
              }`}
            >
              Performance
            </button>
            <a
              href="/"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => startAssessment(nextRecommendedChapter, 'practice')}
              className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display-g8 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Assessment
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Secondary Navigation */}
      <div className="md:hidden flex items-center justify-around bg-[#111827] border-b border-slate-800 px-3 py-2 text-xs font-semibold text-slate-300">
        <button type="button" onClick={() => setView('curriculum')} className="px-2 py-1 whitespace-nowrap">Curriculum</button>
        <button type="button" onClick={() => setView('formulas')} className="px-2 py-1 whitespace-nowrap">Formula Lab</button>
        <button type="button" onClick={() => setView('report')} className="px-2 py-1 whitespace-nowrap">Performance</button>
        <a href="/" className="px-2 py-1 whitespace-nowrap text-slate-400">Home</a>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {/* VIEW 1: CURRICULUM MATRIX */}
        {view === 'curriculum' && (
          <div className="space-y-8">
            {/* Sleek Hero Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
              <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-sky-400 uppercase">
                    Grade 8 Quantitative Studio · 8 Chapters · 35 Sub-Lessons
                  </p>
                  <h1 className="font-display-g8 text-3xl md:text-4xl font-extrabold text-white mt-2 text-balance leading-tight tracking-tight">
                    Algebraic Precision, Function Graphs, and 3D Mensuration
                  </h1>
                  <p className="text-sm text-slate-300 mt-3 leading-relaxed max-w-xl">
                    Review verified theorems and derivations in the Formula Lab, then evaluate mastery across 20-question chapter assessments in Practice or timed Exam simulation mode.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openFormulaLab(selectedChapter)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display-g8 font-bold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Open Formula Lab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startAssessment(nextRecommendedChapter, 'exam')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-display-g8 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Timed Exam Simulation</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-950 min-h-[240px] relative">
                <img
                  src="/src/assets/images/portal_grade8_studio_1796208276852.jpg"
                  alt="3D wireframe cones, spheres, and glowing parabolic curve"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </section>

            {/* 4-Column Summary Strip below Hero */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-medium text-slate-400">Chapters Completed</div>
                <div className="font-display-g8 text-2xl font-bold text-white tabular-nums mt-1">
                  {summaryMetrics.completedChapters} / {GRADE8_CURRICULUM.length}
                </div>
              </div>
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-medium text-slate-400">Mean Accuracy</div>
                <div className="font-display-g8 text-2xl font-bold text-sky-400 tabular-nums mt-1">
                  {summaryMetrics.meanAccuracy}%
                </div>
              </div>
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-medium text-slate-400">Questions Solved</div>
                <div className="font-display-g8 text-2xl font-bold text-white tabular-nums mt-1">
                  {summaryMetrics.questionsSolved}
                </div>
              </div>
              <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-medium text-slate-400">Highest Grade Band</div>
                <div className="font-display-g8 text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                  {summaryMetrics.bestOverall}
                </div>
              </div>
            </section>

            {/* 8-Chapter Curriculum Grid */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display-g8 text-xl md:text-2xl font-bold text-white tracking-tight">
                  Grade 8 Curriculum Chapters
                </h2>
                <span className="text-xs font-medium text-slate-400 tabular-nums">
                  20 Questions per Chapter · 160 Total
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {GRADE8_CURRICULUM.map((ch) => {
                  const st = chapterStats[ch.id];
                  const chNum = ch.number.toString().padStart(2, '0');
                  return (
                    <article
                      key={ch.id}
                      className="bg-[#111827] border border-slate-800 hover:border-slate-700 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3 text-xs font-math">
                          <span className="text-sky-400 font-semibold">
                            Chapter {chNum} · {ch.questions.length} Questions
                          </span>
                          <span className="text-slate-400">
                            {st.attemptsCount > 0
                              ? `Best: ${st.bestAccuracy}% · Band ${st.band}`
                              : 'Not attempted'}
                          </span>
                        </div>

                        <h3 className="font-display-g8 text-lg font-bold text-white leading-snug">
                          {ch.title}
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">{ch.subtitle}</p>

                        <div className="pt-2 space-y-1">
                          {ch.subLessons.map((sub) => (
                            <div
                              key={sub.id}
                              className="text-xs text-slate-300 flex items-baseline gap-2"
                            >
                              <span className="font-math text-slate-500 shrink-0">{sub.code}</span>
                              <span className="truncate">{sub.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openFormulaLab(ch)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Formula Lab</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startAssessment(ch, 'practice')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Practice (20 Qs)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startAssessment(ch, 'exam')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-transparent border border-slate-700 hover:border-emerald-400 text-slate-200 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                          <span>Exam Mode</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: FORMULA & FUNCTION LAB */}
        {view === 'formulas' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-2xl p-4 space-y-1">
              <h2 className="font-display-g8 text-sm font-bold text-slate-300 px-3 py-2">
                Chapters 01–08
              </h2>
              {GRADE8_CURRICULUM.map((ch) => {
                const active = ch.id === selectedChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setSelectedChapter(ch);
                      setActiveLessonId(ch.subLessons[0].id);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      {ch.number.toString().padStart(2, '0')}. {ch.title}
                    </span>
                    <span className="font-math text-[11px] shrink-0">
                      {ch.subLessons.length}
                    </span>
                  </button>
                );
              })}
            </aside>

            <section className="lg:col-span-8 space-y-6">
              <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-math font-semibold text-sky-400">
                      Chapter {selectedChapter.number.toString().padStart(2, '0')} · Formula Reference
                    </p>
                    <h1 className="font-display-g8 text-2xl md:text-3xl font-extrabold text-white mt-1 tracking-tight">
                      {selectedChapter.title}
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">{selectedChapter.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startAssessment(selectedChapter, 'practice')}
                      className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Practice 20 Qs
                    </button>
                    <button
                      type="button"
                      onClick={() => startAssessment(selectedChapter, 'exam')}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Exam Mode
                    </button>
                  </div>
                </div>

                {/* Interactive Lab Diagram */}
                <MathDiagram type={selectedChapter.diagramType} theme="dark-studio" />

                {/* Sub-lesson Selector Tabs */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedChapter.subLessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-sky-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {lesson.code} {lesson.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedChapter.subLessons
                .filter((l) => l.id === activeLessonId)
                .map((lesson) => {
                  const lessonQsCount = selectedChapter.questions.filter(
                    (q) => q.subLessonId === lesson.id
                  ).length;
                  return (
                    <div
                      key={lesson.id}
                      className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
                        <div>
                          <h2 className="font-display-g8 text-xl font-bold text-white">
                            {lesson.code}. {lesson.title}
                          </h2>
                          <p className="text-sm text-slate-400 mt-1">{lesson.summary}</p>
                        </div>
                        {lessonQsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => startAssessment(selectedChapter, 'practice', lesson)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lesson Drill ({lessonQsCount} Qs)</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-4">
                        {lesson.formulas.map((f, i) => (
                          <div key={i} className="bg-[#0B0F19] border border-slate-800 rounded-xl p-5 space-y-3">
                            <div className="text-xs font-semibold text-sky-400 uppercase tracking-wide">
                              {f.title}
                            </div>
                            <div className="bg-[#111827] border border-slate-800 rounded-lg px-4 py-3 font-math text-sm md:text-base font-semibold text-white">
                              {f.expression}
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">{f.notes}</p>
                            <div className="pt-3 border-t border-slate-800/80 text-xs space-y-1.5">
                              <div className="text-slate-300">
                                <span className="font-semibold text-slate-100">Worked Example: </span>
                                {f.example.problem}
                              </div>
                              <div className="font-math text-emerald-400">
                                Derivation: {f.example.solution}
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

        {/* VIEW 3: ASSESSMENT ENGINE (PRACTICE & EXAM MODES) */}
        {view === 'quiz' && quizQuestions.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Main Question Stage */}
            <div className="lg:col-span-8 space-y-5">
              <div className="bg-[#111827] border border-slate-800 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setView('curriculum')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Exit Assessment</span>
                </button>
                <div className="flex items-center gap-4 text-xs font-math tabular-nums">
                  <span className="text-sky-400 font-semibold">
                    {assessmentStyle === 'exam' ? 'Exam Simulation' : 'Practice Mode'}
                  </span>
                  <span className="text-slate-300">
                    {Object.keys(answers).length}/{quizQuestions.length} Answered
                  </span>
                  <span className="text-slate-300">{formatDuration(elapsedSeconds)}</span>
                </div>
              </div>

              {(() => {
                const q = quizQuestions[currentIdx];
                const letters = ['A', 'B', 'C', 'D'];
                const selectedOpt = answers[q.id];
                const isChecked = assessmentStyle === 'practice' && Boolean(checkedMap[q.id]);
                const isCorrect = isChecked && selectedOpt === q.correctIndex;

                return (
                  <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-math text-slate-400">
                        Ch {selectedChapter.number} · Section {q.subLessonCode} · {q.difficulty}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFlag(q.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          flaggedMap[q.id]
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>{flaggedMap[q.id] ? 'Flagged' : 'Flag'}</span>
                      </button>
                    </div>

                    <h2 className="font-display-g8 text-lg md:text-2xl font-bold text-white leading-snug">
                      <span className="font-math text-sky-400 mr-2">Q{currentIdx + 1}.</span>
                      {q.prompt}
                    </h2>

                    <div className="space-y-3">
                      {q.options.map((opt, idx) => {
                        const isPicked = selectedOpt === idx;
                        const isRight = idx === q.correctIndex;

                        let style =
                          'bg-[#0B0F19] border border-slate-800 hover:border-slate-600 text-slate-200';
                        if (isChecked) {
                          if (isRight) {
                            style = 'bg-emerald-950/60 border border-emerald-500 text-emerald-200';
                          } else if (isPicked && !isRight) {
                            style = 'bg-rose-950/60 border border-rose-500 text-rose-200';
                          } else {
                            style = 'bg-[#0B0F19] border border-slate-800/60 text-slate-500';
                          }
                        } else if (isPicked) {
                          style = 'bg-sky-950/60 border border-sky-400 text-white';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={isChecked}
                            onClick={() => selectOption(q.id, idx)}
                            className={`w-full text-left px-4 py-3.5 rounded-xl text-sm md:text-base transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${style}`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center font-math text-xs font-bold text-slate-300 shrink-0">
                                {letters[idx]}
                              </span>
                              <span className="font-math">{opt}</span>
                            </div>
                            {isChecked && isRight && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Verified</span>
                              </span>
                            )}
                            {isChecked && isPicked && !isRight && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 shrink-0">
                                <XCircle className="w-4 h-4" />
                                <span>Incorrect</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isChecked && (
                      <div
                        className={`rounded-xl p-4 border ${
                          isCorrect
                            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-100'
                            : 'bg-slate-900 border-slate-700 text-slate-200'
                        }`}
                      >
                        <div className="text-xs font-bold uppercase tracking-wide mb-1 text-sky-400">
                          Algebraic Derivation
                        </div>
                        <p className="text-sm font-math leading-relaxed">{q.explanation}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        disabled={currentIdx === 0}
                        onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Previous</span>
                      </button>

                      <div className="flex items-center gap-2.5">
                        {assessmentStyle === 'practice' && !isChecked && (
                          <button
                            type="button"
                            disabled={selectedOpt === undefined}
                            onClick={() => checkPracticeQuestion(q.id)}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold rounded-lg cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                          >
                            Check Solution
                          </button>
                        )}

                        {currentIdx + 1 < quizQuestions.length ? (
                          <button
                            type="button"
                            onClick={() => setCurrentIdx((p) => p + 1)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Next Question</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={submitAssessment}
                            className="inline-flex items-center gap-1.5 px-5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Submit Assessment</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Question Matrix Navigator */}
            <aside className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="font-display-g8 text-sm font-bold text-white">
                  Question Navigator
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedChapter.title}
                  {quizLessonCode ? ` · ${quizLessonCode}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {quizQuestions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = answers[q.id] !== undefined;
                  const isFlagged = flaggedMap[q.id];
                  let tileStyle = 'bg-[#0B0F19] border-slate-800 text-slate-400';
                  if (isCurrent) {
                    tileStyle = 'bg-sky-500 text-slate-950 border-sky-400 font-bold';
                  } else if (isFlagged) {
                    tileStyle = 'bg-amber-500/20 border-amber-500/60 text-amber-300';
                  } else if (isAnswered) {
                    tileStyle = 'bg-slate-800 border-slate-600 text-white';
                  }
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-10 rounded-lg border font-math text-xs transition-colors cursor-pointer ${tileStyle}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={submitAssessment}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Finish &amp; Generate Report
              </button>
            </aside>
          </div>
        )}

        {/* VIEW 4: DIAGNOSTIC PERFORMANCE REPORT */}
        {view === 'report' && (
          <div className="space-y-8">
            {latestAttempt && (
              <section className="bg-[#111827] border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
                  <div>
                    <p className="text-xs font-math font-semibold text-sky-400 uppercase tracking-wide">
                      Diagnostic Assessment Report · Chapter {latestAttempt.topicNumber}
                    </p>
                    <h1 className="font-display-g8 text-2xl md:text-3xl font-extrabold text-white mt-1">
                      {latestAttempt.topicTitle}
                      {latestAttempt.subLessonCode ? ` · Section ${latestAttempt.subLessonCode}` : ''}
                    </h1>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Grade Band</div>
                    <div className="font-display-g8 text-3xl font-extrabold text-emerald-400">
                      {getGrade8Band(latestAttempt.accuracy)}
                    </div>
                  </div>
                </div>

                {/* 4 KPI Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400">Raw Score</div>
                    <div className="font-math text-2xl font-bold text-white mt-1">
                      {latestAttempt.score} / {latestAttempt.total}
                    </div>
                  </div>
                  <div className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400">Accuracy</div>
                    <div className="font-math text-2xl font-bold text-sky-400 mt-1">
                      {latestAttempt.accuracy}%
                    </div>
                  </div>
                  <div className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400">Total Duration</div>
                    <div className="font-math text-2xl font-bold text-white mt-1">
                      {formatDuration(latestAttempt.timeSeconds)}
                    </div>
                  </div>
                  <div className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4">
                    <div className="text-xs text-slate-400">Avg Pace / Question</div>
                    <div className="font-math text-2xl font-bold text-emerald-400 mt-1">
                      {Math.round(latestAttempt.timeSeconds / latestAttempt.total)}s
                    </div>
                  </div>
                </div>

                {/* Sub-lesson Diagnostic Breakdown */}
                {(() => {
                  const ch = GRADE8_CURRICULUM.find((c) => c.id === latestAttempt.topicId);
                  if (!ch) return null;
                  const qsInAttempt = ch.questions.filter((q) =>
                    latestAttempt.questionIds.includes(q.id)
                  );
                  return (
                    <div className="space-y-5">
                      <h2 className="font-display-g8 text-lg font-bold text-white">
                        Sub-Lesson Diagnostic Matrix
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {ch.subLessons.map((sub) => {
                          const subQs = qsInAttempt.filter((q) => q.subLessonId === sub.id);
                          if (subQs.length === 0) return null;
                          const subCorrect = subQs.filter(
                            (q) => latestAttempt.answers[q.id] === q.correctIndex
                          ).length;
                          const pct = Math.round((subCorrect / subQs.length) * 100);
                          return (
                            <div
                              key={sub.id}
                              className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4"
                            >
                              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                                <span className="text-slate-200">{sub.code} {sub.title}</span>
                                <span className="font-math text-sky-400">
                                  {subCorrect}/{subQs.length} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${pct >= 70 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Question Audit Log */}
                      <h2 className="font-display-g8 text-lg font-bold text-white pt-3">
                        Question Audit Log &amp; Derivations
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
                                  ? 'bg-emerald-950/20 border-emerald-500/30'
                                  : 'bg-rose-950/20 border-rose-500/30'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="text-sm font-semibold text-white">
                                  <span className="font-math text-slate-400 mr-2">Q{i + 1}.</span>
                                  {q.prompt}
                                </div>
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                                    right ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {right ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                  <span>{right ? 'Correct' : 'Missed'}</span>
                                </span>
                              </div>
                              <div className="mt-2 flex flex-wrap gap-4 text-xs font-math">
                                <span className={right ? 'text-emerald-300' : 'text-rose-300'}>
                                  Your Answer: {userAns !== undefined ? q.options[userAns] : 'Unanswered'}
                                </span>
                                {!right && (
                                  <span className="text-emerald-300 font-semibold">
                                    Expected: {q.options[q.correctIndex]}
                                  </span>
                                )}
                              </div>
                              <p className="mt-2 text-xs text-slate-400 font-math leading-relaxed">
                                {q.explanation}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      const ch = GRADE8_CURRICULUM.find((c) => c.id === latestAttempt.topicId);
                      if (ch) startAssessment(ch, assessmentStyle);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retake Chapter</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('curriculum')}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Return to Curriculum
                  </button>
                </div>
              </section>
            )}

            {/* Cumulative Grade 8 Transcript */}
            <section className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-sky-400" aria-hidden="true" />
                  <div>
                    <h2 className="font-display-g8 text-lg font-bold text-white">
                      Grade 8 Cumulative Mastery Transcript
                    </h2>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {summaryMetrics.completedChapters} of {GRADE8_CURRICULUM.length} Chapters Assessed · Mean Accuracy {summaryMetrics.meanAccuracy}%
                    </p>
                  </div>
                </div>
                {g8Attempts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearProgress();
                      setLatestAttempt(null);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-300 bg-rose-950/50 border border-rose-500/30 hover:bg-rose-950 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Clear Grade 8 History
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs text-slate-400">
                      <th className="py-2.5 pr-4">Ch</th>
                      <th className="py-2.5 pr-4">Chapter Title</th>
                      <th className="py-2.5 pr-4">Best Accuracy</th>
                      <th className="py-2.5 pr-4">Band</th>
                      <th className="py-2.5 text-right">Assessment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 tabular-nums">
                    {GRADE8_CURRICULUM.map((ch) => {
                      const st = chapterStats[ch.id];
                      return (
                        <tr key={ch.id}>
                          <td className="py-3 pr-4 font-math text-xs text-slate-500">
                            {ch.number.toString().padStart(2, '0')}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-slate-100">{ch.title}</td>
                          <td className="py-3 pr-4 font-math text-xs text-sky-400">
                            {st.attemptsCount > 0 ? `${st.bestAccuracy}%` : '—'}
                          </td>
                          <td className="py-3 pr-4 font-math text-xs text-emerald-400">
                            {st.band}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => startAssessment(ch, 'exam')}
                              className="text-xs font-semibold text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                            >
                              {st.attemptsCount > 0 ? 'Re-assess 20 Qs' : 'Start 20 Qs'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
