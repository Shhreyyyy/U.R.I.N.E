import { useId, type CSSProperties, type ReactNode } from 'react';
import {
  Activity,
  Crosshair,
  Cpu,
  Gauge,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Volume2,
  Waves,
  Wind,
} from 'lucide-react';
import type { HudSnapshot, SimConfig, SimPhase, TelemetrySample } from '../sim/physicsEngine';
import { DEFAULT_CONFIG } from '../sim/physicsEngine';

function PanelTitle({
  icon,
  title,
  right,
}: {
  icon: ReactNode;
  title: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-cyan-300/10 px-3 py-2">
      <div className="flex items-center gap-2 text-cyan-200/90">
        <span className="text-cyan-400/80">{icon}</span>
        <span className="font-display text-[10px] font-semibold tracking-[0.2em] text-cyan-100/90">{title}</span>
      </div>
      {right}
    </div>
  );
}

function KeyCap({ children, tone = 'cyan' }: { children: ReactNode; tone?: 'cyan' | 'amber' | 'slate' }) {
  const palette =
    tone === 'amber'
      ? 'border-amber-300/55 bg-amber-400/10 text-amber-200'
      : tone === 'slate'
        ? 'border-slate-500/50 bg-slate-600/20 text-slate-300'
        : 'border-cyan-300/35 bg-cyan-400/[0.08] text-cyan-100';
  return (
    <kbd
      className={`keycap inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-[3px] border px-1 text-[8.5px] font-bold leading-none tracking-normal ${palette}`}
    >
      {children}
    </kbd>
  );
}

function Toggle({
  checked,
  onChange,
  accent = '#39e6ff',
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  accent?: string;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`toggle-track relative h-[22px] w-[44px] shrink-0 rounded-sm border ${
        checked ? '' : 'border-slate-500/80 bg-slate-700/50'
      } ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
      style={
        checked
          ? {
              borderColor: accent,
              backgroundColor: `${accent}2e`,
              boxShadow: `0 0 14px ${accent}55, inset 0 0 8px ${accent}22`,
            }
          : undefined
      }
    >
      <span
        className="toggle-knob absolute top-[3px] h-[14px] w-[14px] rounded-[2px]"
        style={{
          left: 3,
          transform: checked ? 'translateX(22px) rotate(45deg)' : 'translateX(0) rotate(45deg)',
          backgroundColor: checked ? accent : '#64748b',
          boxShadow: checked ? `0 0 10px ${accent}` : 'none',
        }}
      />
    </button>
  );
}

interface ChartPoint {
  x: number;
  y: number;
  v: number;
}

function buildRuns(pts: ChartPoint[], pred: (v: number) => boolean): string[] {
  const runs: string[] = [];
  let cur: ChartPoint[] = [];
  const flush = () => {
    if (cur.length >= 2) {
      runs.push(cur.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
    }
    cur = [];
  };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (pred(p.v)) {
      if (cur.length === 0 && i > 0) cur.push(pts[i - 1]);
      cur.push(p);
    } else if (cur.length > 0) {
      cur.push(p);
      flush();
    }
  }
  flush();
  return runs;
}

function LiveChart({
  title,
  samples,
  pick,
  color,
  valueText,
  valueColor,
  yMaxFn,
  clearanceMode = false,
  running,
}: {
  title: string;
  samples: TelemetrySample[];
  pick: (s: TelemetrySample) => number;
  color: string;
  valueText: string;
  valueColor?: string;
  yMaxFn: (dataMax: number) => number;
  clearanceMode?: boolean;
  running: boolean;
}) {
  const rawId = useId();
  const gradId = `chart-grad-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  const W = 360;
  const H = 112;
  const L = 34;
  const R = 8;
  const T = 12;
  const B = 18;
  const PW = W - L - R;
  const PH = H - T - B;

  const stride = Math.max(1, Math.ceil(samples.length / 320));
  const data = samples.filter((_, i) => i % stride === 0 || i === samples.length - 1);

  const lastT = data.length ? data[data.length - 1].t : 0;
  const xMax = Math.max(8, Math.ceil((lastT + 0.5) / 4) * 4);
  const dataMax = data.reduce((m, s) => Math.max(m, pick(s)), 0);
  const yMax = yMaxFn(dataMax);

  const toX = (t: number) => L + (Math.min(t, xMax) / xMax) * PW;
  const toY = (v: number) => T + PH - (Math.max(0, Math.min(yMax, v)) / yMax) * PH;

  const pts: ChartPoint[] = data.map((s) => {
    const v = Math.max(0, pick(s));
    return { x: toX(s.t), y: toY(v), v };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length >= 2
      ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(T + PH).toFixed(1)} L${pts[0].x.toFixed(1)},${(T + PH).toFixed(1)} Z`
      : '';
  const last = pts.length ? pts[pts.length - 1] : null;

  const yTicks = [0, 0.5, 1];
  const xTicks = [0, xMax / 2, xMax];

  return (
    <div className="rounded-sm border border-cyan-300/10 bg-[#040c16]/70 px-2 pb-1.5 pt-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block h-[6px] w-[6px] rotate-45"
            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
          />
          <span className="hud-label !tracking-[0.14em] !text-slate-300">{title}</span>
        </div>
        <span className="hud-value text-[11px] font-bold" style={{ color: valueColor ?? color }}>
          {valueText}
        </span>
      </div>
      <svg className="chart-svg block h-auto w-full" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.34" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <rect x={L} y={T} width={PW} height={PH} fill="rgba(6,20,34,0.55)" stroke="rgba(80,150,190,0.16)" strokeWidth="1" />
        {yTicks.map((f) => {
          const y = T + PH - f * PH;
          return (
            <g key={f}>
              <line x1={L} y1={y} x2={L + PW} y2={y} stroke="rgba(90,160,200,0.15)" strokeWidth="1" strokeDasharray={f === 0 ? undefined : '2 3'} />
              <text x={L - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#5d839c">
                {f === 0 ? '0' : f === 0.5 ? (yMax / 2).toFixed(yMax >= 20 ? 0 : 1) : yMax.toFixed(yMax >= 20 ? 0 : 1)}
              </text>
            </g>
          );
        })}
        {xTicks.map((t, i) => {
          const x = toX(t);
          return (
            <g key={i}>
              <line x1={x} y1={T} x2={x} y2={T + PH} stroke="rgba(90,160,200,0.09)" strokeWidth="1" />
              <text x={x} y={H - 5} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} fontSize="8.5" fill="#5d839c">
                {t.toFixed(0)}s
              </text>
            </g>
          );
        })}

        {clearanceMode && (
          <>
            <line x1={L} y1={toY(15)} x2={L + PW} y2={toY(15)} stroke="#ffb347" strokeOpacity="0.65" strokeWidth="1" strokeDasharray="4 3" />
            <text x={L + PW - 3} y={toY(15) - 3} textAnchor="end" fontSize="8" fill="#ffb347" fillOpacity="0.85">
              15 mm ADVISORY
            </text>
            <line x1={L} y1={toY(0)} x2={L + PW} y2={toY(0)} stroke="#ff4055" strokeOpacity="0.8" strokeWidth="1.2" />
            <text x={L + 4} y={toY(0) - 4} fontSize="8" fill="#ff6b7a" fillOpacity="0.9">
              0 mm RIM CONTACT
            </text>
          </>
        )}

        {pts.length >= 2 && (
          <>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={color} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
            {clearanceMode && (
              <>
                {buildRuns(pts, (v) => v < 15).map((d, i) => (
                  <path key={`amber-${i}`} d={d} fill="none" stroke="#ffb347" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                ))}
                {buildRuns(pts, (v) => v <= 0.011).map((d, i) => (
                  <path key={`red-${i}`} d={d} fill="none" stroke="#ff4055" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
                ))}
              </>
            )}
            {last && (
              <>
                <circle cx={last.x} cy={last.y} r={running ? 5.5 : 4} fill={valueColor ?? color} opacity="0.22" />
                <circle cx={last.x} cy={last.y} r="2.4" fill="#ffffff" stroke={valueColor ?? color} strokeWidth="1.4" />
              </>
            )}
          </>
        )}

        {pts.length < 2 && (
          <text x={L + PW / 2} y={T + PH / 2 + 3} textAnchor="middle" fontSize="9" fill="#4f738c" letterSpacing="1.5">
            AWAITING TELEMETRY STREAM
          </text>
        )}
      </svg>
    </div>
  );
}

function PidPanel({
  hud,
  phase,
  onToggle,
}: {
  hud: HudSnapshot;
  phase: SimPhase;
  onToggle: (v: boolean) => void;
}) {
  const enabled = hud.pidEnabled;
  const engaged = enabled && phase === 'running';
  const statusText = !enabled
    ? 'STANDBY // MANUAL BALLISTIC AIM'
    : engaged
      ? 'ENGAGED // CLOSED-LOOP TRIM ACTIVE'
      : phase === 'complete'
        ? 'RUN COMPLETE // CONTROLLER IDLE'
        : 'ARMED // FEED-FORWARD PRELOADED ON IGNITION';

  const rows: { axis: string; p: number; i: number; d: number; out: string }[] = [
    {
      axis: 'PITCH',
      p: hud.pid.pitchP,
      i: hud.pid.pitchI,
      d: hud.pid.pitchD,
      out: `${hud.pid.pitchTrimDeg >= 0 ? '+' : ''}${hud.pid.pitchTrimDeg.toFixed(2)}°`,
    },
    {
      axis: 'YAW',
      p: hud.pid.yawP,
      i: hud.pid.yawI,
      d: hud.pid.yawD,
      out: `${hud.pid.yawTrimDeg >= 0 ? '+' : ''}${hud.pid.yawTrimDeg.toFixed(2)}°`,
    },
    {
      axis: 'LEAN',
      p: hud.pid.leanP,
      i: hud.pid.leanI,
      d: hud.pid.leanD,
      out: `${(hud.pid.hipLeanM * 100).toFixed(1)} cm`,
    },
  ];

  return (
    <section className={`hud-panel ${enabled ? 'hud-panel-amber' : ''}`}>
      <div className="p-3">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onToggle(!enabled)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              onToggle(!enabled);
            }
          }}
          className={`btn-press group flex w-full cursor-pointer items-center gap-3 rounded-sm border px-3 py-2.5 text-left ${
            enabled
              ? 'border-amber-400/70 bg-amber-400/[0.08] shadow-[0_0_24px_rgba(255,179,71,0.16)] hover:bg-amber-400/[0.13]'
              : 'border-cyan-300/25 bg-cyan-400/[0.04] hover:border-cyan-300/50 hover:bg-cyan-400/[0.08]'
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border ${
              enabled ? 'border-amber-300/60 text-amber-300' : 'border-cyan-300/30 text-cyan-300/80'
            }`}
          >
            <Cpu size={18} strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[8.5px] font-semibold tracking-[0.2em] text-slate-400">
              AUTOPILOT SUBSYSTEM <KeyCap tone={enabled ? 'amber' : 'cyan'}>P</KeyCap>
            </span>
            <span
              className={`block font-display text-[11.5px] font-bold tracking-[0.08em] ${
                enabled ? 'text-amber-200' : 'text-cyan-50'
              }`}
            >
              ENGAGE PID AUTO-COMPENSATION
            </span>
          </span>
          <Toggle checked={enabled} onChange={onToggle} accent="#ffb347" label="Engage PID auto-compensation" />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[9px]">
          <span className={`flex items-center gap-1.5 font-semibold tracking-[0.1em] ${engaged ? 'text-amber-300' : enabled ? 'text-amber-200/80' : 'text-slate-500'}`}>
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${engaged ? 'blink-dot bg-amber-300' : enabled ? 'bg-amber-300/70' : 'bg-slate-600'}`} />
            {statusText}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          <div className="rounded-sm border border-cyan-300/10 bg-[#040c16]/70 px-1.5 py-1">
            <div className="hud-label !text-[8px]">Δ PITCH</div>
            <div className="hud-value text-[11px] font-bold text-amber-200">{hud.pid.pitchTrimDeg >= 0 ? '+' : ''}{hud.pid.pitchTrimDeg.toFixed(2)}°</div>
          </div>
          <div className="rounded-sm border border-cyan-300/10 bg-[#040c16]/70 px-1.5 py-1">
            <div className="hud-label !text-[8px]">Δ YAW</div>
            <div className="hud-value text-[11px] font-bold text-amber-200">{hud.pid.yawTrimDeg >= 0 ? '+' : ''}{hud.pid.yawTrimDeg.toFixed(2)}°</div>
          </div>
          <div className="rounded-sm border border-cyan-300/10 bg-[#040c16]/70 px-1.5 py-1">
            <div className="hud-label !text-[8px]">HIP LEAN</div>
            <div className="hud-value text-[11px] font-bold text-amber-200">{(hud.pid.hipLeanM * 100).toFixed(1)} cm</div>
          </div>
          <div className="rounded-sm border border-cyan-300/10 bg-[#040c16]/70 px-1.5 py-1">
            <div className="hud-label !text-[8px]">PRED MISS</div>
            <div
              className={`hud-value text-[11px] font-bold ${
                hud.pidErrorMm < 15 ? 'text-emerald-300' : hud.pidErrorMm < 45 ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {enabled ? `${hud.pidErrorMm.toFixed(1)} mm` : '—'}
            </div>
          </div>
        </div>

        <div className="mt-2 overflow-hidden rounded-sm border border-cyan-300/10">
          <table className="w-full border-collapse text-[9px]">
            <thead>
              <tr className="bg-cyan-950/40 text-slate-500">
                <th className="px-2 py-1 text-left font-medium tracking-[0.12em]">AXIS</th>
                <th className="px-1 py-1 text-right font-medium tracking-[0.1em]">P</th>
                <th className="px-1 py-1 text-right font-medium tracking-[0.1em]">I</th>
                <th className="px-1 py-1 text-right font-medium tracking-[0.1em]">D</th>
                <th className="px-2 py-1 text-right font-medium tracking-[0.1em]">OUTPUT</th>
              </tr>
            </thead>
            <tbody className="hud-value">
              {rows.map((r) => (
                <tr key={r.axis} className="border-t border-cyan-300/[0.07] bg-[#040c16]/50">
                  <td className="px-2 py-[3px] font-semibold tracking-[0.08em] text-slate-400">{r.axis}</td>
                  <td className="px-1 py-[3px] text-right text-slate-300">{enabled ? r.p.toFixed(2) : '—'}</td>
                  <td className="px-1 py-[3px] text-right text-slate-300">{enabled ? r.i.toFixed(2) : '—'}</td>
                  <td className="px-1 py-[3px] text-right text-slate-300">{enabled ? r.d.toFixed(3) : '—'}</td>
                  <td className="px-2 py-[3px] text-right font-semibold text-amber-200">{enabled ? r.out : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 text-[8.5px] leading-relaxed text-slate-500">
          Gain-scheduled PID converts predicted impact miss (m) into actuator-space error via numerical ballistic
          sensitivities, trimming pitch / yaw and hip lean in real time against pressure decay &amp; crosswind.
        </p>
      </div>
    </section>
  );
}

function formatCoriolisDrift(mm: number, enabled: boolean) {
  if (!enabled) return 'OFF';
  return mm < 0.1 ? `${(mm * 1000).toFixed(1)} µm` : `${mm.toFixed(2)} mm`;
}

function MetricTile({
  label,
  value,
  unit,
  sub,
  tone = 'cyan',
  big = false,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  tone?: 'cyan' | 'amber' | 'red' | 'green' | 'slate';
  big?: boolean;
}) {
  const toneMap = {
    cyan: { text: 'text-cyan-300', border: 'border-cyan-300/15', glow: 'bg-cyan-400' },
    amber: { text: 'text-amber-300', border: 'border-amber-300/30', glow: 'bg-amber-400' },
    red: { text: 'text-rose-400', border: 'border-rose-400/40', glow: 'bg-rose-500' },
    green: { text: 'text-emerald-300', border: 'border-emerald-300/25', glow: 'bg-emerald-400' },
    slate: { text: 'text-slate-300', border: 'border-slate-500/25', glow: 'bg-slate-500' },
  }[tone];

  return (
    <div className={`relative overflow-hidden rounded-sm border ${toneMap.border} bg-[#040c16]/75 px-2.5 py-2`}>
      <span className={`absolute left-0 top-0 h-full w-[2px] ${toneMap.glow} opacity-70`} />
      <div className="hud-label !text-[8px]">{label}</div>
      <div className={`hud-value mt-0.5 flex items-baseline gap-1 font-bold ${toneMap.text} ${big ? 'text-[22px] leading-none' : 'text-[17px] leading-none'}`}>
        {value}
        {unit && <span className="text-[9px] font-medium tracking-[0.06em] opacity-75">{unit}</span>}
      </div>
      {sub && <div className="mt-1 truncate text-[8.5px] tracking-[0.04em] text-slate-500">{sub}</div>}
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  keyHint,
  accent = '#39e6ff',
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  keyHint?: ReactNode;
  accent?: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className={disabled ? 'opacity-55' : ''}>
      <div className="flex items-baseline justify-between gap-2">
        <label className="flex min-w-0 items-center gap-1.5 hud-label !text-[8.5px] !text-slate-400">
          <span className="truncate">{label}</span>
          {keyHint && <span className="flex shrink-0 items-center gap-0.5">{keyHint}</span>}
        </label>
        <span className="hud-value shrink-0 text-[11px] font-bold" style={{ color: accent }}>
          {display}
        </span>
      </div>
      <input
        type="range"
        className="hud-range mt-1"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={label}
        style={{ '--pct': `${pct}%`, '--accent': accent } as CSSProperties}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {hint && <div className="-mt-0.5 text-[8.5px] leading-snug text-slate-500">{hint}</div>}
    </div>
  );
}

export interface TelemetryHUDProps {
  hud: HudSnapshot;
  samples: TelemetrySample[];
  config: SimConfig;
  phase: SimPhase;
  onConfigChange: (patch: Partial<SimConfig>) => void;
}

export default function TelemetryHUD({ hud, samples, config, phase, onConfigChange }: TelemetryHUDProps) {
  const running = phase === 'running';
  const clearance = phase === 'complete' ? hud.minClearanceMm : hud.currentClearanceMm;
  const splashValue = phase === 'complete' ? hud.peakSplashKE : hud.splashbackKE;
  const clearanceTone: 'cyan' | 'amber' | 'red' =
    phase === 'complete'
      ? clearance <= 0.05
        ? 'red'
        : clearance < 15
          ? 'amber'
          : 'cyan'
      : hud.alarmActive || hud.recentClip || clearance <= 0.05 || hud.minClearanceMm <= 0.05
        ? 'red'
        : clearance < 15 || hud.minClearanceMm < 15
          ? 'amber'
          : 'cyan';
  const clipTone: 'green' | 'amber' | 'red' = hud.clippingRatePct >= 1 ? 'red' : hud.clippingRatePct > 0 ? 'amber' : 'green';
  const splashTone: 'cyan' | 'amber' | 'red' = splashValue > 40 ? 'red' : splashValue > 15 ? 'amber' : 'cyan';

  const windAccent = Math.abs(config.windX) > 1.5 ? '#ffb347' : '#39e6ff';
  const rogueAccent = config.bifurcationProb > 0 ? '#ffb347' : '#39e6ff';

  return (
    <aside className="hud-scroll flex min-h-0 flex-col gap-2.5 overflow-y-auto border-l border-cyan-300/10 bg-[#050d17]/92 p-2.5">
      <PidPanel hud={hud} phase={phase} onToggle={(v) => onConfigChange({ pidEnabled: v })} />

      <section className="hud-panel">
        <PanelTitle
          icon={<Activity size={13} />}
          title="LIVE TELEMETRY"
          right={
            <span className="flex items-center gap-1.5 text-[8.5px] tracking-[0.12em] text-slate-500">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${running ? 'blink-dot bg-rose-400' : phase === 'complete' ? 'bg-cyan-300' : 'bg-slate-600'}`} />
              {running ? 'STREAMING' : phase === 'complete' ? 'FINAL' : 'PRE-FLIGHT'}
            </span>
          }
        />
        <div className="grid grid-cols-2 gap-1.5 p-2.5">
          <MetricTile
            label="RIM CLEARANCE"
            value={clearance.toFixed(1)}
            unit="mm"
            tone={clearanceTone}
            big
            sub={`MIN MARGIN ${(hud.minClearanceMm > 0 && isFinite(hud.minClearanceMm) ? hud.minClearanceMm : 0).toFixed(1)} mm`}
          />
          <MetricTile
            label="CLIPPING RATE"
            value={hud.clippingRatePct.toFixed(2)}
            unit="%"
            tone={clipTone}
            big
            sub={hud.alarmActive ? 'ALARM // ≥ 1.00% THRESHOLD' : 'ALARM THRESHOLD 1.00%'}
          />
          <MetricTile
            label="EXIT VELOCITY"
            value={hud.exitVelocity.toFixed(2)}
            unit="m/s"
            tone="cyan"
            sub={`PEAK ${hud.peakVelocity.toFixed(2)} m/s // BERNOULLI`}
          />
          <MetricTile
            label="BLADDER PRESSURE"
            value={hud.pressureKPa.toFixed(2)}
            unit="kPa"
            tone={hud.volumeFrac < 0.28 && running ? 'amber' : 'cyan'}
            sub={`VOL ${Math.round(hud.volumeMl)} / ${Math.round(hud.initialVolumeMl)} mL`}
          />
          <MetricTile
            label="SPLASHBACK KINETIC ENERGY"
            value={splashValue.toFixed(1)}
            unit="mJ"
            tone={splashTone}
            sub={`PEAK ${hud.peakSplashKE.toFixed(1)} mJ`}
          />
          <MetricTile
            label="ACOUSTIC SPL"
            value={hud.acousticDb.toFixed(1)}
            unit="dB"
            tone={hud.acousticDb > 65 ? 'amber' : 'cyan'}
            sub={hud.acousticDb <= 0 ? 'NO IMPACTS RESOLVED YET' : hud.acousticDb > 65 ? 'DEAD-CENTER WATER HIT' : 'MIXED WATER / PORCELAIN'}
          />
        </div>

        <div className="grid grid-cols-3 gap-x-3 gap-y-1.5 border-t border-cyan-300/10 bg-[#030a13]/70 px-2.5 py-2 text-[9px]">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">FLOW</span>
            <span className="hud-value font-semibold text-slate-200">{hud.flowRateMlPerSec.toFixed(1)} mL/s</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">WEBER</span>
            <span className="hud-value font-semibold text-slate-200">{hud.weber.toFixed(0)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">REYNOLDS</span>
            <span className="hud-value font-semibold text-slate-200">{hud.reynolds.toFixed(0)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">BREAKUP</span>
            <span className="hud-value font-semibold text-slate-200">{(hud.breakupLengthM * 100).toFixed(1)} cm</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">CORIOLIS</span>
            <span className="hud-value font-semibold text-slate-200">{formatCoriolisDrift(hud.coriolisDriftMm, config.coriolisEnabled)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">VOLUME</span>
            <span className="hud-value font-semibold text-slate-200">{(hud.volumeFrac * 100).toFixed(0)}%</span>
          </div>
        </div>
      </section>

      <section className="hud-panel">
        <PanelTitle
          icon={<Waves size={13} />}
          title="TELEMETRY GRAPHS"
          right={<span className="text-[8.5px] tracking-[0.1em] text-slate-500">SAMPLED 20 Hz</span>}
        />
        <div className="space-y-1.5 p-2.5">
          <LiveChart
            title="BLADDER PRESSURE // kPa"
            samples={samples}
            pick={(s) => s.pressure}
            color="#39e6ff"
            valueText={`${hud.pressureKPa.toFixed(2)} kPa`}
            yMaxFn={(m) => Math.max(8, Math.ceil((m * 1.12) / 2) * 2)}
            running={running}
          />
          <LiveChart
            title="RIM CLEARANCE MARGIN // mm"
            samples={samples}
            pick={(s) => s.clearance}
            color="#5fe9ff"
            valueText={`${clearance.toFixed(1)} mm`}
            valueColor={clearanceTone === 'red' ? '#ff5b6c' : clearanceTone === 'amber' ? '#ffb347' : '#8ef0ff'}
            yMaxFn={(m) => Math.max(40, Math.ceil((m * 1.12) / 10) * 10)}
            clearanceMode
            running={running}
          />
          <LiveChart
            title="SPLASHBACK KINETIC ENERGY // mJ"
            samples={samples}
            pick={(s) => s.splash}
            color="#ffb347"
            valueText={`${splashValue.toFixed(1)} mJ`}
            valueColor={splashTone === 'red' ? '#ff5b6c' : '#ffb347'}
            yMaxFn={(m) => Math.max(20, Math.ceil((m * 1.15) / 10) * 10)}
            running={running}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[8px] tracking-[0.06em] text-slate-500">
            <span className="flex items-center gap-1"><span className="inline-block h-[2px] w-3 bg-[#5fe9ff]" /> ≥ 15 mm NOMINAL</span>
            <span className="flex items-center gap-1"><span className="inline-block h-[2px] w-3 bg-[#ffb347]" /> &lt; 15 mm ADVISORY</span>
            <span className="flex items-center gap-1"><span className="inline-block h-[2px] w-3 bg-[#ff4055]" /> 0 mm RIM CONTACT</span>
          </div>
        </div>
      </section>

      <section className="hud-panel">
        <PanelTitle
          icon={<SlidersHorizontal size={13} />}
          title="CONTROLS // NIYANTRAN"
          right={
            <button
              type="button"
              onClick={() => onConfigChange({ ...DEFAULT_CONFIG, pidEnabled: config.pidEnabled })}
              className="btn-press flex items-center gap-1 rounded-sm border border-cyan-300/20 px-1.5 py-0.5 text-[8px] tracking-[0.1em] text-cyan-200/70 hover:border-cyan-300/50 hover:text-cyan-100"
              title="Restore default aim, stance, volume, wind and tremor (keeps PID switch)"
            >
              <RotateCcw size={9} /> DEFAULTS
            </button>
          }
        />

        <div className="space-y-3 p-3">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[8.5px] font-semibold tracking-[0.16em] text-cyan-300/70">
              <Crosshair size={10} /> AIM // NISHAANA
            </div>
            <div className="space-y-2">
              <SliderControl
                label="JHUKAAN // PITCH"
                value={config.aimPitchDeg}
                min={-55}
                max={15}
                step={0.1}
                display={`${config.aimPitchDeg >= 0 ? '+' : ''}${config.aimPitchDeg.toFixed(1)}°`}
                hint="Nozzle ka jhukaan (W/S se upar-neeche karo). PID iske upar Δpitch trim jodta hai."
                keyHint={
                  <>
                    <KeyCap>W</KeyCap>
                    <KeyCap>S</KeyCap>
                  </>
                }
                onChange={(v) => onConfigChange({ aimPitchDeg: v })}
              />
              <SliderControl
                label="GHUMAV // YAW"
                value={config.aimYawDeg}
                min={-25}
                max={25}
                step={0.1}
                display={`${config.aimYawDeg >= 0 ? '+' : ''}${config.aimYawDeg.toFixed(1)}°`}
                hint="Baayein–daayein ghumav; + = East / screen-right. A/D se ghumao."
                keyHint={
                  <>
                    <KeyCap>A</KeyCap>
                    <KeyCap>D</KeyCap>
                  </>
                }
                onChange={(v) => onConfigChange({ aimYawDeg: v })}
              />
              <SliderControl
                label="DOORI // STANCE"
                value={config.stanceCm}
                min={40}
                max={130}
                step={1}
                display={`${config.stanceCm.toFixed(0)} cm`}
                hint="Commode se doori. Run chalte waqt bhi live badal sakte ho (Q/E)."
                keyHint={
                  <>
                    <KeyCap>Q</KeyCap>
                    <KeyCap>E</KeyCap>
                  </>
                }
                onChange={(v) => onConfigChange({ stanceCm: v })}
              />
            </div>
          </div>

          <div className="hud-divider" />

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[8.5px] font-semibold tracking-[0.16em] text-cyan-300/70">
              <Gauge size={10} /> BLADDER &amp; HYDRAULICS
            </div>
            <SliderControl
              label="SHURUAATI BLADDER VOLUME"
              value={config.initialVolumeMl}
              min={200}
              max={600}
              step={5}
              display={`${config.initialVolumeMl.toFixed(0)} mL`}
              hint={
                running
                  ? 'IGNITION KE DAURAAN LOCKED: pressure decay model already integrate ho chuka hai.'
                  : 'Base pressure 8.0–10.5 kPa aur run ki lambai set karta hai. Standby me [ / ] se − / + 25 mL.'
              }
              keyHint={
                <>
                  <KeyCap>[</KeyCap>
                  <KeyCap>]</KeyCap>
                </>
              }
              disabled={running}
              onChange={(v) => onConfigChange({ initialVolumeMl: v })}
            />
          </div>

          <div className="hud-divider" />

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[8.5px] font-semibold tracking-[0.16em] text-cyan-300/70">
              <Wind size={10} /> PANKHA / COOLER HAWA
            </div>
            <div className="space-y-2">
              <SliderControl
                label="PANKHA HAWA // X"
                value={config.windX}
                min={-3}
                max={3}
                step={0.05}
                display={`${config.windX >= 0 ? '+' : ''}${config.windX.toFixed(2)} m/s`}
                hint="Side ki hawa (pankha / exhaust): +X se stream screen-right ki taraf udta hai. ←/→ se badlo."
                keyHint={
                  <>
                    <KeyCap>←</KeyCap>
                    <KeyCap>→</KeyCap>
                  </>
                }
                accent={windAccent}
                onChange={(v) => onConfigChange({ windX: v })}
              />
              <SliderControl
                label="COOLER HAWA // Z"
                value={config.windZ}
                min={-2}
                max={2}
                step={0.05}
                display={`${config.windZ >= 0 ? '+' : ''}${config.windZ.toFixed(2)} m/s`}
                hint="+Z tailwind stream ko wapas aapki taraf dhakelta hai; −Z headwind use bowl me le jaata hai. ↑/↓."
                keyHint={
                  <>
                    <KeyCap>↑</KeyCap>
                    <KeyCap>↓</KeyCap>
                  </>
                }
                accent={Math.abs(config.windZ) > 1 ? '#ffb347' : '#39e6ff'}
                onChange={(v) => onConfigChange({ windZ: v })}
              />
            </div>
          </div>

          <div className="hud-divider" />

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[8.5px] font-semibold tracking-[0.16em] text-cyan-300/70">
              <Target size={10} /> HAATH / DHARA INPUTS
            </div>
            <div className="space-y-2">
              <SliderControl
                label="HAATH KA KANPNA // TREMOR"
                value={config.tremorDeg}
                min={0}
                max={2.5}
                step={0.05}
                display={`±${config.tremorDeg.toFixed(2)}°`}
                hint="Perlin-noise se nozzle ki kaanp; zyada tremor se Rayleigh-Plateau breakup bhi jaldi hota hai. Z/X."
                keyHint={
                  <>
                    <KeyCap>Z</KeyCap>
                    <KeyCap>X</KeyCap>
                  </>
                }
                accent={config.tremorDeg > 1 ? '#ffb347' : '#39e6ff'}
                onChange={(v) => onConfigChange({ tremorDeg: v })}
              />
              <SliderControl
                label="DHARA PHOOT // SPLIT-STREAM"
                value={config.bifurcationProb}
                min={0}
                max={100}
                step={1}
                display={`${config.bifurcationProb.toFixed(0)} %`}
                hint="Har anomaly epoch me chance ki ek rogue secondary dhara niklegi (0–25° tak unpredictable divergence, V/B)."
                keyHint={
                  <>
                    <KeyCap>V</KeyCap>
                    <KeyCap>B</KeyCap>
                  </>
                }
                accent={rogueAccent}
                onChange={(v) => onConfigChange({ bifurcationProb: v })}
              />
            </div>
          </div>

          <div className="hud-divider" />

          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] text-slate-200">
                  <RotateCcw size={11} className="text-cyan-300/80" /> CORIOLIS EFFECT
                  <KeyCap tone={config.coriolisEnabled ? 'cyan' : 'slate'}>C</KeyCap>
                </div>
                <div className="mt-0.5 text-[8.5px] text-slate-500">Earth rotation deflection, Ω = 7.2921×10⁻⁵ rad/s</div>
              </div>
              <Toggle
                checked={config.coriolisEnabled}
                onChange={(v) => onConfigChange({ coriolisEnabled: v })}
                label="Coriolis effect"
              />
            </div>
            <div className="mt-2">
              <SliderControl
                label="LATITUDE"
                value={config.latitudeDeg}
                min={-90}
                max={90}
                step={0.5}
                display={`${Math.abs(config.latitudeDeg).toFixed(1)}° ${config.latitudeDeg >= 0 ? 'N' : 'S'}`}
                hint="+ North / − South. Deflection sin(latitude) ke hisaab se badalta hai."
                disabled={!config.coriolisEnabled}
                accent={config.coriolisEnabled ? '#39e6ff' : '#64748b'}
                onChange={(v) => onConfigChange({ latitudeDeg: v })}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between gap-2 px-1 pb-1 text-[8px] tracking-[0.1em] text-slate-600">
        <span className="flex items-center gap-1.5">
          <Volume2 size={10} /> U.R.I.N.E. // AERO-STREAM v4.2.1
        </span>
        <span className="flex items-center gap-1.5">
          <KeyCap tone="slate">H</KeyCap> KEYBOARD MAP
        </span>
      </div>
    </aside>
  );
}
