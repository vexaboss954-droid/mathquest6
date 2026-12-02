import React, { useState } from 'react';

interface MathDiagramProps {
  type: string;
  theme: 'light-game' | 'dark-studio';
}

export const MathDiagram: React.FC<MathDiagramProps> = ({ type, theme }) => {
  const isDark = theme === 'dark-studio';
  const [paramA, setParamA] = useState<number>(1);
  const [paramB, setParamB] = useState<number>(0);
  const [fracNum, setFracNum] = useState<number>(3);
  const [fracDen, setFracDen] = useState<number>(4);
  const [radiusVal, setRadiusVal] = useState<number>(5);

  const bgClass = isDark
    ? 'bg-[#0F172A] border border-slate-800 text-slate-200'
    : 'bg-slate-50 border-2 border-slate-200 text-slate-800';

  const strokePrimary = isDark ? '#38BDF8' : '#059669';
  const strokeSecondary = isDark ? '#34D399' : '#2563EB';
  const strokeMuted = isDark ? '#334155' : '#CBD5E1';
  const textFill = isDark ? '#E2E8F0' : '#1E293B';
  const subTextFill = isDark ? '#94A3B8' : '#475569';

  // Grade 8 Interactive Quadratic / Function Plotter
  if (type === 'quadratic' || type === 'functions' || type === 'coordinate') {
    const width = 320;
    const height = 200;
    const cx = width / 2;
    const cy = height / 2;
    const scale = 22;

    const points: string[] = [];
    for (let px = -6; px <= 6; px += 0.25) {
      let py = 0;
      if (type === 'quadratic') {
        py = paramA * px * px * 0.35 + paramB * 0.5;
      } else if (type === 'coordinate') {
        py = (paramA * 0.7) * px + paramB * 0.8;
      } else {
        // cubic / reciprocal blend
        py = paramA >= 0 ? (px * px * px) * 0.08 + paramB * 0.5 : (Math.abs(px) > 0.35 ? (2 / px) : NaN);
      }
      if (Number.isFinite(py) && Math.abs(py) < 5.5) {
        const sx = cx + px * scale;
        const sy = cy - py * scale;
        points.push(`${points.length === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
      }
    }

    return (
      <div className={`rounded-xl p-4 ${bgClass}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold tracking-wide uppercase opacity-75">
            {type === 'quadratic'
              ? 'Interactive Parabola Lab'
              : type === 'coordinate'
              ? 'Interactive Line Equation'
              : 'Interactive Function Curve'}
          </span>
          <span className="font-math text-xs text-sky-400">
            {type === 'quadratic'
              ? `y = ${(paramA * 0.5).toFixed(1)}x² ${paramB >= 0 ? '+' : '−'} ${Math.abs(paramB).toFixed(0)}`
              : type === 'coordinate'
              ? `y = ${(paramA * 0.7).toFixed(1)}x ${paramB >= 0 ? '+' : '−'} ${Math.abs(paramB * 0.8).toFixed(1)}`
              : paramA >= 0
              ? `y = 0.08x³ ${paramB >= 0 ? '+' : '−'} ${Math.abs(paramB * 0.5).toFixed(1)}`
              : 'y = 2 / x'}
          </span>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 rounded-lg overflow-hidden">
          {/* Grid lines */}
          {[-4, -2, 0, 2, 4].map((g) => (
            <g key={g}>
              <line
                x1={cx + g * scale}
                y1={8}
                x2={cx + g * scale}
                y2={height - 8}
                stroke={strokeMuted}
                strokeWidth={g === 0 ? 1.5 : 0.6}
                strokeOpacity={g === 0 ? 0.9 : 0.45}
              />
              <line
                x1={12}
                y1={cy + g * scale}
                x2={width - 12}
                y2={cy + g * scale}
                stroke={strokeMuted}
                strokeWidth={g === 0 ? 1.5 : 0.6}
                strokeOpacity={g === 0 ? 0.9 : 0.45}
              />
            </g>
          ))}
          <text x={width - 20} y={cy - 6} fill={subTextFill} fontSize="10" className="font-math">x</text>
          <text x={cx + 6} y={18} fill={subTextFill} fontSize="10" className="font-math">y</text>
          {points.length > 1 && (
            <path
              d={points.join(' ')}
              fill="none"
              stroke={strokePrimary}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </svg>
        <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="flex justify-between font-math">
              <span>{type === 'coordinate' ? 'Gradient (m)' : 'Curve Factor (a)'}</span>
              <span>{paramA}</span>
            </span>
            <input
              type="range"
              min={-3}
              max={3}
              step={1}
              value={paramA}
              onChange={(e) => setParamA(Number(e.target.value) || 1)}
              className="accent-sky-400 cursor-pointer"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex justify-between font-math">
              <span>Vertical Shift (c)</span>
              <span>{paramB}</span>
            </span>
            <input
              type="range"
              min={-3}
              max={3}
              step={1}
              value={paramB}
              onChange={(e) => setParamB(Number(e.target.value))}
              className="accent-emerald-400 cursor-pointer"
            />
          </label>
        </div>
      </div>
    );
  }

  // Grade 8 3D Solids (Pyramids, Cones, Spheres)
  if (type === 'solids') {
    const volCone = ((1 / 3) * Math.PI * radiusVal * radiusVal * 9).toFixed(1);
    const volSphere = ((4 / 3) * Math.PI * Math.pow(radiusVal, 3)).toFixed(1);
    return (
      <div className={`rounded-xl p-4 ${bgClass}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold tracking-wide uppercase opacity-75">
            3D Solids Dimension Explorer
          </span>
          <span className="font-math text-xs text-sky-400">r = {radiusVal} cm · h = 9 cm</span>
        </div>
        <svg viewBox="0 0 320 155" className="w-full h-36">
          {/* Cone */}
          <ellipse cx="75" cy="120" rx="34" ry="11" fill="none" stroke={strokePrimary} strokeWidth="1.8" />
          <line x1="41" y1="120" x2="75" y2="28" stroke={strokePrimary} strokeWidth="1.8" />
          <line x1="109" y1="120" x2="75" y2="28" stroke={strokePrimary} strokeWidth="1.8" />
          <line x1="75" y1="28" x2="75" y2="120" stroke={strokeSecondary} strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="75" y1="120" x2="109" y2="120" stroke={strokeSecondary} strokeWidth="1.4" />
          <text x="68" y="144" fill={subTextFill} fontSize="10" className="font-math">Cone</text>
          <text x="88" y="114" fill={textFill} fontSize="10" className="font-math">r</text>
          <text x="64" y="80" fill={textFill} fontSize="10" className="font-math">h</text>

          {/* Square Pyramid */}
          <polygon points="150,124 198,124 214,108 166,108" fill="none" stroke={strokeMuted} strokeWidth="1.4" />
          <line x1="150" y1="124" x2="182" y2="32" stroke={strokePrimary} strokeWidth="1.8" />
          <line x1="198" y1="124" x2="182" y2="32" stroke={strokePrimary} strokeWidth="1.8" />
          <line x1="214" y1="108" x2="182" y2="32" stroke={strokePrimary} strokeWidth="1.8" />
          <line x1="182" y1="32" x2="182" y2="116" stroke={strokeSecondary} strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="158" y="144" fill={subTextFill} fontSize="10" className="font-math">Pyramid</text>

          {/* Sphere */}
          <circle cx="268" cy="76" r="38" fill="none" stroke={strokePrimary} strokeWidth="1.8" />
          <ellipse cx="268" cy="76" rx="38" ry="12" fill="none" stroke={strokeSecondary} strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="268" y1="76" x2="306" y2="76" stroke={strokeSecondary} strokeWidth="1.5" />
          <text x="283" y="71" fill={textFill} fontSize="10" className="font-math">r</text>
          <text x="248" y="144" fill={subTextFill} fontSize="10" className="font-math">Sphere</text>
        </svg>
        <div className="mt-2 flex flex-col gap-2 text-xs">
          <label className="flex items-center justify-between gap-4">
            <span className="font-math whitespace-nowrap">Radius r: {radiusVal} cm</span>
            <input
              type="range"
              min={2}
              max={10}
              value={radiusVal}
              onChange={(e) => setRadiusVal(Number(e.target.value))}
              className="w-40 accent-sky-400 cursor-pointer"
            />
          </label>
          <div className="flex justify-between font-math text-[11px] text-slate-400">
            <span>Cone V = {volCone} cm³</span>
            <span>Sphere V = {volSphere} cm³</span>
          </div>
        </div>
      </div>
    );
  }

  // Grade 6 Interactive Fraction Visualizer
  if (type === 'fractions' || type === 'ratio' || type === 'percentage') {
    const pct = Math.round((fracNum / fracDen) * 100);
    return (
      <div className={`rounded-xl p-4 ${bgClass}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
            Interactive Fraction &amp; Percent Bar
          </span>
          <span className="font-math text-sm font-bold text-slate-900">
            {fracNum}/{fracDen} = {pct}%
          </span>
        </div>
        <div className="grid grid-cols-12 gap-1 h-9 my-3">
          {Array.from({ length: fracDen }).map((_, idx) => (
            <div
              key={idx}
              style={{ gridColumn: `span ${Math.floor(12 / fracDen) || 1} / span ${Math.floor(12 / fracDen) || 1}` }}
              className={`rounded-md border-2 transition-colors ${
                idx < fracNum
                  ? 'bg-emerald-500 border-emerald-700'
                  : 'bg-white border-slate-300'
              }`}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="font-math font-semibold">Numerator: {fracNum}</span>
            <input
              type="range"
              min={1}
              max={fracDen}
              value={fracNum}
              onChange={(e) => setFracNum(Number(e.target.value))}
              className="accent-emerald-600 cursor-pointer"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-math font-semibold">Denominator: {fracDen}</span>
            <input
              type="range"
              min={2}
              max={6}
              value={fracDen}
              onChange={(e) => {
                const nextDen = Number(e.target.value);
                setFracDen(nextDen);
                if (fracNum > nextDen) setFracNum(nextDen);
              }}
              className="accent-blue-600 cursor-pointer"
            />
          </label>
        </div>
      </div>
    );
  }

  // Grade 6 Geometry / Angles / Circles / Polygons
  if (type === 'geometry' || type === 'polygons' || type === 'area') {
    return (
      <div className={`rounded-xl p-4 ${bgClass}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
            Visual Geometry Blueprint
          </span>
          <span className="font-math text-xs text-slate-600">Angles &amp; Shapes</span>
        </div>
        <svg viewBox="0 0 320 130" className="w-full h-32">
          {/* Parallel lines + transversal */}
          <line x1="15" y1="35" x2="135" y2="35" stroke={strokePrimary} strokeWidth="2.5" />
          <line x1="15" y1="90" x2="135" y2="90" stroke={strokePrimary} strokeWidth="2.5" />
          <line x1="40" y1="115" x2="115" y2="10" stroke={strokeSecondary} strokeWidth="2.2" />
          <text x="88" y="30" fill={textFill} fontSize="11" className="font-math">a</text>
          <text x="58" y="84" fill={textFill} fontSize="11" className="font-math">b</text>
          <text x="15" y="122" fill={subTextFill} fontSize="10" className="font-math">a = b (alternate)</text>

          {/* Circle & Trapezium */}
          <circle cx="245" cy="62" r="42" fill="none" stroke={strokePrimary} strokeWidth="2.5" />
          <line x1="245" y1="62" x2="287" y2="62" stroke={strokeSecondary} strokeWidth="2.2" />
          <circle cx="245" cy="62" r="3" fill={strokeSecondary} />
          <text x="260" y="56" fill={textFill} fontSize="11" className="font-math">r</text>
          <text x="215" y="122" fill={subTextFill} fontSize="10" className="font-math">C = 2πr · A = πr²</text>
        </svg>
      </div>
    );
  }

  // Default precision formula / statistics / algebra visual
  return (
    <div className={`rounded-xl p-4 ${bgClass}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wide opacity-75">
          Concept Visual Reference
        </span>
        <span className="font-math text-xs opacity-75">Model View</span>
      </div>
      <svg viewBox="0 0 320 110" className="w-full h-24">
        {[28, 52, 74, 42, 64, 86, 48].map((h, i) => (
          <rect
            key={i}
            x={26 + i * 40}
            y={96 - h}
            width="24"
            height={h}
            rx="4"
            fill={i % 2 === 0 ? strokePrimary : strokeSecondary}
            fillOpacity={0.85}
          />
        ))}
        <line x1="16" y1="96" x2="304" y2="96" stroke={strokeMuted} strokeWidth="1.5" />
      </svg>
    </div>
  );
};
