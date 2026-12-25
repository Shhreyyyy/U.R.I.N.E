import { useEffect } from 'react';
import { Cpu, Eye, Play, RotateCcw, Target, Trophy, Volume2, Wind, X } from 'lucide-react';
import type { Debrief } from '../sim/physicsEngine';

interface DebriefModalProps {
  debrief: Debrief | null;
  open: boolean;
  onRunAgain: () => void;
  onClose: () => void;
  onRecalibrate: () => void;
}

function StatCard({
  label,
  value,
  unit,
  sub,
  color = '#8ef0ff',
  big = false,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  color?: string;
  big?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-sm border border-cyan-300/15 bg-[#040c16]/80 px-3 py-2.5">
      <span className="absolute left-0 top-0 h-full w-[2px] opacity-80" style={{ backgroundColor: color }} />
      <div className="hud-label !text-[8.5px]">{label}</div>
      <div
        className={`hud-value mt-1 flex items-baseline gap-1.5 font-bold leading-none ${big ? 'text-[30px]' : 'text-[22px]'}`}
        style={{ color, textShadow: `0 0 18px ${color}44` }}
      >
        {value}
        {unit && <span className="text-[10px] font-medium tracking-[0.08em] opacity-70">{unit}</span>}
      </div>
      {sub && <div className="mt-1.5 text-[9px] leading-snug tracking-[0.04em] text-slate-400">{sub}</div>}
    </div>
  );
}

function InfoRow({ k, v, accent }: { k: string; v: string; accent?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-cyan-300/[0.07] py-1.5 last:border-b-0">
      <span className="text-[9px] tracking-[0.1em] text-slate-500">{k}</span>
      <span className="hud-value text-right text-[10.5px] font-semibold" style={{ color: accent ?? '#d7e7f5' }}>
        {v}
      </span>
    </div>
  );
}

const GRADE_SCALE = [
  { g: 'S+', note: '0% clip' },
  { g: 'A', note: '<1%' },
  { g: 'B', note: '<2.5%' },
  { g: 'C', note: '<5%' },
  { g: 'D', note: '<10%' },
  { g: 'F', note: '≥10%' },
];

export default function DebriefModal({ debrief, open, onRunAgain, onClose, onRecalibrate }: DebriefModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !debrief) return null;
  const d = debrief;
  const total = Math.max(1, d.totalResolved);
  const zones = [
    { key: 'water', label: 'Water_Zone', count: d.counts.water, color: '#39e6ff', desc: 'clean capture' },
    { key: 'porcelain', label: 'Porcelain_Wall', count: d.counts.porcelain, color: '#ffb347', desc: 'splashback' },
    { key: 'rim', label: 'Rim_Collision_Torus', count: d.counts.rim, color: '#ff4055', desc: 'rim contact' },
    { key: 'miss', label: 'Miss', count: d.counts.miss, color: '#64748b', desc: 'exterior miss' },
  ];

  const clipColor = d.clippingRatePct === 0 ? '#5ff2c8' : d.clippingRatePct >= 1 ? '#ff5b6c' : '#ffb347';
  const acousticColor = d.acousticDb >= 65 ? '#ffb347' : '#39e6ff';
  const windMag = Math.hypot(d.windX, d.windZ);

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-5" role="dialog" aria-modal="true" aria-label="Mission debrief">
      <div className="hud-panel modal-in hud-scroll relative max-h-[94vh] w-full max-w-[960px] overflow-y-auto rounded-sm">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-cyan-300/15 bg-[#06101c]/95 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-cyan-300/35 bg-cyan-400/10 text-cyan-300">
              <Trophy size={16} />
            </span>
            <div>
              <div className="font-display text-[12px] font-bold tracking-[0.2em] text-cyan-50">MISSION DEBRIEF</div>
              <div className="text-[8.5px] tracking-[0.16em] text-slate-500">
                U.R.I.N.E. FLIGHT DIRECTORATE // AERO-STREAM POST-FLIGHT ANALYSIS
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-sm border border-cyan-300/20 bg-cyan-400/[0.06] px-2 py-1 text-[9px] tracking-[0.14em] text-cyan-200 sm:inline">
              MISSION {d.missionId}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="btn-press flex h-8 w-8 items-center justify-center rounded-sm border border-slate-600/60 text-slate-400 hover:border-cyan-300/60 hover:text-cyan-100"
              aria-label="Close debrief"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-[250px_minmax(0,1fr)]">
            <div
              className="relative flex flex-col items-center justify-center overflow-hidden rounded-sm border px-4 py-4 text-center"
              style={{
                borderColor: `${d.gradeColor}55`,
                background: `radial-gradient(circle at 50% 35%, ${d.gradeColor}1f, rgba(4,12,22,0.9) 70%)`,
              }}
            >
              <div className="hud-label !text-[9px]">MISSION GRADE</div>
              <div
                className="grade-pop font-display text-[104px] font-black leading-[0.95] tracking-tight"
                style={{ color: d.gradeColor, textShadow: `0 0 38px ${d.gradeColor}88, 0 0 90px ${d.gradeColor}44` }}
              >
                {d.grade}
              </div>
              <div
                className="mt-1 font-display text-[11px] font-bold tracking-[0.16em]"
                style={{ color: d.gradeColor }}
              >
                {d.gradeLabel}
              </div>
              <div className="mt-3 flex w-full items-center justify-center gap-1">
                {GRADE_SCALE.map((s) => {
                  const active = s.g === d.grade;
                  return (
                    <div
                      key={s.g}
                      className={`flex-1 rounded-sm border px-0.5 py-1 text-[8px] leading-tight ${
                        active ? 'font-bold' : 'border-slate-700/60 text-slate-500'
                      }`}
                      style={
                        active
                          ? { borderColor: `${d.gradeColor}aa`, backgroundColor: `${d.gradeColor}22`, color: d.gradeColor }
                          : undefined
                      }
                      title={s.note}
                    >
                      <div className="text-[9px]">{s.g}</div>
                      <div className="opacity-70">{s.note}</div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 text-[8px] tracking-[0.08em] text-slate-500">
                S+ REQUIRES ZERO RIM CONTACT (ACOUSTIC RATING SCORED SEPARATELY)
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <StatCard
                label="TOTAL CLIPPING RATE"
                value={d.clippingRatePct.toFixed(2)}
                unit="%"
                color={clipColor}
                big
                sub={`${d.rimHits} rim impact${d.rimHits === 1 ? '' : 's'} of ${d.totalResolved} resolved parcels`}
              />
              <StatCard
                label="MINIMUM RIM CLEARANCE"
                value={d.minClearanceMm.toFixed(1)}
                unit="mm"
                color={d.minClearanceMm < 15 ? (d.minClearanceMm <= 0.05 ? '#ff5b6c' : '#ffb347') : '#8ef0ff'}
                big
                sub={d.minClearanceMm <= 0.05 ? 'Rim surface contact registered' : d.minClearanceMm < 15 ? 'Inside 15 mm advisory band' : 'Outside advisory band'}
              />
              <StatCard
                label="PEAK EXIT VELOCITY"
                value={d.peakVelocity.toFixed(2)}
                unit="m/s"
                color="#39e6ff"
                sub="Bernoulli: v = 0.965 · √(2P/ρ), ρ = 1020 kg/m³"
              />
              <StatCard
                label="ACOUSTIC STEALTH RATING"
                value={d.acousticDb.toFixed(1)}
                unit="dB SPL"
                color={acousticColor}
                sub={d.stealthLabel}
              />
              <StatCard
                label="PEAK SPLASHBACK KE"
                value={d.peakSplashKE.toFixed(1)}
                unit="mJ"
                color={d.peakSplashKE > 30 ? '#ffb347' : '#8ef0ff'}
                sub="Kinetic energy deposited into splash ejecta"
              />
              <StatCard
                label="MISSION DURATION"
                value={d.durationS.toFixed(2)}
                unit="s"
                color="#c7d9ea"
                sub={`Bladder ${Math.round(d.initialVolumeMl)} → ${Math.round(d.finalVolumeMl)} mL // ${Math.round(d.totalResolved)} parcels`}
              />
            </div>
          </div>

          <div className="rounded-sm border border-cyan-300/12 bg-[#040c16]/70 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-[10px] font-semibold tracking-[0.18em] text-cyan-100/90">COLLISION ZONE RESOLUTION</span>
              <span className="text-[8.5px] tracking-[0.1em] text-slate-500">PARCEL CLASSIFICATION // 60 Hz EMISSION</span>
            </div>
            <div className="flex h-3.5 w-full overflow-hidden rounded-sm border border-slate-700/60 bg-slate-900">
              {zones.map((z) =>
                z.count > 0 ? (
                  <div
                    key={z.key}
                    className="h-full transition-all"
                    style={{ width: `${(z.count / total) * 100}%`, backgroundColor: z.color, boxShadow: `0 0 12px ${z.color}55 inset` }}
                    title={`${z.label}: ${z.count}`}
                  />
                ) : null,
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
              {zones.map((z) => (
                <div key={z.key} className="flex items-center justify-between gap-2 text-[9px]">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-block h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: z.color }} />
                    <span className="truncate text-slate-300">{z.label}</span>
                  </span>
                  <span className="hud-value shrink-0 font-semibold text-slate-200">
                    {z.count} <span className="text-slate-500">({((z.count / total) * 100).toFixed(1)}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-sm border border-cyan-300/12 bg-[#040c16]/70 p-3">
              <div className="mb-1.5 flex items-center gap-2">
                <Cpu size={12} className="text-amber-300" />
                <span className="font-display text-[10px] font-semibold tracking-[0.18em] text-cyan-100/90">CONTROL LOOP &amp; DISTURBANCE LOG</span>
              </div>
              <InfoRow
                k="PID AUTO-COMPENSATION"
                v={d.pidEngaged ? 'ENGAGED // CLOSED LOOP' : 'NOT ENGAGED // MANUAL AIM'}
                accent={d.pidEngaged ? '#5ff2c8' : '#94a3b8'}
              />
              <InfoRow k="PEAK PITCH TRIM" v={`${d.peakPitchTrimDeg.toFixed(2)}°`} accent={d.pidEngaged ? '#ffd08f' : undefined} />
              <InfoRow k="PEAK HIP LEAN" v={`${(d.peakHipLeanM * 100).toFixed(1)} cm`} accent={d.pidEngaged ? '#ffd08f' : undefined} />
              <InfoRow
                k="STREAM BIFURCATION"
                v={
                  d.rogueEpisodes > 0
                    ? `${d.rogueEpisodes} EPISODE${d.rogueEpisodes === 1 ? '' : 'S'} // PEAK ${d.peakRogueDivergenceDeg.toFixed(1)}° DIVERGENCE`
                    : 'NONE DETECTED'
                }
                accent={d.rogueEpisodes > 0 ? '#ffb347' : '#94a3b8'}
              />
              <InfoRow
                k="PANKHA / COOLER HAWA"
                v={`X ${d.windX >= 0 ? '+' : ''}${d.windX.toFixed(2)} / Z ${d.windZ >= 0 ? '+' : ''}${d.windZ.toFixed(2)} m/s // |W| ${windMag.toFixed(2)}`}
                accent={windMag > 1.5 ? '#ffb347' : undefined}
              />
              <InfoRow
                k="CORIOLIS"
                v={d.coriolisEnabled ? `ON // LAT ${Math.abs(d.latitudeDeg).toFixed(1)}° ${d.latitudeDeg >= 0 ? 'N' : 'S'}` : 'OFF'}
                accent={d.coriolisEnabled ? '#39e6ff' : '#94a3b8'}
              />
              <InfoRow k="PRESSURE PROFILE" v={`PEAK ${d.peakPressureKPa.toFixed(2)} → FINAL ${d.finalPressureKPa.toFixed(2)} kPa`} />
            </div>

            <div className="rounded-sm border border-cyan-300/12 bg-[#040c16]/70 p-3">
              <div className="mb-1.5 flex items-center gap-2">
                <Target size={12} className="text-cyan-300" />
                <span className="font-display text-[10px] font-semibold tracking-[0.18em] text-cyan-100/90">FLIGHT CONFIGURATION SNAPSHOT</span>
              </div>
              <InfoRow k="AIM SOLUTION" v={`PITCH ${d.config.aimPitchDeg >= 0 ? '+' : ''}${d.config.aimPitchDeg.toFixed(1)}° / YAW ${d.config.aimYawDeg >= 0 ? '+' : ''}${d.config.aimYawDeg.toFixed(1)}°`} />
              <InfoRow k="STANCE DISTANCE" v={`${d.config.stanceCm.toFixed(0)} cm`} />
              <InfoRow k="INITIAL BLADDER VOLUME" v={`${Math.round(d.config.initialVolumeMl)} mL`} />
              <InfoRow k="HAND TREMOR" v={`±${d.config.tremorDeg.toFixed(2)}°`} />
              <InfoRow k="SPLIT-STREAM PROBABILITY" v={`${d.config.bifurcationProb.toFixed(0)} %`} accent={d.config.bifurcationProb > 0 ? '#ffb347' : undefined} />
              <InfoRow
                k="ACOUSTIC NOTES"
                v={d.acousticDb >= 65 ? 'LOUD: DEAD-CENTER WATER IMPACT' : d.acousticDb >= 50 ? 'MODERATE: PORCELAIN/WATER MIX' : 'QUIET: DISPERSED IMPACT'}
                accent={d.acousticDb >= 65 ? '#ffb347' : '#8ef0ff'}
              />
              <InfoRow k="DEBRIEF STATUS" v="FINAL // ARCHIVED TO MISSION LOG" accent="#5ff2c8" />
            </div>
          </div>

          <div className="flex flex-col-reverse items-stretch gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 text-[8.5px] tracking-[0.1em] text-slate-500">
              <Wind size={11} />
              <span>ZERO-CLIPPING S+ IS ACHIEVABLE WITH PID AUTO-COMPENSATION ENGAGED BEFORE IGNITION.</span>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="btn-press flex items-center gap-1.5 rounded-sm border border-slate-600/70 px-3 py-2 text-[10px] font-semibold tracking-[0.12em] text-slate-300 hover:border-cyan-300/60 hover:text-cyan-100"
              >
                <Eye size={12} /> CLOSE &amp; INSPECT
              </button>
              <button
                type="button"
                onClick={onRecalibrate}
                className="btn-press flex items-center gap-1.5 rounded-sm border border-cyan-300/30 bg-cyan-400/[0.06] px-3 py-2 text-[10px] font-semibold tracking-[0.12em] text-cyan-200 hover:border-cyan-300/70 hover:bg-cyan-400/[0.12]"
              >
                <RotateCcw size={12} /> RECALIBRATE
              </button>
              <button
                type="button"
                onClick={onRunAgain}
                className="btn-press flex items-center gap-1.5 rounded-sm border border-cyan-200/80 bg-cyan-300 px-4 py-2 text-[10px] font-bold tracking-[0.14em] text-[#03121c] shadow-[0_0_22px_rgba(57,230,255,0.35)] hover:bg-cyan-200"
              >
                <Play size={12} /> RUN AGAIN
              </button>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 pb-1 text-[8px] tracking-[0.12em] text-slate-600">
            <Volume2 size={9} /> ACOUSTIC MODEL: 59–67 dB WATER SURFACE // 46.5–49 dB PORCELAIN SLOPE // 73–76 dB RIM CONTACT
          </div>
        </div>
      </div>
    </div>
  );
}
