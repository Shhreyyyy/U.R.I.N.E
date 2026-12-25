import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Crosshair,
  Droplets,
  Focus,
  Keyboard,
  Orbit,
  Play,
  RotateCcw,
  Ruler,
  Square,
  Timer,
  Trophy,
  Wind,
  X,
} from 'lucide-react';
import {
  AeroSimulation,
  DEFAULT_CONFIG,
  SIM_DT,
  type Debrief,
  type HudSnapshot,
  type SimConfig,
  type TelemetrySample,
} from './sim/physicsEngine';
import ToiletScene, { type CameraMode } from './components/ToiletScene';
import TelemetryHUD from './components/TelemetryHUD';
import DebriefModal from './components/DebriefModal';

const SPEEDS = [1, 2, 4] as const;

const CAMERA_OPTIONS: {
  id: CameraMode;
  code: string;
  label: string;
  sub: string;
  icon: ReactNode;
}[] = [
  { id: 'orbital', code: 'CAM 01', label: 'Orbital Free-Cam', sub: 'drag to orbit / scroll to zoom', icon: <Orbit size={15} /> },
  { id: 'side', code: 'CAM 02', label: 'Side Ballistic Profile', sub: '2D arc view + 10 cm grid', icon: <Ruler size={15} /> },
  { id: 'rim', code: 'CAM 03', label: 'Rim-Cam', sub: 'front rim clearance close-up', icon: <Focus size={15} /> },
];

function formatClock(t: number) {
  const mm = Math.floor(t / 60);
  const ss = Math.max(0, t - mm * 60);
  return `T+${String(mm).padStart(2, '0')}:${ss.toFixed(2).padStart(5, '0')}`;
}

const HELD_KEY_CODES = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'KeyQ',
  'KeyE',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyZ',
  'KeyX',
  'KeyV',
  'KeyB',
  'ShiftLeft',
  'ShiftRight',
]);

function roundTo(v: number, step: number) {
  return Math.round(v / step) * step;
}

function nextSpeed(s: number) {
  return s === 1 ? 2 : s === 2 ? 4 : 1;
}

function computeHeldKeyPatch(held: Set<string>, cfg: SimConfig, dt: number): Partial<SimConfig> | null {
  if (held.size === 0) return null;
  const fine = held.has('ShiftLeft') || held.has('ShiftRight') ? 0.25 : 1;
  const dir = (neg: string, pos: string) => (held.has(pos) ? 1 : 0) - (held.has(neg) ? 1 : 0);
  const patch: Partial<SimConfig> = {};
  const move = (
    key: 'aimPitchDeg' | 'aimYawDeg' | 'stanceCm' | 'windX' | 'windZ' | 'tremorDeg' | 'bifurcationProb',
    delta: number,
    min: number,
    max: number,
    step: number,
  ) => {
    if (delta === 0) return;
    const next = roundTo(Math.max(min, Math.min(max, cfg[key] + delta)), step);
    if (Math.abs(next - cfg[key]) > 1e-6) (patch as Record<string, number>)[key] = next;
  };

  move('aimPitchDeg', dir('KeyS', 'KeyW') * 12 * fine * dt, -55, 15, 0.001);
  move('aimYawDeg', dir('KeyA', 'KeyD') * 10 * fine * dt, -25, 25, 0.001);
  move('stanceCm', dir('KeyQ', 'KeyE') * 24 * fine * dt, 40, 130, 0.01);
  move('windX', dir('ArrowLeft', 'ArrowRight') * 1.0 * fine * dt, -3, 3, 0.001);
  move('windZ', dir('ArrowDown', 'ArrowUp') * 0.8 * fine * dt, -2, 2, 0.001);
  move('tremorDeg', dir('KeyZ', 'KeyX') * 0.6 * fine * dt, 0, 2.5, 0.001);
  move('bifurcationProb', dir('KeyV', 'KeyB') * 25 * fine * dt, 0, 100, 0.001);

  return Object.keys(patch).length > 0 ? patch : null;
}

const KEYBOARD_GROUPS: {
  title: string;
  dot: string;
  rows: { keys: string[]; desc: string }[];
}[] = [
  {
    title: 'AIM // NISHAANA',
    dot: 'bg-cyan-300',
    rows: [
      { keys: ['W', 'S'], desc: 'Jhukaan (pitch): upar / neeche' },
      { keys: ['A', 'D'], desc: 'Ghumav (yaw): baayein / daayein' },
      { keys: ['Q', 'E'], desc: 'Doori (stance): paas / door' },
      { keys: ['Shift'], desc: 'Daba ke rakho = fine control (×0.25)' },
    ],
  },
  {
    title: 'PANKHA / COOLER HAWA',
    dot: 'bg-sky-300',
    rows: [
      { keys: ['←', '→'], desc: 'Pankha hawa (X): kam / zyada' },
      { keys: ['↑', '↓'], desc: 'Cooler hawa (Z): tail / head' },
    ],
  },
  {
    title: 'HAATH / DHARA',
    dot: 'bg-amber-300',
    rows: [
      { keys: ['Z', 'X'], desc: 'Haath ka kanpna (tremor): kam / zyada' },
      { keys: ['V', 'B'], desc: 'Dhara phoot (split chance): kam / zyada' },
      { keys: ['[', ']'], desc: 'Shuruaati volume: − / + 25 mL (standby)' },
    ],
  },
  {
    title: 'SYSTEM',
    dot: 'bg-rose-400',
    rows: [
      { keys: ['P'], desc: 'PID auto-compensation on / off' },
      { keys: ['C'], desc: 'Coriolis on / off' },
      { keys: ['T'], desc: 'Sim rate: 1× → 2× → 4×' },
      { keys: ['1', '2', '3'], desc: 'Orbital / Side / Rim camera' },
      { keys: ['Space'], desc: 'Ignite / reset' },
      { keys: ['R'], desc: 'Reset to standby' },
      { keys: ['H'], desc: 'Ye keyboard map on / off' },
    ],
  },
];

function KeyCap({ children, tone = 'cyan' }: { children: ReactNode; tone?: 'cyan' | 'amber' | 'slate' }) {
  const palette =
    tone === 'amber'
      ? 'border-amber-300/60 bg-amber-400/10 text-amber-200'
      : tone === 'slate'
        ? 'border-slate-500/50 bg-slate-600/20 text-slate-300'
        : 'border-cyan-300/35 bg-cyan-400/[0.08] text-cyan-100';
  return (
    <kbd
      className={`keycap inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border px-1.5 text-[9px] font-bold leading-none tracking-normal ${palette}`}
    >
      {children}
    </kbd>
  );
}

function KeyboardHelp({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#01050a]/75 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Keyboard controls"
        className="hud-panel max-h-full w-full max-w-[800px] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-cyan-300/12 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-cyan-300/30 text-cyan-300">
              <Keyboard size={16} />
            </span>
            <div className="min-w-0">
              <div className="font-display text-[11.5px] font-bold tracking-[0.2em] text-cyan-50">KEYBOARD // NIYANTRAN MAP</div>
              <div className="mt-0.5 text-[8px] tracking-[0.12em] text-slate-500">
                HOLD KEYS TO SWEEP · SHIFT = FINE (×0.25) · WORKS LIVE DURING IGNITION
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-press flex shrink-0 items-center gap-1.5 rounded-sm border border-cyan-300/25 px-2 py-1 text-[8.5px] font-semibold tracking-[0.1em] text-cyan-100/80 hover:border-cyan-300/60 hover:text-cyan-50"
          >
            <X size={11} /> CLOSE <KeyCap>H</KeyCap>
          </button>
        </div>
        <div className="grid gap-x-5 gap-y-3 p-3.5 sm:grid-cols-2">
          {KEYBOARD_GROUPS.map((g) => (
            <div key={g.title}>
              <div className="mb-1.5 flex items-center gap-1.5 text-[8.5px] font-semibold tracking-[0.16em] text-cyan-300/75">
                <span className={`inline-block h-1.5 w-1.5 rounded-full ${g.dot}`} /> {g.title}
              </div>
              <div className="space-y-1">
                {g.rows.map((r) => (
                  <div
                    key={r.desc}
                    className="flex items-center justify-between gap-3 rounded-sm border border-cyan-300/[0.07] bg-[#040c16]/70 px-2 py-1.5"
                  >
                    <span className="text-[10px] leading-snug text-slate-300">{r.desc}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {r.keys.map((k) => (
                        <KeyCap key={k}>{k}</KeyCap>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LogoMark() {
  return (
    <svg viewBox="0 0 44 44" className="logo-mark h-10 w-10 shrink-0" aria-hidden="true">
      <polygon points="22,2 40,12 40,32 22,42 4,32 4,12" fill="rgba(57,230,255,0.06)" stroke="#39e6ff" strokeWidth="1.3" />
      <polygon points="22,7 36,15 36,29 22,37 8,29 8,15" fill="none" stroke="rgba(57,230,255,0.28)" strokeWidth="0.8" strokeDasharray="2 2" />
      <path d="M22 10 C22 10 13.5 20.5 13.5 26 A8.5 8.5 0 0 0 30.5 26 C30.5 20.5 22 10 22 10 Z" fill="rgba(57,230,255,0.12)" stroke="#6fe9ff" strokeWidth="1.7" />
      <path d="M17.8 26.8 A4.4 4.4 0 0 0 22.4 31" fill="none" stroke="#ffb347" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="22" cy="25.5" r="1.6" fill="#6fe9ff" />
    </svg>
  );
}

function Header({
  hud,
  phase,
  missionId,
  speed,
  onSpeedChange,
  onStart,
  onReset,
  debrief,
  onOpenDebrief,
  showDebrief,
}: {
  hud: HudSnapshot;
  phase: HudSnapshot['phase'];
  missionId: string;
  speed: number;
  onSpeedChange: (v: number) => void;
  onStart: () => void;
  onReset: () => void;
  debrief: Debrief | null;
  onOpenDebrief: () => void;
  showDebrief: boolean;
}) {
  const running = phase === 'running';
  const complete = phase === 'complete';
  const progress = complete ? 0 : phase === 'standby' ? 1 : hud.volumeFrac;

  return (
    <header className="relative z-30 flex h-[64px] shrink-0 items-center justify-between gap-3 border-b border-cyan-300/15 bg-[#040c16]/95 px-3 shadow-[0_6px_30px_rgba(0,0,0,0.45)] sm:px-4">
      <div className="header-scan pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative flex min-w-0 items-center gap-3">
        <LogoMark />
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0">
            <span className="font-display text-[19px] font-black leading-none tracking-[0.16em] text-cyan-50 [text-shadow:0_0_18px_rgba(57,230,255,0.45)]">
              U.R.I.N.E.
            </span>
            <span className="font-display text-[11px] font-bold leading-none tracking-[0.24em] text-cyan-300">AERO-STREAM</span>
          </div>
          <div className="mt-1 hidden truncate text-[8px] tracking-[0.18em] text-slate-500 lg:block">
            UNIFIED REAL-TIME INERTIAL NOZZLE ENGINE // BALLISTIC FLUID DYNAMICS &amp; RIM-AVOIDANCE TELEMETRY SUITE
          </div>
        </div>
      </div>

      <div className="relative hidden shrink-0 items-center gap-3 lg:flex">
        <div className="whitespace-nowrap rounded-sm border border-cyan-300/20 bg-cyan-400/[0.05] px-2.5 py-1.5 text-center">
          <div className="hud-label !text-[7.5px]">MISSION ID</div>
          <div className="hud-value text-[11px] font-bold text-cyan-100">{missionId}</div>
        </div>
        <div className="whitespace-nowrap rounded-sm border border-cyan-300/20 bg-cyan-400/[0.05] px-2.5 py-1.5 text-center">
          <div className="hud-label !text-[7.5px]">MISSION CLOCK</div>
          <div className="hud-value flex items-center justify-center gap-1 text-[11px] font-bold text-cyan-100">
            <Timer size={11} className="text-cyan-400/80" />
            {formatClock(hud.time)}
          </div>
        </div>
        <div
          className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border px-2.5 py-2 text-[9px] font-bold tracking-[0.14em] ${
            running
              ? 'border-rose-400/60 bg-rose-500/10 text-rose-200'
              : complete
                ? 'border-emerald-300/45 bg-emerald-400/[0.08] text-emerald-200'
                : 'border-slate-500/40 bg-slate-500/[0.08] text-slate-300'
          }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              running ? 'blink-dot bg-rose-400' : complete ? 'bg-emerald-300' : 'bg-slate-500'
            }`}
          />
          {running ? 'LIVE IGNITION' : complete ? 'DEBRIEF READY' : 'STANDBY'}
        </div>
      </div>

      <div className="relative flex shrink-0 items-center gap-2">
        <div className="hidden items-center gap-1 rounded-sm border border-cyan-300/15 bg-[#030a13]/80 p-0.5 sm:flex" title="Simulation speed (physics always integrates at fixed 60 Hz)">
          <span className="px-1.5 text-[8px] tracking-[0.12em] text-slate-500">RATE</span>
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => onSpeedChange(sp)}
              className={`btn-press rounded-[2px] px-1.5 py-1 text-[9px] font-bold tracking-[0.06em] ${
                speed === sp ? 'bg-cyan-300 text-[#03121c]' : 'text-slate-400 hover:bg-cyan-400/10 hover:text-cyan-100'
              }`}
            >
              {sp}×
            </button>
          ))}
        </div>

        {debrief && (
          <button
            type="button"
            onClick={onOpenDebrief}
            className={`btn-press hidden items-center gap-1.5 rounded-sm border px-2.5 py-2 text-[9.5px] font-bold tracking-[0.1em] sm:flex ${
              showDebrief
                ? 'border-cyan-300/25 text-cyan-200/60'
                : 'border-cyan-300/60 bg-cyan-400/10 text-cyan-100 shadow-[0_0_16px_rgba(57,230,255,0.18)] hover:bg-cyan-400/20'
            }`}
          >
            <Trophy size={12} /> DEBRIEF
          </button>
        )}

        {phase === 'standby' && (
          <button
            type="button"
            onClick={onStart}
            className="btn-press flex items-center gap-2 rounded-sm border border-cyan-200/80 bg-cyan-300 px-3.5 py-2 font-display text-[10px] font-extrabold tracking-[0.12em] text-[#03121c] shadow-[0_0_22px_rgba(57,230,255,0.35)] hover:bg-cyan-200"
          >
            <Play size={13} strokeWidth={2.6} /> IGNITION
          </button>
        )}
        {running && (
          <>
            <button
              type="button"
              onClick={onReset}
              className="btn-press flex items-center gap-2 rounded-sm border border-rose-400/60 bg-rose-500/10 px-3 py-2 font-display text-[10px] font-bold tracking-[0.12em] text-rose-200 hover:bg-rose-500/20"
            >
              <Square size={12} /> ABORT &amp; RESET
            </button>
          </>
        )}
        {complete && (
          <>
            <button
              type="button"
              onClick={onReset}
              className="btn-press hidden items-center gap-1.5 rounded-sm border border-slate-600/70 px-2.5 py-2 text-[9.5px] font-semibold tracking-[0.1em] text-slate-300 hover:border-cyan-300/50 hover:text-cyan-100 md:flex"
            >
              <RotateCcw size={12} /> RESET
            </button>
            <button
              type="button"
              onClick={onStart}
              className="btn-press flex items-center gap-2 rounded-sm border border-cyan-200/80 bg-cyan-300 px-3.5 py-2 font-display text-[10px] font-extrabold tracking-[0.12em] text-[#03121c] shadow-[0_0_22px_rgba(57,230,255,0.35)] hover:bg-cyan-200"
            >
              <Play size={13} strokeWidth={2.6} /> RUN AGAIN
            </button>
          </>
        )}
      </div>

      <div className="progress-track absolute bottom-0 left-0 right-0 h-[2px]">
        <div
          className="progress-fill h-full"
          style={{
            width: `${Math.max(0, Math.min(100, progress * 100))}%`,
            opacity: complete ? 0.35 : 1,
            background: running && hud.volumeFrac < 0.28 ? 'linear-gradient(90deg,#d97706,#ffb347)' : undefined,
          }}
        />
      </div>
    </header>
  );
}

function AlertBanner({ hud }: { hud: HudSnapshot }) {
  const level = hud.alertLevel;
  const icon =
    level === 'critical' ? (
      <AlertTriangle size={19} className="text-rose-300" />
    ) : level === 'warning' || level === 'anomaly' ? (
      <AlertTriangle size={19} className="text-amber-300" />
    ) : level === 'nominal' ? (
      <Activity size={19} className="text-cyan-300" />
    ) : (
      <Crosshair size={19} className="text-slate-400" />
    );

  return (
    <div className={`alert-banner alert-${level} rounded-sm px-3.5 py-2.5 shadow-[0_10px_40px_rgba(0,0,0,0.5)]`} role="status" aria-live="polite">
      <div className="relative z-10 flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-current/30 bg-black/25">{icon}</span>
        <div className="min-w-0 flex-1">
          <div key={hud.alertTitle} className="ticker-in truncate font-display text-[13px] font-extrabold tracking-[0.13em] sm:text-[15px]">
            {hud.alertTitle}
          </div>
          <div className="mt-0.5 truncate text-[9px] tracking-[0.08em] opacity-80 sm:text-[9.5px]">
            {hud.alertDetail || 'ALL SUBSYSTEMS NOMINAL'}
          </div>
        </div>
        <div className="hidden shrink-0 flex-col items-end gap-0.5 text-[8px] tracking-[0.14em] opacity-80 sm:flex">
          <span className="opacity-70">ALERT LEVEL</span>
          <span className="flex items-center gap-1.5 font-bold">
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${level === 'critical' ? 'blink-dot bg-rose-300' : level === 'warning' || level === 'anomaly' ? 'bg-amber-300' : level === 'nominal' ? 'bg-cyan-300' : 'bg-slate-400'}`} />
            {level.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  );
}

function ZoneLegend({ hud }: { hud: HudSnapshot }) {
  const zones: { label: string; count: number; color: string; text: string }[] = [
    { label: 'Water_Zone', count: hud.counts.water, color: '#39e6ff', text: 'text-cyan-200' },
    { label: 'Porcelain_Wall', count: hud.counts.porcelain, color: '#ffb347', text: 'text-amber-200' },
    { label: 'Rim_Collision_Torus', count: hud.counts.rim, color: '#ff4055', text: 'text-rose-300' },
    { label: 'Miss', count: hud.counts.miss, color: '#64748b', text: 'text-slate-400' },
  ];
  return (
    <div className="pointer-events-none hidden rounded-sm border border-cyan-300/15 bg-[#040c16]/85 px-3 py-2 backdrop-blur-md md:block">
      <div className="mb-1.5 flex items-center justify-between gap-5">
        <span className="hud-label !text-[8px]">COLLISION CLASSIFICATION // LIVE</span>
        <span className="hud-value text-[9px] text-slate-400">{hud.totalResolved} RESOLVED</span>
      </div>
      <div className="space-y-1">
        {zones.map((z) => (
          <div key={z.label} className="flex items-center justify-between gap-4 text-[9px]">
            <span className="flex items-center gap-1.5">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${z.label === 'Rim_Collision_Torus' && hud.alarmActive ? 'blink-dot' : ''}`}
                style={{ backgroundColor: z.color, boxShadow: `0 0 7px ${z.color}` }}
              />
              <span className="tracking-[0.04em] text-slate-300">{z.label}</span>
            </span>
            <span className={`hud-value font-bold ${z.count > 0 ? z.text : 'text-slate-600'}`}>{String(z.count).padStart(3, '0')}</span>
          </div>
        ))}
      </div>
      {hud.alarmActive && (
        <div className="mt-1.5 flex items-center gap-1.5 border-t border-rose-400/30 pt-1.5 text-[8.5px] font-bold tracking-[0.12em] text-rose-300">
          <span className="blink-dot inline-block h-1.5 w-1.5 rounded-full bg-rose-400" />
          RIM ALARM ACTIVE // CLIP ≥ 1.00%
        </div>
      )}
    </div>
  );
}

function DiagnosticCell({ label, value, sub, tone = 'text-cyan-100' }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="bg-[#040c16] px-3 py-2">
      <div className="hud-label truncate !text-[7.5px] !leading-none">{label}</div>
      <div className={`hud-value mt-[7px] truncate text-[11.5px] font-bold leading-none ${tone}`}>{value}</div>
      <div className="mt-[7px] truncate text-[7.5px] leading-none tracking-[0.08em] text-slate-600">{sub}</div>
    </div>
  );
}

export default function App() {
  const simRef = useRef<AeroSimulation | null>(null);
  if (!simRef.current) simRef.current = new AeroSimulation({ ...DEFAULT_CONFIG });
  const sim = simRef.current;

  const [config, setConfig] = useState<SimConfig>({ ...DEFAULT_CONFIG });
  const configRef = useRef<SimConfig>(config);
  const [hud, setHud] = useState<HudSnapshot>(() => sim.getHudSnapshot());
  const [samples, setSamples] = useState<TelemetrySample[]>([]);
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbital');
  const [speed, setSpeed] = useState<number>(1);
  const [missionId, setMissionId] = useState<string>('URN-STANDBY');
  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const [showDebrief, setShowDebrief] = useState(false);
  const [showKeys, setShowKeys] = useState(false);

  const speedRef = useRef(speed);
  speedRef.current = speed;
  const completedRef = useRef(false);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const showDebriefRef = useRef(showDebrief);
  showDebriefRef.current = showDebrief;

  const startMission = useCallback(() => {
    const engine = simRef.current;
    if (!engine) return;
    completedRef.current = false;
    engine.start();
    setDebrief(null);
    setShowDebrief(false);
    setSamples([]);
    setMissionId(engine.missionCode);
    setHud(engine.getHudSnapshot());
  }, []);

  const resetMission = useCallback(() => {
    const engine = simRef.current;
    if (!engine) return;
    completedRef.current = false;
    engine.reset();
    setDebrief(null);
    setShowDebrief(false);
    setSamples([]);
    setMissionId('URN-STANDBY');
    setHud(engine.getHudSnapshot());
  }, []);

  const handleConfigChange = useCallback((patch: Partial<SimConfig>) => {
    const engine = simRef.current;
    if (!engine) return;
    const safePatch: Partial<SimConfig> = { ...patch };
    if (engine.phase === 'running') delete safePatch.initialVolumeMl;
    if (Object.keys(safePatch).length === 0) return;
    const next = { ...configRef.current, ...safePatch };
    configRef.current = next;
    setConfig(next);
    engine.setConfig(safePatch);
    setHud(engine.getHudSnapshot());
  }, []);

  const closeDebrief = useCallback(() => setShowDebrief(false), []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let lastHud = 0;
    let lastSample = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const engine = simRef.current;
      if (!engine) return;

      const dtReal = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;

      if (engine.phase === 'running') {
        acc += dtReal * speedRef.current;
        let steps = 0;
        const maxSteps = 12;
        while (acc >= SIM_DT && steps < maxSteps && engine.phase === 'running') {
          engine.step(SIM_DT);
          acc -= SIM_DT;
          steps++;
        }
        if (acc > SIM_DT * maxSteps) acc = 0;
      } else {
        acc = 0;
      }

      if (!showDebriefRef.current) {
        const patch = computeHeldKeyPatch(heldKeysRef.current, configRef.current, dtReal);
        if (patch) handleConfigChange(patch);
      }

      if (now - lastHud >= 50) {
        lastHud = now;
        const snap = engine.getHudSnapshot();
        setHud(snap);
        if (snap.phase === 'running' && snap.volumeMl > 0.25 && now - lastSample >= 45) {
          lastSample = now;
          const sample: TelemetrySample = {
            t: snap.time,
            pressure: snap.pressureKPa,
            clearance: snap.currentClearanceMm,
            splash: snap.splashbackKE,
          };
          setSamples((prev) => (prev.length >= 1200 ? [...prev.slice(-1000), sample] : [...prev, sample]));
        }
      }

      if (engine.phase === 'complete' && !completedRef.current) {
        completedRef.current = true;
        heldKeysRef.current.clear();
        const snap = engine.getHudSnapshot();
        setHud(snap);
        setDebrief(engine.getDebrief());
        setShowDebrief(true);
        setShowKeys(false);
        setMissionId(engine.missionCode);
      }
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [handleConfigChange]);

  const startRef = useRef(startMission);
  startRef.current = startMission;
  useEffect(() => {
    const t = window.setTimeout(() => {
      const engine = simRef.current;
      if (engine && engine.phase === 'standby') startRef.current();
    }, 1000);
    return () => window.clearTimeout(t);
  }, []);

  const keyStateRef = useRef({
    phase: hud.phase,
    pidEnabled: config.pidEnabled,
    coriolisEnabled: config.coriolisEnabled,
    showDebrief,
    showKeys,
    debrief: !!debrief,
  });
  keyStateRef.current = {
    phase: hud.phase,
    pidEnabled: config.pidEnabled,
    coriolisEnabled: config.coriolisEnabled,
    showDebrief,
    showKeys,
    debrief: !!debrief,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tag === 'INPUT' && (target as HTMLInputElement).type !== 'range') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (tag === 'INPUT') target?.blur();

      const st = keyStateRef.current;
      const code = e.code;

      if (HELD_KEY_CODES.has(code)) {
        if (st.showDebrief) return;
        if (code.startsWith('Arrow')) e.preventDefault();
        heldKeysRef.current.add(code);
        return;
      }

      if (code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        setShowKeys(false);
        if (st.showDebrief) {
          setShowDebrief(false);
          startMission();
        } else if (st.phase === 'running') {
          resetMission();
        } else {
          startMission();
        }
        return;
      }

      if (code === 'Escape') {
        if (st.showKeys) {
          e.preventDefault();
          setShowKeys(false);
        }
        return;
      }

      if (e.repeat) return;

      switch (code) {
        case 'Digit1':
        case 'Numpad1':
          setCameraMode('orbital');
          break;
        case 'Digit2':
        case 'Numpad2':
          setCameraMode('side');
          break;
        case 'Digit3':
        case 'Numpad3':
          setCameraMode('rim');
          break;
        case 'KeyP':
          if (!st.showDebrief) handleConfigChange({ pidEnabled: !st.pidEnabled });
          break;
        case 'KeyC':
          if (!st.showDebrief) handleConfigChange({ coriolisEnabled: !st.coriolisEnabled });
          break;
        case 'KeyT':
          if (!st.showDebrief) setSpeed((s) => nextSpeed(s));
          break;
        case 'KeyH':
        case 'Slash':
          if (code === 'Slash' && !e.shiftKey) break;
          if (!st.showDebrief) setShowKeys((v) => !v);
          break;
        case 'BracketLeft':
        case 'BracketRight': {
          if (st.phase === 'running') break;
          const cur = configRef.current.initialVolumeMl;
          const next = Math.max(200, Math.min(600, cur + (code === 'BracketRight' ? 25 : -25)));
          if (next !== cur) handleConfigChange({ initialVolumeMl: next });
          break;
        }
        case 'KeyR':
          if (!st.showDebrief && st.phase !== 'standby') resetMission();
          break;
        default:
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };
    const releaseAll = () => heldKeysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', releaseAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      document.removeEventListener('visibilitychange', releaseAll);
    };
  }, [handleConfigChange, startMission, resetMission]);

  const phase = hud.phase;
  const running = phase === 'running';
  const activeCam = useMemo(() => CAMERA_OPTIONS.find((c) => c.id === cameraMode) ?? CAMERA_OPTIONS[0], [cameraMode]);
  const activeCamIndex = CAMERA_OPTIONS.findIndex((c) => c.id === cameraMode);

  const tremorMag = Math.hypot(hud.tremorPitchDeg, hud.tremorYawDeg);
  const windMag = Math.hypot(hud.windX, hud.windZ);
  const predTone = hud.currentClearanceMm < 15 && running ? 'text-amber-300' : 'text-cyan-100';

  return (
    <div className="app-bg flex h-dvh w-full flex-col overflow-hidden text-slate-100">
      <Header
        hud={hud}
        phase={phase}
        missionId={missionId}
        speed={speed}
        onSpeedChange={setSpeed}
        onStart={startMission}
        onReset={resetMission}
        debrief={debrief}
        onOpenDebrief={() => setShowDebrief(true)}
        showDebrief={showDebrief}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_410px] lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_460px]">
        <main className="relative flex min-h-[600px] flex-col lg:min-h-0">
          <div className="viewport-shell relative min-h-0 flex-1">
            <ToiletScene sim={sim} cameraMode={cameraMode} />
            <div className="viewport-vignette" />
            <div className="viewport-scanlines" />
            <div className="viewport-frame" />

            <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2 text-[8.5px] tracking-[0.16em] text-cyan-100/70">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${running ? 'blink-dot bg-rose-500' : phase === 'complete' ? 'bg-cyan-300' : 'bg-slate-500'}`} />
              <span className="font-semibold text-cyan-100/90">CAM_0{activeCamIndex + 1} // {activeCam.label.toUpperCase()}</span>
              <span className="hidden text-slate-600 sm:inline">|</span>
              <span className="hidden sm:inline">OPTICAL TRACKING FEED // 60 Hz FIXED STEP</span>
            </div>
            <div className="pointer-events-none absolute right-4 top-3 z-10 hidden items-center gap-2 text-[8.5px] tracking-[0.16em] text-slate-500 xl:flex">
              <span>ρ 1020 kg/m³</span>
              <span className="text-slate-700">·</span>
              <span>g 9.81 m/s²</span>
              <span className="text-slate-700">·</span>
              <span>SIM {running ? 'RUNNING' : phase === 'complete' ? 'COMPLETE' : 'STANDBY'}</span>
            </div>

            <div className="pointer-events-none absolute left-1/2 top-9 z-20 w-[min(94%,720px)] -translate-x-1/2">
              <AlertBanner hud={hud} />
            </div>

            {cameraMode === 'side' && (
              <div className="pointer-events-none absolute bottom-[104px] left-4 z-10 flex flex-col items-start gap-1">
                <div className="scene-tag tag-grid !text-[8px]">SIDE BALLISTIC PROFILE // 10 cm GRID // DATUM: RIM 0.43 m &amp; WATER 0.30 m</div>
                <div className="scene-tag tag-grid !text-[8px] !text-amber-200/80">ORANGE DATUM LINES: RIM CENTERLINE / WATER PLANE / FLOOR</div>
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-3 p-4">
              <div className="pointer-events-auto flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="hud-label !text-[8px] !text-cyan-200/60">OPTICAL FEED SELECT // KEYS 1–3</span>
                  <button
                    type="button"
                    onClick={() => setShowKeys((v) => !v)}
                    className={`btn-press flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.1em] ${
                      showKeys
                        ? 'border-amber-300/70 bg-amber-400/10 text-amber-200'
                        : 'border-cyan-300/25 bg-[#040c16]/80 text-cyan-200/80 hover:border-cyan-300/60 hover:text-cyan-50'
                    }`}
                    title="Keyboard controls map (H)"
                  >
                    <Keyboard size={10} /> KEY MAP <KeyCap tone={showKeys ? 'amber' : 'cyan'}>H</KeyCap>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CAMERA_OPTIONS.map((cam, i) => {
                    const active = cam.id === cameraMode;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => setCameraMode(cam.id)}
                        className={`btn-press flex items-center gap-2 rounded-sm border px-2.5 py-2 text-left backdrop-blur-md ${
                          active
                            ? 'border-cyan-300/80 bg-cyan-400/15 shadow-[0_0_22px_rgba(57,230,255,0.28)]'
                            : 'border-slate-600/50 bg-[#040c16]/80 hover:border-cyan-300/50 hover:bg-[#07182a]/90'
                        }`}
                        title={cam.sub}
                      >
                        <span className={`text-[7.5px] font-bold tracking-[0.1em] ${active ? 'text-cyan-300' : 'text-slate-500'}`}>0{i + 1}</span>
                        <span className={active ? 'text-cyan-200' : 'text-slate-400'}>{cam.icon}</span>
                        <span className={`text-[10px] font-bold tracking-[0.06em] ${active ? 'text-cyan-50' : 'text-slate-300'}`}>{cam.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <ZoneLegend hud={hud} />
            </div>

            {showKeys && <KeyboardHelp onClose={() => setShowKeys(false)} />}
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-px border-t border-cyan-300/12 bg-cyan-300/10 sm:grid-cols-3 xl:grid-cols-6">
            <DiagnosticCell
              label="AIM // PID INCL."
              value={`${hud.effectivePitchDeg >= 0 ? '+' : ''}${hud.effectivePitchDeg.toFixed(2)}° / ${hud.effectiveYawDeg >= 0 ? '+' : ''}${hud.effectiveYawDeg.toFixed(2)}°`}
              sub={`HIP LEAN ${(hud.hipLeanM * 100).toFixed(1)} cm`}
              tone={hud.pidEnabled ? 'text-amber-200' : 'text-cyan-100'}
            />
            <DiagnosticCell
              label="HAATH KA KANPNA"
              value={`±${tremorMag.toFixed(2)}°`}
              sub={`P ${hud.tremorPitchDeg.toFixed(2)}° / Y ${hud.tremorYawDeg.toFixed(2)}°`}
              tone={config.tremorDeg > 1 ? 'text-amber-200' : 'text-cyan-100'}
            />
            <DiagnosticCell
              label="WEBER / REYNOLDS"
              value={`${hud.weber.toFixed(0)} / ${hud.reynolds.toFixed(0)}`}
              sub="JET DISPERSION REGIME"
            />
            <DiagnosticCell
              label="RAYLEIGH BREAKUP"
              value={`${(hud.breakupLengthM * 100).toFixed(1)} cm`}
              sub="INTACT CORE LENGTH"
            />
            <DiagnosticCell
              label="PREDICTED IMPACT"
              value={`x${hud.predictedImpactX >= 0 ? '+' : ''}${Math.round(hud.predictedImpactX * 1000)} z${hud.predictedImpactZ >= 0 ? '+' : ''}${Math.round(hud.predictedImpactZ * 1000)} mm`}
              sub={`RIM MARGIN ${hud.currentClearanceMm.toFixed(1)} mm`}
              tone={predTone}
            />
            <DiagnosticCell
              label="PANKHA HAWA / COR"
              value={`${windMag.toFixed(2)} m/s`}
              sub={
                config.coriolisEnabled
                  ? hud.coriolisDriftMm < 0.1
                    ? `COR ON · ${(hud.coriolisDriftMm * 1000).toFixed(1)} µm DRIFT`
                    : `COR ON · ${hud.coriolisDriftMm.toFixed(2)} mm DRIFT`
                  : `CORIOLIS OFF · X ${hud.windX >= 0 ? '+' : ''}${hud.windX.toFixed(2)}`
              }
              tone={windMag > 1.5 ? 'text-amber-200' : 'text-cyan-100'}
            />
          </div>
        </main>

        <TelemetryHUD
          hud={hud}
          samples={samples}
          config={config}
          phase={phase}
          onConfigChange={handleConfigChange}
        />
      </div>

      <DebriefModal
        debrief={debrief}
        open={showDebrief}
        onRunAgain={startMission}
        onClose={closeDebrief}
        onRecalibrate={resetMission}
      />
    </div>
  );
}
