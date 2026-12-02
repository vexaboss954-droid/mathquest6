import React from 'react';
import { ArrowRight, ExternalLink, BookOpen, Gamepad2, GraduationCap, Compass } from 'lucide-react';
import { QuizAttempt } from '../types/curriculum';
import { GRADE6_CURRICULUM, GRADE8_CURRICULUM } from '../data/curriculum';

interface PortalLandingProps {
  attempts: QuizAttempt[];
}

export const PortalLanding: React.FC<PortalLandingProps> = ({ attempts }) => {
  const g6Attempts = attempts.filter((a) => a.grade === '6');
  const g8Attempts = attempts.filter((a) => a.grade === '8');
  const g6TotalQs = GRADE6_CURRICULUM.reduce((sum, t) => sum + t.questions.length, 0);
  const g8TotalQs = GRADE8_CURRICULUM.reduce((sum, c) => sum + c.questions.length, 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display-g8 text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Mathematics Websites
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="/grade6/"
              className="hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
            >
              QuestMath 6
            </a>
            <a
              href="/grade8/"
              className="hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              Axiom 8
            </a>
            <a
              href="#directory"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Syllabi
            </a>
          </nav>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/grade8/"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Visit Axiom 8
            </a>
          </div>
        </div>
      </header>

      {/* Main Directory */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 md:py-14 flex flex-col gap-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase mb-2">
            Two Standalone Websites · Independent URLs
          </p>
          <h1 className="font-display-g8 text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 text-balance leading-tight">
            Open Grade 6 or Grade 8 as Separate Websites
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            QuestMath 6 and Axiom 8 run as completely separate web applications at their own dedicated URLs, each with its own design, formulas, 20-question topic quizzes, and performance reports.
          </p>
        </div>

        <section id="directory" className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Grade 6 Standalone Website */}
          <article className="bg-[#FFFDF7] border-2 border-slate-900/15 rounded-2xl shadow-[0_6px_0_#CBD5E1] overflow-hidden flex flex-col">
            <div className="relative h-60 bg-emerald-100 overflow-hidden">
              <img
                src="/src/assets/images/portal_grade6_quest_1796208276585.jpg"
                alt="QuestMath 6 floating mathematical islands game world"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-emerald-200 font-math">
                    /grade6/ · Arcade Adventure Website
                  </p>
                  <h2 className="font-display-g6 text-2xl md:text-3xl font-extrabold tracking-tight">
                    QuestMath 6
                  </h2>
                </div>
                <Gamepad2 className="w-7 h-7 text-amber-300 shrink-0" aria-hidden="true" />
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 tabular-nums mb-3">
                  <span>{GRADE6_CURRICULUM.length} Quest Stages</span>
                  <span aria-hidden="true">·</span>
                  <span>{g6TotalQs} Questions</span>
                  <span aria-hidden="true">·</span>
                  <span>XP, Streaks &amp; Stars</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Standalone game-styled website for Grade 6 with XP levels, combo streaks, star ratings, interactive fraction &amp; geometry visuals, and synthesized audio feedback.
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {g6Attempts.length > 0
                    ? `${g6Attempts.length} quest${g6Attempts.length === 1 ? '' : 's'} completed`
                    : 'Includes Primes & HCF/LCM, Fractions, Decimals, Integers, Estimation, Algebra, Equations, Percentage, Ratio, Geometry, Polygons, Area, and Statistics.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <a
                  href="/grade6/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border-2 border-slate-200 hover:border-slate-300 text-slate-700 font-semibold text-xs rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href="/grade6/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-display-g6 font-bold text-sm rounded-xl shadow-[0_3px_0_#047857] active:translate-y-0.5 transition-all whitespace-nowrap shrink-0"
                >
                  <span>Open Grade 6 Website</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </article>

          {/* Grade 8 Standalone Website */}
          <article className="bg-[#0B0F19] text-slate-100 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="relative h-60 bg-slate-900 overflow-hidden">
              <img
                src="/src/assets/images/portal_grade8_studio_1796208276852.jpg"
                alt="Axiom 8 dark technical wireframe geometry and parabolic curve"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/40 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-wide text-sky-400 font-math">
                    /grade8/ · Quantitative Studio Website
                  </p>
                  <h2 className="font-display-g8 text-2xl md:text-3xl font-extrabold tracking-tight">
                    Axiom 8
                  </h2>
                </div>
                <GraduationCap className="w-7 h-7 text-sky-400 shrink-0" aria-hidden="true" />
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400 tabular-nums mb-3">
                  <span>{GRADE8_CURRICULUM.length} Core Chapters</span>
                  <span aria-hidden="true">·</span>
                  <span>35 Sub-Lessons</span>
                  <span aria-hidden="true">·</span>
                  <span>{g8TotalQs} Questions</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed mb-4">
                  Standalone dark-slate Grade 8 studio featuring live curve plotters, 3D solid explorers, timed Exam &amp; Practice modes, and diagnostic audit reports.
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {g8Attempts.length > 0
                    ? `${g8Attempts.length} assessment${g8Attempts.length === 1 ? '' : 's'} logged`
                    : 'Includes Algebraic Fractions, Quadratics, Indices & Surds, Standard Form, Coordinate Geometry, Cubic/Exponential/Rational Graphs, 3D Solids, and Averages.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <a
                  href="/grade8/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-700 hover:border-slate-500 text-slate-300 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href="/grade8/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-display-g8 font-bold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Grade 8 Website</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200">
          <div className="flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Separate HTML Entry Points</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Each website is served from its own dedicated page (/grade6/ and /grade8/) with independent navigation and styling.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Compass className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">20 Questions Per Topic</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Every topic in Grade 6 (260 questions) and chapter in Grade 8 (160 questions) includes full formulas and 20 quiz questions.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <GraduationCap className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">End-of-Quiz Reports</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Each website generates detailed scorecards, sub-lesson accuracy breakdowns, and worked solutions.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
