import { AimPidController, type PidOutputs } from './PidController';
import { Perlin, clamp, lerp, mulberry32, smoothstep } from './PerlinNoise';

export const FLUID_DENSITY = 1020;
export const DYNAMIC_VISCOSITY = 0.00105;
export const SURFACE_TENSION = 0.058;
export const GRAVITY = 9.81;
export const AIR_DENSITY = 1.2;
export const DRAG_CD = 0.47;
export const EARTH_ROTATION = 7.2921159e-5;
export const NOZZLE_RADIUS = 0.0017;
export const JET_RADIUS = 0.0032;
export const NOZZLE_AREA = Math.PI * NOZZLE_RADIUS * NOZZLE_RADIUS;
export const NOZZLE_HEIGHT = 0.98;
export const NOZZLE_Z_OFFSET = 0.06;
export const MAX_HIP_LEAN = 0.26;
export const SIM_DT = 1 / 60;

export const RIM_CENTER_Y = 0.43;
export const RIM_AX = 0.17;
export const RIM_AZ = 0.23;
export const RIM_TUBE = 0.032;
export const RIM_TOP_Y = RIM_CENTER_Y + RIM_TUBE;
export const INNER_RX = RIM_AX - RIM_TUBE;
export const INNER_RZ = RIM_AZ - RIM_TUBE;
export const WATER_Y = 0.30;
export const WATER_RX = 0.1;
export const WATER_RZ = 0.14;
export const BOWL_CENTER_Z = 0.0;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Zone = 'Water_Zone' | 'Porcelain_Wall' | 'Rim_Collision_Torus' | 'Miss';
export type SimPhase = 'standby' | 'running' | 'complete';
export type AlertLevel = 'nominal' | 'warning' | 'critical' | 'anomaly' | 'standby';

export interface SimConfig {
  aimPitchDeg: number;
  aimYawDeg: number;
  stanceCm: number;
  initialVolumeMl: number;
  windX: number;
  windZ: number;
  coriolisEnabled: boolean;
  latitudeDeg: number;
  tremorDeg: number;
  bifurcationProb: number;
  pidEnabled: boolean;
}

export const DEFAULT_CONFIG: SimConfig = {
  aimPitchDeg: -27.2,
  aimYawDeg: 0,
  stanceCm: 80,
  initialVolumeMl: 350,
  windX: 0.45,
  windZ: 0.0,
  coriolisEnabled: false,
  latitudeDeg: 29.76,
  tremorDeg: 0.35,
  bifurcationProb: 0,
  pidEnabled: false,
};

export interface Parcel {
  id: number;
  pos: Vec3;
  vel: Vec3;
  age: number;
  massKg: number;
  rogue: boolean;
  breakupAge: number;
  broken: boolean;
  insideBowl: boolean;
  dispVel: Vec3;
  seed: number;
  alive: boolean;
}

export interface SplashParticle {
  pos: Vec3;
  vel: Vec3;
  age: number;
  life: number;
  radius: number;
  colorType: Zone;
}

export interface Ripple {
  time: number;
  x: number;
  z: number;
  strength: number;
}

export interface ZoneCounts {
  water: number;
  porcelain: number;
  rim: number;
  miss: number;
}

export interface PidTelemetry {
  pitchTrimDeg: number;
  yawTrimDeg: number;
  hipLeanM: number;
  pitchP: number;
  pitchI: number;
  pitchD: number;
  yawP: number;
  yawI: number;
  yawD: number;
  leanP: number;
  leanI: number;
  leanD: number;
}

export interface EngineSnapshot {
  phase: SimPhase;
  time: number;
  pressureKPa: number;
  exitVelocity: number;
  flowRateMlPerSec: number;
  volumeMl: number;
  initialVolumeMl: number;
  volumeFrac: number;
  clippingRatePct: number;
  currentClearanceMm: number;
  minClearanceMm: number;
  splashbackKE: number;
  peakSplashKE: number;
  acousticDb: number;
  weber: number;
  reynolds: number;
  breakupLengthM: number;
  coriolisDriftMm: number;
  peakVelocity: number;
  totalResolved: number;
  rimHits: number;
  counts: ZoneCounts;
  pidEnabled: boolean;
  pid: PidTelemetry;
  pidErrorMm: number;
  effectivePitchDeg: number;
  effectiveYawDeg: number;
  hipLeanM: number;
  tremorPitchDeg: number;
  tremorYawDeg: number;
  swayRollDeg: number;
  swayPitchDeg: number;
  swayYawDeg: number;
  rogueActive: boolean;
  rogueDivergenceDeg: number;
  rogueAzimuthDeg: number;
  alarmActive: boolean;
  recentClip: boolean;
  lastClipAge: number;
  alertLevel: AlertLevel;
  alertTitle: string;
  alertDetail: string;
  windX: number;
  windZ: number;
  nozzle: Vec3;
  predictedImpactX: number;
  predictedImpactZ: number;
  parcels: Parcel[];
  splash: SplashParticle[];
  primaryRibbon: Vec3[];
  rogueRibbon: Vec3[];
  predictedPath: Vec3[];
  ripples: Ripple[];
}

export type HudSnapshot = Omit<
  EngineSnapshot,
  'parcels' | 'splash' | 'primaryRibbon' | 'rogueRibbon' | 'predictedPath' | 'ripples'
>;

export interface TelemetrySample {
  t: number;
  pressure: number;
  clearance: number;
  splash: number;
}

export interface Debrief {
  missionId: string;
  grade: string;
  gradeLabel: string;
  gradeColor: string;
  clippingRatePct: number;
  minClearanceMm: number;
  peakVelocity: number;
  acousticDb: number;
  stealthLabel: string;
  peakSplashKE: number;
  durationS: number;
  totalResolved: number;
  counts: ZoneCounts;
  rimHits: number;
  pidEngaged: boolean;
  rogueEpisodes: number;
  peakRogueDivergenceDeg: number;
  peakPitchTrimDeg: number;
  peakHipLeanM: number;
  windX: number;
  windZ: number;
  coriolisEnabled: boolean;
  latitudeDeg: number;
  initialVolumeMl: number;
  finalVolumeMl: number;
  peakPressureKPa: number;
  finalPressureKPa: number;
  config: SimConfig;
}

export function nozzlePosition(cfg: SimConfig, hipLeanM: number): Vec3 {
  const lean = clamp(hipLeanM, 0, MAX_HIP_LEAN);
  return {
    x: 0,
    y: NOZZLE_HEIGHT - 0.01 * (lean / MAX_HIP_LEAN),
    z: cfg.stanceCm / 100 - lean - NOZZLE_Z_OFFSET,
  };
}

export function directionFromAngles(pitchDeg: number, yawDeg: number): Vec3 {
  const p = (pitchDeg * Math.PI) / 180;
  const y = (yawDeg * Math.PI) / 180;
  const cp = Math.cos(p);
  return { x: Math.sin(y) * cp, y: Math.sin(p), z: -Math.cos(y) * cp };
}

export function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function ellipseSignedDistance(x: number, z: number, ax: number, az: number): number {
  const q = Math.hypot(x / ax, z / az);
  if (q < 1e-7) return -Math.min(ax, az);
  const gx = x / (ax * ax * q);
  const gz = z / (az * az * q);
  const g = Math.hypot(gx, gz) || 1e-9;
  return (q - 1) / g;
}

export function rimSDF(x: number, y: number, z: number): number {
  const dEllipse = ellipseSignedDistance(x, z, RIM_AX, RIM_AZ);
  const dy = y - RIM_CENTER_Y;
  return Math.hypot(dEllipse, dy) - RIM_TUBE;
}

function bowlWallQ(x: number, y: number, z: number): number {
  const t = clamp((y - WATER_Y) / (RIM_CENTER_Y - WATER_Y), 0, 1);
  const rx = lerp(WATER_RX, INNER_RX, t);
  const rz = lerp(WATER_RZ, INNER_RZ, t);
  return Math.hypot(x / rx, z / rz);
}

function outerBodyRadii(y: number): { rx: number; rz: number } {
  let rx: number;
  if (y < 0.03) rx = 0.13;
  else if (y < 0.13) rx = lerp(0.13, 0.105, smoothstep(0.03, 0.13, y));
  else if (y < 0.23) rx = lerp(0.105, 0.085, smoothstep(0.13, 0.23, y));
  else if (y < 0.32) rx = lerp(0.085, 0.165, smoothstep(0.23, 0.32, y));
  else if (y < 0.39) rx = lerp(0.165, 0.198, smoothstep(0.32, 0.39, y));
  else rx = 0.2;
  return { rx, rz: rx * 1.35 };
}

function insideOuterBody(x: number, y: number, z: number): boolean {
  if (y < 0 || y > RIM_TOP_Y) return false;
  const { rx, rz } = outerBodyRadii(y);
  return (x * x) / (rx * rx) + (z * z) / (rz * rz) < 1;
}

function insideTank(x: number, y: number, z: number): boolean {
  return Math.abs(x) < 0.2 && y > 0.38 && y < 0.84 && z < -0.265 && z > -0.52;
}

export function basePressureKPa(initialVolumeMl: number): number {
  return 8.0 + 2.5 * clamp((initialVolumeMl - 200) / 400, 0, 1);
}

export function surgeFactor(t: number): number {
  if (t < 0.35) return lerp(0.75, 1.12, smoothstep(0, 0.35, t));
  if (t < 0.5) return 1.12;
  return lerp(1.12, 1.0, smoothstep(0.5, 1.0, t));
}

export function volumeDecayFactor(volumeFrac: number): number {
  const f = clamp(volumeFrac, 0, 1);
  return 0.42 + 0.58 * Math.exp(-3.2 * (1 - f));
}

export function pressureKPa(t: number, volumeMl: number, initialVolumeMl: number): number {
  if (volumeMl <= 0) return 0;
  const base = basePressureKPa(initialVolumeMl);
  return base * surgeFactor(t) * volumeDecayFactor(volumeMl / initialVolumeMl);
}

export function exitVelocity(PKPa: number, rho = FLUID_DENSITY, mu = DYNAMIC_VISCOSITY): number {
  if (PKPa <= 0) return 0;
  const cd = clamp(0.965 - 0.05 * (mu / 0.00105 - 1), 0.7, 0.99);
  return cd * Math.sqrt((2 * PKPa * 1000) / rho);
}

export interface RayleighResult {
  breakupTimeS: number;
  breakupLengthM: number;
  omega: number;
  weber: number;
  ohnesorge: number;
}

export function rayleighPlateau(v: number, tremorDeg: number): RayleighResult {
  const r = JET_RADIUS;
  const rho = FLUID_DENSITY;
  const sigma = SURFACE_TENSION;
  const oh = DYNAMIC_VISCOSITY / Math.sqrt(rho * sigma * r);
  const omega = (0.343 * Math.sqrt(sigma / (rho * r * r * r))) / (1 + oh);
  const eps0 = clamp(0.028 + 0.014 * tremorDeg, 0.018, 0.09);
  const tb = Math.log(1 / eps0) / omega;
  const weber = (rho * v * v * (2 * r)) / sigma;
  return { breakupTimeS: tb, breakupLengthM: Math.max(0, v) * tb, omega, weber, ohnesorge: oh };
}

function coriolisAccel(v: Vec3, latitudeDeg: number, enabled: boolean): Vec3 {
  if (!enabled) return { x: 0, y: 0, z: 0 };
  const phi = (latitudeDeg * Math.PI) / 180;
  const oy = EARTH_ROTATION * Math.sin(phi);
  const oz = -EARTH_ROTATION * Math.cos(phi);
  return {
    x: -2 * (oy * v.z - oz * v.y),
    y: -2 * (oz * v.x),
    z: -2 * (-oy * v.x),
  };
}

export interface ForceContext {
  windX: number;
  windZ: number;
  coriolisEnabled: boolean;
  latitudeDeg: number;
}

export function parcelAccel(v: Vec3, ctx: ForceContext, dragK = dragFactor()): Vec3 {
  const rx = v.x - ctx.windX;
  const ry = v.y;
  const rz = v.z - ctx.windZ;
  const rel = Math.hypot(rx, ry, rz);
  const cor = coriolisAccel(v, ctx.latitudeDeg, ctx.coriolisEnabled);
  return {
    x: -dragK * rel * rx + cor.x,
    y: -GRAVITY - dragK * rel * ry + cor.y,
    z: -dragK * rel * rz + cor.z,
  };
}

export function dragFactor(): number {
  return (3 * AIR_DENSITY * DRAG_CD) / (8 * FLUID_DENSITY * JET_RADIUS);
}

export interface PredictionResult {
  x: number;
  z: number;
  time: number;
  path: Vec3[];
  reachedTarget: boolean;
}

export function predictImpact(
  start: Vec3,
  pitchDeg: number,
  yawDeg: number,
  v0: number,
  ctx: ForceContext,
  maxTime = 3.5,
  pathSamples = 0,
): PredictionResult {
  const dir = directionFromAngles(pitchDeg, yawDeg);
  const pos: Vec3 = { ...start };
  const vel: Vec3 = { x: dir.x * v0, y: dir.y * v0, z: dir.z * v0 };
  const h = 0.004;
  let t = 0;
  const path: Vec3[] = pathSamples > 0 ? [{ ...pos }] : [];
  const sampleEvery = Math.max(1, Math.floor(0.03 / h));
  let step = 0;
  while (t < maxTime) {
    const a = parcelAccel(vel, ctx);
    vel.x += a.x * h;
    vel.y += a.y * h;
    vel.z += a.z * h;
    pos.x += vel.x * h;
    pos.y += vel.y * h;
    pos.z += vel.z * h;
    t += h;
    step++;
    if (pos.y <= WATER_Y) {
      if (pathSamples > 0) path.push({ ...pos });
      return { x: pos.x, z: pos.z, time: t, path, reachedTarget: true };
    }
    if (pos.y < -0.4) break;
    if (pathSamples > 0 && step % sampleEvery === 0) path.push({ ...pos });
  }
  return { x: pos.x, z: pos.z, time: t, path, reachedTarget: false };
}

export interface ProbeResult {
  minRimSdf: number;
  zone: Zone | null;
  impact: Vec3 | null;
}

export function probeTrajectory(start: Vec3, pitchDeg: number, yawDeg: number, v0: number, ctx: ForceContext): ProbeResult {
  const dir = directionFromAngles(pitchDeg, yawDeg);
  const pos: Vec3 = { ...start };
  const vel: Vec3 = { x: dir.x * v0, y: dir.y * v0, z: dir.z * v0 };
  const h = 0.0025;
  let minSdf = Infinity;
  let insideBowl = false;
  let t = 0;
  if (v0 < 0.05) {
    return { minRimSdf: rimSDF(pos.x, pos.y, pos.z), zone: null, impact: null };
  }
  while (t < 4.0) {
    const a = parcelAccel(vel, ctx);
    vel.x += a.x * h;
    vel.y += a.y * h;
    vel.z += a.z * h;
    pos.x += vel.x * h;
    pos.y += vel.y * h;
    pos.z += vel.z * h;
    t += h;
    const sdf = rimSDF(pos.x, pos.y, pos.z);
    if (sdf < minSdf) minSdf = sdf;
    if (sdf <= 0.001) return { minRimSdf: 0, zone: 'Rim_Collision_Torus', impact: { ...pos } };
    if (!insideBowl && pos.y < RIM_TOP_Y && pos.y > WATER_Y) {
      if (Math.hypot(pos.x / INNER_RX, pos.z / INNER_RZ) < 0.985) insideBowl = true;
    }
    if (insideBowl) {
      if (pos.y <= WATER_Y) {
        const water = Math.hypot(pos.x / WATER_RX, pos.z / WATER_RZ) <= 1;
        return { minRimSdf: Math.max(0, minSdf), zone: water ? 'Water_Zone' : 'Porcelain_Wall', impact: { ...pos } };
      }
      if (bowlWallQ(pos.x, pos.y, pos.z) > 1.02) {
        return { minRimSdf: Math.max(0, minSdf), zone: 'Porcelain_Wall', impact: { ...pos } };
      }
    } else {
      if (pos.y < RIM_TOP_Y && (insideOuterBody(pos.x, pos.y, pos.z) || insideTank(pos.x, pos.y, pos.z))) {
        return { minRimSdf: Math.max(0, minSdf), zone: 'Porcelain_Wall', impact: { ...pos } };
      }
    }
    if (pos.y <= 0) return { minRimSdf: Math.max(0, minSdf), zone: 'Miss', impact: { ...pos } };
  }
  return { minRimSdf: Math.max(0, minSdf), zone: null, impact: null };
}

const MAX_SPLASH = 900;
const MAX_PARCELS = 900;
const SPLASH_WINDOW_S = 0.65;

export class AeroSimulation {
  config: SimConfig;
  snapshot: EngineSnapshot;
  phase: SimPhase = 'standby';
  private pid = new AimPidController();
  private perlinTremor = new Perlin(0xa3f1);
  private perlinSway = new Perlin(0x51c7);
  private rng = mulberry32(0xc0ffee);
  private seedCounter = 1;
  private nextMissionSeed = 0x51a7;

  private volumeMl = 350;
  private time = 0;
  private parcels: Parcel[] = [];
  private splash: SplashParticle[] = [];
  private ripples: Ripple[] = [];
  private pidOutputs: PidOutputs | null = null;
  private pidEngagedThisRun = false;
  private lastClipTime = -100;
  private splashEvents: { t: number; energy: number }[] = [];
  private acousticEnergySum = 0;
  private acousticCount = 0;
  private counts: ZoneCounts = { water: 0, porcelain: 0, rim: 0, miss: 0 };
  private totalResolved = 0;
  private peakVelocity = 0;
  private peakPressure = 0;
  private peakSplashKE = 0;
  private minClearanceMm = Infinity;
  private peakRogueDivergenceDeg = 0;
  private rogueEpisodes = 0;
  private peakPitchTrimDeg = 0;
  private peakHipLeanM = 0;
  private emptyTime = 0;
  private missionId = 'URN-0000';

  private rogueActive = false;
  private rogueDivergenceDeg = 0;
  private rogueAzimuthDeg = 0;
  private rogueDir: Vec3 = { x: 0, y: 0, z: -1 };
  private nextAnomalyEpoch = 0;
  private nextRogueAngleAt = 0;

  constructor(config: SimConfig = DEFAULT_CONFIG) {
    this.config = { ...config };
    this.snapshot = this.blankSnapshot();
    this.reset();
  }

  get missionCode(): string {
    return this.missionId;
  }

  private blankSnapshot(): EngineSnapshot {
    return {
      phase: 'standby',
      time: 0,
      pressureKPa: 0,
      exitVelocity: 0,
      flowRateMlPerSec: 0,
      volumeMl: this.config.initialVolumeMl,
      initialVolumeMl: this.config.initialVolumeMl,
      volumeFrac: 1,
      clippingRatePct: 0,
      currentClearanceMm: 0,
      minClearanceMm: 0,
      splashbackKE: 0,
      peakSplashKE: 0,
      acousticDb: 0,
      weber: 0,
      reynolds: 0,
      breakupLengthM: 0,
      coriolisDriftMm: 0,
      peakVelocity: 0,
      totalResolved: 0,
      rimHits: 0,
      counts: { water: 0, porcelain: 0, rim: 0, miss: 0 },
      pidEnabled: this.config.pidEnabled,
      pid: {
        pitchTrimDeg: 0,
        yawTrimDeg: 0,
        hipLeanM: 0,
        pitchP: 0,
        pitchI: 0,
        pitchD: 0,
        yawP: 0,
        yawI: 0,
        yawD: 0,
        leanP: 0,
        leanI: 0,
        leanD: 0,
      },
      pidErrorMm: 0,
      effectivePitchDeg: this.config.aimPitchDeg,
      effectiveYawDeg: this.config.aimYawDeg,
      hipLeanM: 0,
      tremorPitchDeg: 0,
      tremorYawDeg: 0,
      swayRollDeg: 0,
      swayPitchDeg: 0,
      swayYawDeg: 0,
      rogueActive: false,
      rogueDivergenceDeg: 0,
      rogueAzimuthDeg: 0,
      alarmActive: false,
      recentClip: false,
      lastClipAge: 100,
      alertLevel: 'standby',
      alertTitle: 'STANDBY: AWAITING IGNITION',
      alertDetail: '',
      windX: this.config.windX,
      windZ: this.config.windZ,
      nozzle: nozzlePosition(this.config, 0),
      predictedImpactX: 0,
      predictedImpactZ: 0,
      parcels: [],
      splash: [],
      primaryRibbon: [],
      rogueRibbon: [],
      predictedPath: [],
      ripples: [],
    };
  }

  setConfig(partial: Partial<SimConfig>) {
    const wasPid = this.config.pidEnabled;
    this.config = { ...this.config, ...partial };
    if (wasPid && !this.config.pidEnabled) {
      this.pid.reset();
      this.pidOutputs = null;
    }
    if (this.phase === 'standby') {
      if (this.config.pidEnabled) {
        this.pid.reset();
        this.pidOutputs = null;
      }
      this.volumeMl = this.config.initialVolumeMl;
      this.refreshPreview();
    } else if (this.phase === 'running') {
      this.snapshot.pidEnabled = this.config.pidEnabled;
    }
  }

  reset() {
    this.phase = 'standby';
    this.volumeMl = this.config.initialVolumeMl;
    this.emptyTime = 0;
    this.time = 0;
    this.parcels = [];
    this.splash = [];
    this.ripples = [];
    this.pid.reset();
    this.pidOutputs = null;
    this.pidEngagedThisRun = false;
    this.lastClipTime = -100;
    this.splashEvents = [];
    this.acousticEnergySum = 0;
    this.acousticCount = 0;
    this.counts = { water: 0, porcelain: 0, rim: 0, miss: 0 };
    this.totalResolved = 0;
    this.peakVelocity = 0;
    this.peakPressure = 0;
    this.peakSplashKE = 0;
    this.minClearanceMm = Infinity;
    this.peakRogueDivergenceDeg = 0;
    this.rogueEpisodes = 0;
    this.peakPitchTrimDeg = 0;
    this.peakHipLeanM = 0;
    this.rogueActive = false;
    this.rogueDivergenceDeg = 0;
    this.rogueAzimuthDeg = 0;
    this.nextAnomalyEpoch = 0;
    this.nextRogueAngleAt = 0;
    this.rng = mulberry32(0xc0ffee);
    this.perlinTremor = new Perlin(0xa3f1);
    this.perlinSway = new Perlin(0x51c7);
    this.seedCounter = 1;
    this.snapshot = this.blankSnapshot();
    this.refreshPreview();
  }

  start() {
    this.reset();
    this.nextMissionSeed = (this.nextMissionSeed * 1664525 + 1013904223) >>> 0;
    this.missionId = `URN-${String((this.nextMissionSeed % 9000) + 1000)}`;
    this.phase = 'running';
    this.time = 0;
    this.volumeMl = this.config.initialVolumeMl;
    this.minClearanceMm = Infinity;
    this.snapshot.phase = 'running';
    this.updateDerived(0, true);
  }

  private forceCtx(): ForceContext {
    return {
      windX: this.config.windX,
      windZ: this.config.windZ,
      coriolisEnabled: this.config.coriolisEnabled,
      latitudeDeg: this.config.latitudeDeg,
    };
  }

  private tremorAt(t: number) {
    const amp = this.config.tremorDeg;
    const tp = amp * (0.68 * this.perlinTremor.fbm(t * 5.1, 1.7, 2) + 0.32 * this.perlinTremor.noise2D(t * 11.3, 9.1));
    const ty = amp * (0.68 * this.perlinTremor.fbm(t * 4.7, 21.4, 2) + 0.32 * this.perlinTremor.noise2D(t * 10.7, 31.8));
    const swayRoll = 0.55 * this.perlinSway.fbm(t * 0.42, 3.3, 2) + 0.18 * this.perlinSway.noise2D(t * 1.6, 7.7);
    const swayPitch = 0.4 * this.perlinSway.fbm(t * 0.35, 13.1, 2);
    const swayYaw = 0.35 * this.perlinSway.fbm(t * 0.38, 23.9, 2);
    return { tp, ty, swayRoll, swayPitch, swayYaw };
  }

  private updateDerived(dt: number, allowPidStep: boolean) {
    const cfg = this.config;
    const ctx = this.forceCtx();
    const tremor = this.tremorAt(this.time);
    const P = pressureKPa(this.time, this.volumeMl, cfg.initialVolumeMl);
    const v0 = exitVelocity(P);
    const rp = rayleighPlateau(v0, cfg.tremorDeg);
    const flowMl = v0 * NOZZLE_AREA * 1e6;

    if (this.phase === 'running') {
      this.updateAnomaly();
    } else if (this.phase === 'standby') {
      this.rogueActive = false;
    }

    let trims: PidOutputs = {
      pitchTrimDeg: 0,
      yawTrimDeg: 0,
      hipLeanM: 0,
      pitch: { output: 0, p: 0, i: 0, d: 0, error: 0 },
      yaw: { output: 0, p: 0, i: 0, d: 0, error: 0 },
      lean: { output: 0, p: 0, i: 0, d: 0, error: 0 },
    };
    let prediction: PredictionResult;
    let errorMm = 0;

    if (cfg.pidEnabled) {
      const canStep = allowPidStep && this.volumeMl > 0;
      if (!this.pidOutputs) {
        this.pid.reset();
        if (this.volumeMl > 0) this.initializePidFeedforward(v0, ctx);
      }
      const prev = this.pidOutputs ?? trims;
      const leanPrev = prev.hipLeanM;
      const nozzlePrev = nozzlePosition(cfg, leanPrev);
      const pitchPrev = cfg.aimPitchDeg + prev.pitchTrimDeg;
      const yawPrev = cfg.aimYawDeg + prev.yawTrimDeg;
      const predPrev = predictImpact(nozzlePrev, pitchPrev, yawPrev, v0, ctx);
      if (canStep) {
        const s = this.pidSensitivities(cfg, trims, pitchPrev, yawPrev, leanPrev, v0, ctx);
        const wPitch = 0.55;
        const wLean = 0.45;
        const errPitchDeg = clamp((-predPrev.z * wPitch) / s.dzPitch, -60, 60);
        const errLeanM = clamp((-predPrev.z * wLean) / s.dzLean, -0.35, 0.35);
        const errYawDeg = clamp(-predPrev.x / s.dxYaw, -28, 28);
        trims = this.pid.update({ ez: errPitchDeg, ex: errYawDeg, lean: errLeanM }, dt);
        this.pidOutputs = trims;
        this.pidEngagedThisRun = true;
        this.peakPitchTrimDeg = Math.max(this.peakPitchTrimDeg, Math.abs(trims.pitchTrimDeg));
        this.peakHipLeanM = Math.max(this.peakHipLeanM, trims.hipLeanM);
      } else {
        trims = prev;
      }
      const nozzle = nozzlePosition(cfg, trims.hipLeanM);
      const pitch = cfg.aimPitchDeg + trims.pitchTrimDeg;
      const yaw = cfg.aimYawDeg + trims.yawTrimDeg;
      prediction = predictImpact(nozzle, pitch, yaw, v0, ctx);
      errorMm = Math.hypot(prediction.x, prediction.z) * 1000;
    } else {
      this.pidOutputs = null;
      const nozzle = nozzlePosition(cfg, 0);
      prediction = predictImpact(nozzle, cfg.aimPitchDeg, cfg.aimYawDeg, v0, ctx);
      errorMm = Math.hypot(prediction.x, prediction.z) * 1000;
    }

    const lean = clamp(trims.hipLeanM, 0, MAX_HIP_LEAN);
    const nozzle = nozzlePosition(cfg, lean);
    const effPitch = cfg.aimPitchDeg + trims.pitchTrimDeg;
    const effYaw = cfg.aimYawDeg + trims.yawTrimDeg;
    const predPath = predictImpact(nozzle, effPitch, effYaw, v0, ctx, 3.5, 44).path;

    let coriolisDriftMm = 0;
    if (cfg.coriolisEnabled) {
      const noCor = predictImpact(nozzle, effPitch, effYaw, v0, { ...ctx, coriolisEnabled: false });
      coriolisDriftMm = Math.hypot(prediction.x - noCor.x, prediction.z - noCor.z) * 1000;
    }

    let primaryRibbon: Vec3[] = [];
    let rogueRibbon: Vec3[] = [];
    if (this.phase === 'running' && this.volumeMl > 0 && v0 > 0.05) {
      const primaryDir = directionFromAngles(effPitch + tremor.tp, effYaw + tremor.ty);
      primaryRibbon = this.traceRibbon(nozzle, primaryDir, v0, rp.breakupLengthM, ctx);
      if (this.rogueActive) {
        const rdir = normalize({
          x: this.rogueDir.x + Math.sin((tremor.ty * Math.PI) / 180) * 0.08,
          y: this.rogueDir.y + Math.sin((tremor.tp * Math.PI) / 180) * 0.08,
          z: this.rogueDir.z,
        });
        rogueRibbon = this.traceRibbon(nozzle, rdir, v0, rp.breakupLengthM, ctx);
      }
    }

    let clearanceSdf: number;
    if (this.volumeMl <= 0 || v0 < 0.05) {
      clearanceSdf = 0;
    } else {
      const primaryProbe = probeTrajectory(
        nozzle,
        effPitch + tremor.tp,
        effYaw + tremor.ty,
        v0,
        ctx,
      );
      clearanceSdf = primaryProbe.minRimSdf;
      if (this.rogueActive) {
        clearanceSdf = Math.min(clearanceSdf, probeDirection(nozzle, this.rogueDir, v0, ctx));
      }
    }
    const currentClearanceMm = this.volumeMl <= 0 ? 0 : Math.max(0, clearanceSdf) * 1000;
    if (this.phase === 'running' && this.volumeMl > 0) {
      this.minClearanceMm = Math.min(this.minClearanceMm, currentClearanceMm);
    } else if (this.phase === 'standby') {
      this.minClearanceMm = currentClearanceMm;
    }

    this.splashEvents = this.splashEvents.filter((e) => this.time - e.t <= SPLASH_WINDOW_S);
    const rollingSplash = this.splashEvents.reduce((s, e) => s + e.energy, 0);
    if (this.phase === 'running') this.peakSplashKE = Math.max(this.peakSplashKE, rollingSplash);

    const clippingRatePct = this.totalResolved > 0 ? (this.counts.rim / this.totalResolved) * 100 : 0;
    const acousticDb = this.acousticCount > 0 ? 10 * Math.log10(this.acousticEnergySum / this.acousticCount) : 0;
    const alarmActive = this.phase === 'running' && clippingRatePct >= 1;
    const lastClipAge = this.time - this.lastClipTime;
    const recentClip = this.phase === 'running' && lastClipAge >= 0 && lastClipAge < 0.45;
    const volumeFrac = cfg.initialVolumeMl > 0 ? clamp(this.volumeMl / cfg.initialVolumeMl, 0, 1) : 0;

    let alertLevel: AlertLevel = 'nominal';
    let alertTitle = 'TRAJECTORY: NOMINAL';
    let alertDetail = '';
    if (this.phase === 'standby') {
      alertLevel = 'standby';
      alertTitle = 'STANDBY: AWAITING IGNITION';
      alertDetail = `PRE-FLIGHT PREDICTION // ${currentClearanceMm.toFixed(1)} mm RIM MARGIN // PID ${cfg.pidEnabled ? 'ARMED' : 'OFF'}`;
    } else if (this.phase === 'complete') {
      if (clippingRatePct === 0) {
        alertLevel = 'nominal';
        alertTitle = 'TRAJECTORY: ZERO-CLIPPING CONFIRMED';
      } else if (clippingRatePct >= 1) {
        alertLevel = 'critical';
        alertTitle = 'CRITICAL: RIM CLIPPING DETECTED';
      } else {
        alertLevel = 'warning';
        alertTitle = 'RIM GRAZE RECORDED (BELOW ALARM THRESHOLD)';
      }
      alertDetail = `DEBRIEF READY // CLIP ${clippingRatePct.toFixed(2)}% // MIN MARGIN ${(isFinite(this.minClearanceMm) ? this.minClearanceMm : 0).toFixed(1)} mm`;
    } else if (alarmActive) {
      alertLevel = 'critical';
      alertTitle = 'CRITICAL: RIM CLIPPING DETECTED';
      alertDetail = `CLIP RATE ${clippingRatePct.toFixed(2)}% ≥ 1.00% THRESHOLD // ${this.counts.rim} RIM IMPACTS // MARGIN ${currentClearanceMm.toFixed(1)} mm`;
    } else if (this.rogueActive) {
      alertLevel = 'anomaly';
      alertTitle = 'ANOMALY: STREAM BIFURCATION';
      alertDetail = `ROGUE STREAM Δθ ${this.rogueDivergenceDeg.toFixed(1)}° // AZ ${this.rogueAzimuthDeg.toFixed(0)}° // CLIP ${clippingRatePct.toFixed(2)}%`;
    } else if (recentClip) {
      alertLevel = 'warning';
      alertTitle = 'WARNING: RIM GRAZE DETECTED';
      alertDetail = `CONTACT BELOW 1.00% ALARM THRESHOLD // CLIP ${clippingRatePct.toFixed(2)}% // MARGIN 0.0 mm`;
    } else if (volumeFrac > 0 && volumeFrac < 0.28) {
      alertLevel = cfg.pidEnabled ? 'nominal' : 'warning';
      alertTitle = cfg.pidEnabled ? 'TRAJECTORY: PID LOCK (NOMINAL)' : 'WARNING: END-STAGE DROOP IMMINENT';
      alertDetail = `BLADDER ${(volumeFrac * 100).toFixed(0)}% // PRESSURE ${P.toFixed(2)} kPa // MARGIN ${currentClearanceMm.toFixed(1)} mm`;
    } else if (currentClearanceMm < 15) {
      alertLevel = 'warning';
      alertTitle = 'WARNING: RIM CLEARANCE LOW';
      alertDetail = `MARGIN ${currentClearanceMm.toFixed(1)} mm < 15.0 mm ADVISORY // CLIP ${clippingRatePct.toFixed(2)}%`;
    } else if (cfg.pidEnabled) {
      alertLevel = 'nominal';
      alertTitle = 'TRAJECTORY: PID LOCK (NOMINAL)';
      alertDetail = `PREDICTED MISS ${errorMm.toFixed(1)} mm // ΔPITCH ${trims.pitchTrimDeg.toFixed(2)}° // LEAN ${(trims.hipLeanM * 100).toFixed(1)} cm`;
    } else {
      alertLevel = 'nominal';
      alertTitle = 'TRAJECTORY: NOMINAL';
      alertDetail = `MARGIN ${currentClearanceMm.toFixed(1)} mm // CLIP ${clippingRatePct.toFixed(2)}% // PID STANDBY`;
    }

    const s = this.snapshot;
    s.phase = this.phase;
    s.time = this.time;
    s.pressureKPa = P;
    s.exitVelocity = v0;
    s.flowRateMlPerSec = flowMl;
    s.volumeMl = this.volumeMl;
    s.initialVolumeMl = cfg.initialVolumeMl;
    s.volumeFrac = volumeFrac;
    s.clippingRatePct = clippingRatePct;
    s.currentClearanceMm = currentClearanceMm;
    s.minClearanceMm = isFinite(this.minClearanceMm) ? this.minClearanceMm : currentClearanceMm;
    s.splashbackKE = rollingSplash;
    s.peakSplashKE = this.peakSplashKE;
    s.acousticDb = acousticDb;
    s.weber = rp.weber;
    s.reynolds = (FLUID_DENSITY * v0 * 2 * NOZZLE_RADIUS) / DYNAMIC_VISCOSITY;
    s.breakupLengthM = rp.breakupLengthM;
    s.coriolisDriftMm = coriolisDriftMm;
    s.peakVelocity = this.peakVelocity;
    s.totalResolved = this.totalResolved;
    s.rimHits = this.counts.rim;
    s.counts = { ...this.counts };
    s.pidEnabled = cfg.pidEnabled;
    s.pid = {
      pitchTrimDeg: trims.pitchTrimDeg,
      yawTrimDeg: trims.yawTrimDeg,
      hipLeanM: trims.hipLeanM,
      pitchP: trims.pitch.p,
      pitchI: trims.pitch.i,
      pitchD: trims.pitch.d,
      yawP: trims.yaw.p,
      yawI: trims.yaw.i,
      yawD: trims.yaw.d,
      leanP: trims.lean.p,
      leanI: trims.lean.i,
      leanD: trims.lean.d,
    };
    s.pidErrorMm = errorMm;
    s.effectivePitchDeg = effPitch;
    s.effectiveYawDeg = effYaw;
    s.hipLeanM = lean;
    s.tremorPitchDeg = tremor.tp;
    s.tremorYawDeg = tremor.ty;
    s.swayRollDeg = tremor.swayRoll;
    s.swayPitchDeg = tremor.swayPitch;
    s.swayYawDeg = tremor.swayYaw;
    s.rogueActive = this.rogueActive;
    s.rogueDivergenceDeg = this.rogueDivergenceDeg;
    s.rogueAzimuthDeg = this.rogueAzimuthDeg;
    s.alarmActive = alarmActive;
    s.recentClip = recentClip;
    s.lastClipAge = lastClipAge;
    s.alertLevel = alertLevel;
    s.alertTitle = alertTitle;
    s.alertDetail = alertDetail;
    s.windX = cfg.windX;
    s.windZ = cfg.windZ;
    s.nozzle = nozzle;
    s.predictedImpactX = prediction.x;
    s.predictedImpactZ = prediction.z;
    s.parcels = this.parcels;
    s.splash = this.splash;
    s.primaryRibbon = primaryRibbon;
    s.rogueRibbon = rogueRibbon;
    s.predictedPath = predPath;
    s.ripples = this.ripples;
  }

  private pidSensitivities(
    cfg: SimConfig,
    trims: PidOutputs,
    pitchPrev: number,
    yawPrev: number,
    leanPrev: number,
    v0: number,
    ctx: ForceContext,
  ): { dzPitch: number; dzLean: number; dxYaw: number } {
    const dp = 0.5;
    const dl = 0.02;
    const dy = 0.5;
    const pPlus = predictImpact(nozzlePosition(cfg, leanPrev), pitchPrev + dp, yawPrev, v0, ctx).z;
    const pMinus = predictImpact(nozzlePosition(cfg, leanPrev), pitchPrev - dp, yawPrev, v0, ctx).z;
    let dzPitch = (pPlus - pMinus) / (2 * dp);
    if (Math.abs(dzPitch) < 0.004) dzPitch = dzPitch >= 0 ? 0.004 : -0.004;

    let dzLean: number;
    if (leanPrev + dl <= MAX_HIP_LEAN) {
      const zPlus = predictImpact(nozzlePosition(cfg, leanPrev + dl), pitchPrev, yawPrev, v0, ctx).z;
      const zZero = predictImpact(nozzlePosition(cfg, leanPrev), pitchPrev, yawPrev, v0, ctx).z;
      dzLean = (zPlus - zZero) / dl;
    } else {
      const zZero = predictImpact(nozzlePosition(cfg, leanPrev), pitchPrev, yawPrev, v0, ctx).z;
      const zMinus = predictImpact(nozzlePosition(cfg, leanPrev - dl), pitchPrev, yawPrev, v0, ctx).z;
      dzLean = (zZero - zMinus) / dl;
    }
    if (Math.abs(dzLean) < 0.35) dzLean = dzLean >= 0 ? 0.35 : -0.35;

    const xPlus = predictImpact(nozzlePosition(cfg, leanPrev), pitchPrev, yawPrev + dy, v0, ctx).x;
    const xMinus = predictImpact(nozzlePosition(cfg, leanPrev), pitchPrev, yawPrev - dy, v0, ctx).x;
    let dxYaw = (xPlus - xMinus) / (2 * dy);
    if (Math.abs(dxYaw) < 0.004) dxYaw = dxYaw >= 0 ? 0.004 : -0.004;
    void trims;
    return { dzPitch, dzLean, dxYaw };
  }

  private initializePidFeedforward(v0: number, ctx: ForceContext) {
    const cfg = this.config;
    const nozzle = nozzlePosition(cfg, 0);
    const fz = (trim: number) => predictImpact(nozzle, cfg.aimPitchDeg + trim, cfg.aimYawDeg, v0, ctx).z;
    const solve = (fn: (u: number) => number, lo: number, hi: number, step: number): number => {
      const n = Math.round((hi - lo) / step);
      let bestU = clamp(0, lo, hi);
      let bestAbs = Infinity;
      let bracket: [number, number] | null = null;
      let prevU = lo;
      let prevF = fn(prevU);
      if (Math.abs(prevF) < bestAbs) {
        bestAbs = Math.abs(prevF);
        bestU = prevU;
      }
      for (let i = 1; i <= n; i++) {
        const u = lo + i * step;
        const f = fn(u);
        if (Math.abs(f) < bestAbs) {
          bestAbs = Math.abs(f);
          bestU = u;
        }
        if (prevF === 0) {
          bracket = [prevU, prevU];
          break;
        }
        if (prevF * f < 0) {
          const mid = (prevU + u) / 2;
          if (!bracket || Math.abs(mid) < Math.abs((bracket[0] + bracket[1]) / 2)) bracket = [prevU, u];
        }
        prevU = u;
        prevF = f;
      }
      if (!bracket) return clamp(bestU, lo, hi);
      let a = bracket[0];
      let b = bracket[1];
      let fa = fn(a);
      for (let k = 0; k < 26; k++) {
        const m = (a + b) / 2;
        const fm = fn(m);
        if (fa * fm <= 0) b = m;
        else {
          a = m;
          fa = fm;
        }
      }
      return clamp((a + b) / 2, lo, hi);
    };
    const pitchTrim = solve(fz, -85, 85, 0.5);
    const pitch = cfg.aimPitchDeg + pitchTrim;
    const fx = (trim: number) => predictImpact(nozzle, pitch, cfg.aimYawDeg + trim, v0, ctx).x;
    const yawTrim = solve(fx, -24, 24, 0.5);
    this.pid.bumplessSet(pitchTrim, yawTrim, 0);
    this.pidOutputs = {
      pitchTrimDeg: pitchTrim,
      yawTrimDeg: yawTrim,
      hipLeanM: 0,
      pitch: { output: pitchTrim, p: 0, i: pitchTrim, d: 0, error: 0 },
      yaw: { output: yawTrim, p: 0, i: yawTrim, d: 0, error: 0 },
      lean: { output: 0, p: 0, i: 0, d: 0, error: 0 },
    };
  }

  private refreshPreview() {
    if (this.phase === 'standby') {
      this.time = 0;
      this.updateDerived(0, false);
    }
  }

  private updateAnomaly() {
    const p = clamp(this.config.bifurcationProb / 100, 0, 1);
    if (p <= 0) {
      this.rogueActive = false;
      this.nextAnomalyEpoch = Math.max(this.nextAnomalyEpoch, this.time + 0.35);
      return;
    }
    if (this.time >= this.nextAnomalyEpoch) {
      const wasActive = this.rogueActive;
      this.rogueActive = p >= 0.999 ? true : this.rng() < p;
      if (this.rogueActive) {
        if (!wasActive) this.rogueEpisodes++;
        this.pickRogueDirection();
        this.nextRogueAngleAt = this.time + 0.24 + this.rng() * 0.24;
        this.nextAnomalyEpoch = this.time + 0.95 + this.rng() * 1.05;
      } else {
        this.nextAnomalyEpoch = this.time + 0.65 + this.rng() * 0.55;
      }
    }
    if (this.rogueActive && this.time >= this.nextRogueAngleAt) {
      this.pickRogueDirection();
      this.nextRogueAngleAt = this.time + 0.24 + this.rng() * 0.24;
    }
  }

  private pickRogueDirection() {
    const divergence = 4 + this.rng() * 21;
    const azimuth = this.rng() * Math.PI * 2;
    this.rogueDivergenceDeg = divergence;
    this.rogueAzimuthDeg = (azimuth * 180) / Math.PI;
    this.peakRogueDivergenceDeg = Math.max(this.peakRogueDivergenceDeg, divergence);
    const base = directionFromAngles(this.config.aimPitchDeg + (this.pidOutputs?.pitchTrimDeg ?? 0), this.config.aimYawDeg + (this.pidOutputs?.yawTrimDeg ?? 0));
    const up: Vec3 = { x: 0, y: 1, z: 0 };
    let right = cross(base, up);
    if (Math.hypot(right.x, right.y, right.z) < 1e-4) right = { x: 1, y: 0, z: 0 };
    right = normalize(right);
    const up2 = normalize(cross(right, base));
    const d = (divergence * Math.PI) / 180;
    const ca = Math.cos(azimuth);
    const sa = Math.sin(azimuth);
    this.rogueDir = normalize({
      x: base.x * Math.cos(d) + (right.x * ca + up2.x * sa) * Math.sin(d),
      y: base.y * Math.cos(d) + (right.y * ca + up2.y * sa) * Math.sin(d),
      z: base.z * Math.cos(d) + (right.z * ca + up2.z * sa) * Math.sin(d),
    });
  }

  private traceRibbon(start: Vec3, dir: Vec3, v0: number, breakupLength: number, ctx: ForceContext): Vec3[] {
    if (v0 < 0.05 || breakupLength <= 0.002) return [];
    const pts: Vec3[] = [{ ...start }];
    const pos: Vec3 = { ...start };
    const vel: Vec3 = { x: dir.x * v0, y: dir.y * v0, z: dir.z * v0 };
    const h = 0.003;
    let dist = 0;
    let insideBowl = false;
    for (let i = 0; i < 260; i++) {
      const speed = Math.hypot(vel.x, vel.y, vel.z);
      const a = parcelAccel(vel, ctx);
      vel.x += a.x * h;
      vel.y += a.y * h;
      vel.z += a.z * h;
      const dx = vel.x * h;
      const dy = vel.y * h;
      const dz = vel.z * h;
      pos.x += dx;
      pos.y += dy;
      pos.z += dz;
      dist += Math.hypot(dx, dy, dz);
      pts.push({ ...pos });
      if (dist >= breakupLength) break;
      if (rimSDF(pos.x, pos.y, pos.z) <= 0.002) break;
      if (!insideBowl && pos.y < RIM_TOP_Y && pos.y > WATER_Y) {
        if (Math.hypot(pos.x / INNER_RX, pos.z / INNER_RZ) < 0.985) insideBowl = true;
      }
      if (insideBowl) {
        if (pos.y <= WATER_Y || bowlWallQ(pos.x, pos.y, pos.z) > 1.02) break;
      } else if (pos.y < RIM_TOP_Y && (insideOuterBody(pos.x, pos.y, pos.z) || insideTank(pos.x, pos.y, pos.z))) {
        break;
      }
      if (pos.y <= 0) break;
      if (speed < 0.1) break;
    }
    return pts;
  }

  step(dt: number = SIM_DT) {
    if (this.phase !== 'running') return;
    const h = Math.min(dt, 1 / 30);
    const cfg = this.config;
    const ctx = this.forceCtx();
    this.time += h;

    this.updateDerived(h, true);
    const s = this.snapshot;
    const P = s.pressureKPa;
    const v0 = s.exitVelocity;
    const flowMlPerSec = s.flowRateMlPerSec;
    const nozzle = s.nozzle;
    const tremor = this.tremorAt(this.time);
    this.peakVelocity = Math.max(this.peakVelocity, v0);
    this.peakPressure = Math.max(this.peakPressure, P);

    const volumeBefore = this.volumeMl;
    if (volumeBefore > 0 && v0 > 0.05) {
      const emittedMl = Math.min(volumeBefore, flowMlPerSec * h);
      if (emittedMl > 0) {
        this.volumeMl = Math.max(0, volumeBefore - emittedMl);
        const rp = rayleighPlateau(v0, cfg.tremorDeg);
        const split = this.rogueActive ? 0.58 : 1.0;
        this.emitParcel(nozzle, v0, rp.breakupTimeS, ctx, emittedMl * split, false, s.effectivePitchDeg, s.effectiveYawDeg, tremor.tp, tremor.ty);
        if (this.rogueActive) {
          this.emitRogueParcel(nozzle, v0, rp.breakupTimeS, ctx, emittedMl * (1 - split), tremor.tp, tremor.ty);
        }
      }
    } else if (volumeBefore > 0) {
      this.volumeMl = 0;
    }

    const sub = 4;
    const hh = h / sub;
    for (const p of this.parcels) {
      if (!p.alive) continue;
      for (let k = 0; k < sub && p.alive; k++) {
        p.age += hh;
        if (!p.broken && p.age >= p.breakupAge) {
          p.broken = true;
          p.vel.x += p.dispVel.x;
          p.vel.y += p.dispVel.y;
          p.vel.z += p.dispVel.z;
        }
        const a = parcelAccel(p.vel, ctx);
        p.vel.x += a.x * hh;
        p.vel.y += a.y * hh;
        p.vel.z += a.z * hh;
        p.pos.x += p.vel.x * hh;
        p.pos.y += p.vel.y * hh;
        p.pos.z += p.vel.z * hh;
        const zone = this.detectCollision(p);
        if (zone) {
          this.resolveImpact(p, zone);
          p.alive = false;
        }
      }
    }
    if (this.parcels.some((p) => !p.alive)) {
      this.parcels = this.parcels.filter((p) => p.alive);
    }

    for (const sp of this.splash) {
      sp.age += h;
      const a = parcelAccel(sp.vel, ctx, dragFactor() * 2.2);
      sp.vel.x += a.x * h;
      sp.vel.y += a.y * h;
      sp.vel.z += a.z * h;
      sp.pos.x += sp.vel.x * h;
      sp.pos.y += sp.vel.y * h;
      sp.pos.z += sp.vel.z * h;
      if (sp.pos.y < 0.02) {
        sp.pos.y = 0.02;
        sp.vel.y *= -0.15;
        sp.vel.x *= 0.5;
        sp.vel.z *= 0.5;
      }
    }
    this.splash = this.splash.filter((sp) => sp.age < sp.life);
    this.ripples = this.ripples.filter((r) => this.time - r.time < 1.2);

    this.updateDerived(h, false);
    this.snapshot.parcels = this.parcels;
    this.snapshot.splash = this.splash;
    this.snapshot.ripples = this.ripples;
    this.snapshot.peakVelocity = this.peakVelocity;

    if (this.volumeMl <= 0 && this.parcels.length === 0) {
      this.emptyTime += h;
      if (this.splash.length === 0 || this.emptyTime >= 0.45) {
        this.finish();
      }
    }
  }

  private finish() {
    if (this.phase !== 'running') return;
    this.phase = 'complete';
    this.volumeMl = 0;
    this.rogueActive = false;
    this.updateDerived(0, false);
    this.snapshot.phase = 'complete';
    this.snapshot.parcels = this.parcels;
    this.snapshot.splash = this.splash;
    this.snapshot.ripples = this.ripples;
    this.snapshot.peakVelocity = this.peakVelocity;
    this.snapshot.alertTitle = this.counts.rim === 0 ? 'TRAJECTORY: ZERO-CLIPPING CONFIRMED' : this.snapshot.clippingRatePct >= 1 ? 'CRITICAL: RIM CLIPPING DETECTED' : 'RIM GRAZE RECORDED (BELOW ALARM THRESHOLD)';
    this.snapshot.alertLevel = this.counts.rim === 0 ? 'nominal' : this.snapshot.clippingRatePct >= 1 ? 'critical' : 'warning';
    this.snapshot.alertDetail = `DEBRIEF READY // CLIP ${this.snapshot.clippingRatePct.toFixed(2)}% // MIN MARGIN ${this.snapshot.minClearanceMm.toFixed(1)} mm`;
  }

  private emitParcel(
    nozzle: Vec3,
    v0: number,
    breakupTimeS: number,
    ctx: ForceContext,
    volumeMl: number,
    rogue: boolean,
    pitchDeg: number,
    yawDeg: number,
    tremorPitch: number,
    tremorYaw: number,
  ) {
    void ctx;
    const dir = directionFromAngles(pitchDeg + tremorPitch, yawDeg + tremorYaw);
    const right = normalize(cross(dir, { x: 0, y: 1, z: 0 }));
    const up2 = normalize(cross(right, dir));
    const ang = this.rng() * Math.PI * 2;
    const dispMag = (0.09 + 0.16 * this.rng()) * (v0 / 4.0);
    const dispVel: Vec3 = {
      x: (right.x * Math.cos(ang) + up2.x * Math.sin(ang)) * dispMag,
      y: (right.y * Math.cos(ang) + up2.y * Math.sin(ang)) * dispMag,
      z: (right.z * Math.cos(ang) + up2.z * Math.sin(ang)) * dispMag,
    };
    const p: Parcel = {
      id: this.seedCounter++,
      pos: { ...nozzle },
      vel: { x: dir.x * v0, y: dir.y * v0, z: dir.z * v0 },
      age: 0,
      massKg: (volumeMl / 1e6) * FLUID_DENSITY,
      rogue,
      breakupAge: breakupTimeS,
      broken: false,
      insideBowl: false,
      dispVel,
      seed: this.rng(),
      alive: true,
    };
    if (this.parcels.length < MAX_PARCELS) this.parcels.push(p);
  }

  private emitRogueParcel(
    nozzle: Vec3,
    v0: number,
    breakupTimeS: number,
    ctx: ForceContext,
    volumeMl: number,
    tremorPitch: number,
    tremorYaw: number,
  ) {
    const dir = normalize({
      x: this.rogueDir.x + Math.sin((tremorYaw * Math.PI) / 180) * 0.08,
      y: this.rogueDir.y + Math.sin((tremorPitch * Math.PI) / 180) * 0.08,
      z: this.rogueDir.z,
    });
    const right = normalize(cross(dir, { x: 0, y: 1, z: 0 }));
    const up2 = normalize(cross(right, dir));
    const ang = this.rng() * Math.PI * 2;
    const dispMag = (0.14 + 0.22 * this.rng()) * (v0 / 4.0);
    const dispVel: Vec3 = {
      x: (right.x * Math.cos(ang) + up2.x * Math.sin(ang)) * dispMag,
      y: (right.y * Math.cos(ang) + up2.y * Math.sin(ang)) * dispMag,
      z: (right.z * Math.cos(ang) + up2.z * Math.sin(ang)) * dispMag,
    };
    const p: Parcel = {
      id: this.seedCounter++,
      pos: { ...nozzle },
      vel: { x: dir.x * v0, y: dir.y * v0, z: dir.z * v0 },
      age: 0,
      massKg: (volumeMl / 1e6) * FLUID_DENSITY,
      rogue: true,
      breakupAge: breakupTimeS,
      broken: false,
      insideBowl: false,
      dispVel,
      seed: this.rng(),
      alive: true,
    };
    if (this.parcels.length < MAX_PARCELS) this.parcels.push(p);
    void ctx;
  }

  private detectCollision(p: Parcel): Zone | null {
    const { x, y, z } = p.pos;
    const sdf = rimSDF(x, y, z);
    if (sdf <= 0.0025) return 'Rim_Collision_Torus';
    if (!p.insideBowl && y < RIM_TOP_Y && y > WATER_Y) {
      if (Math.hypot(x / INNER_RX, z / INNER_RZ) < 0.985) p.insideBowl = true;
    }
    if (p.insideBowl) {
      if (y <= WATER_Y) {
        const water = Math.hypot(x / WATER_RX, z / WATER_RZ) <= 1;
        return water ? 'Water_Zone' : 'Porcelain_Wall';
      }
      if (bowlWallQ(x, y, z) > 1.02) return 'Porcelain_Wall';
    } else {
      if (y < RIM_TOP_Y && (insideOuterBody(x, y, z) || insideTank(x, y, z))) return 'Porcelain_Wall';
    }
    if (y <= 0) return 'Miss';
    return null;
  }

  private acousticLevel(zone: Zone, pos: Vec3): number {
    switch (zone) {
      case 'Water_Zone': {
        const r = Math.hypot(pos.x / WATER_RX, pos.z / WATER_RZ);
        return 59 + 8 * (1 - clamp(r, 0, 1));
      }
      case 'Porcelain_Wall':
        return 46.5 + 2.5 * this.rng();
      case 'Rim_Collision_Torus':
        return 73 + 3 * this.rng();
      default:
        return 41 + 2 * this.rng();
    }
  }

  private resolveImpact(p: Parcel, zone: Zone) {
    p.alive = false;
    this.totalResolved++;
    if (zone === 'Water_Zone') this.counts.water++;
    else if (zone === 'Porcelain_Wall') this.counts.porcelain++;
    else if (zone === 'Rim_Collision_Torus') {
      this.counts.rim++;
      this.lastClipTime = this.time;
    } else this.counts.miss++;

    const speed = Math.hypot(p.vel.x, p.vel.y, p.vel.z);
    const level = this.acousticLevel(zone, p.pos);
    this.acousticEnergySum += Math.pow(10, level / 10);
    this.acousticCount++;

    const fraction = zone === 'Water_Zone' ? 0.055 : zone === 'Porcelain_Wall' ? 0.16 : zone === 'Rim_Collision_Torus' ? 0.3 : 0;
    if (fraction > 0) {
      const impactKEJ = 0.5 * p.massKg * speed * speed;
      const splashEnergyJ = impactKEJ * fraction;
      this.splashEvents.push({ t: this.time, energy: splashEnergyJ * 1000 });
      this.spawnSplash(p, zone, splashEnergyJ);
    }
    if (zone === 'Water_Zone') {
      const strength = clamp(speed / 4.2, 0.25, 1.5);
      this.ripples.push({ time: this.time, x: p.pos.x, z: p.pos.z, strength });
      if (this.ripples.length > 8) this.ripples.shift();
    }
  }

  private spawnSplash(p: Parcel, zone: Zone, splashEnergyJ: number) {
    const n = zone === 'Water_Zone' ? 10 : zone === 'Rim_Collision_Torus' ? 12 : 8;
    const remaining = MAX_SPLASH - this.splash.length;
    const count = Math.max(0, Math.min(n, remaining));
    if (count === 0) return;
    const rng = this.rng;
    const rawVels: Vec3[] = [];
    let rawKE = 0;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      let vx: number, vy: number, vz: number;
      if (zone === 'Water_Zone') {
        const spread = 0.35 + rng() * 0.95;
        vx = Math.cos(ang) * spread;
        vz = Math.sin(ang) * spread * 0.75 - 0.15;
        vy = 1.0 + rng() * 2.4;
      } else if (zone === 'Rim_Collision_Torus') {
        const spread = 0.8 + rng() * 1.7;
        vx = Math.cos(ang) * spread;
        vz = Math.sin(ang) * spread - 0.2;
        vy = 1.3 + rng() * 2.7;
      } else {
        const spread = 0.25 + rng() * 0.8;
        vx = Math.cos(ang) * spread;
        vz = Math.sin(ang) * spread * 0.6 + 0.25;
        vy = 0.7 + rng() * 1.6;
      }
      rawKE += 0.5 * (vx * vx + vy * vy + vz * vz);
      rawVels.push({ x: vx, y: vy, z: vz });
    }
    const targetRawKE = rawKE > 0 ? splashEnergyJ : 0;
    const scale = rawKE > 0 ? Math.sqrt(targetRawKE / rawKE) : 0;
    const particleMass = p.massKg / count;
    for (const rv of rawVels) {
      const jitter = 0.75 + rng() * 0.5;
      this.splash.push({
        pos: {
          x: p.pos.x + (rng() - 0.5) * 0.012,
          y: p.pos.y + (zone === 'Water_Zone' ? 0.005 : 0.01),
          z: p.pos.z + (rng() - 0.5) * 0.012,
        },
        vel: { x: rv.x * scale * jitter, y: rv.y * scale * jitter, z: rv.z * scale * jitter },
        age: 0,
        life: 0.35 + rng() * 0.5,
        radius: (zone === 'Water_Zone' ? 0.0032 : 0.0038) * (0.7 + rng() * 0.8),
        colorType: zone,
      });
      void particleMass;
    }
  }

  getHudSnapshot(): HudSnapshot {
    const s = this.snapshot;
    return {
      phase: s.phase,
      time: s.time,
      pressureKPa: s.pressureKPa,
      exitVelocity: s.exitVelocity,
      flowRateMlPerSec: s.flowRateMlPerSec,
      volumeMl: s.volumeMl,
      initialVolumeMl: s.initialVolumeMl,
      volumeFrac: s.volumeFrac,
      clippingRatePct: s.clippingRatePct,
      currentClearanceMm: s.currentClearanceMm,
      minClearanceMm: s.minClearanceMm,
      splashbackKE: s.splashbackKE,
      peakSplashKE: s.peakSplashKE,
      acousticDb: s.acousticDb,
      weber: s.weber,
      reynolds: s.reynolds,
      breakupLengthM: s.breakupLengthM,
      coriolisDriftMm: s.coriolisDriftMm,
      peakVelocity: s.peakVelocity,
      totalResolved: s.totalResolved,
      rimHits: s.rimHits,
      counts: { ...s.counts },
      pidEnabled: s.pidEnabled,
      pid: { ...s.pid },
      pidErrorMm: s.pidErrorMm,
      effectivePitchDeg: s.effectivePitchDeg,
      effectiveYawDeg: s.effectiveYawDeg,
      hipLeanM: s.hipLeanM,
      tremorPitchDeg: s.tremorPitchDeg,
      tremorYawDeg: s.tremorYawDeg,
      swayRollDeg: s.swayRollDeg,
      swayPitchDeg: s.swayPitchDeg,
      swayYawDeg: s.swayYawDeg,
      rogueActive: s.rogueActive,
      rogueDivergenceDeg: s.rogueDivergenceDeg,
      rogueAzimuthDeg: s.rogueAzimuthDeg,
      alarmActive: s.alarmActive,
      recentClip: s.recentClip,
      lastClipAge: s.lastClipAge,
      alertLevel: s.alertLevel,
      alertTitle: s.alertTitle,
      alertDetail: s.alertDetail,
      windX: s.windX,
      windZ: s.windZ,
      nozzle: s.nozzle,
      predictedImpactX: s.predictedImpactX,
      predictedImpactZ: s.predictedImpactZ,
    };
  }

  getDebrief(): Debrief {
    const s = this.snapshot;
    const clip = s.clippingRatePct;
    let grade = 'F';
    let gradeLabel = 'CATASTROPHIC RIM FAILURE';
    let gradeColor = '#ff4d5e';
    if (this.totalResolved > 0 && clip === 0) {
      grade = 'S+';
      gradeLabel = 'ZERO-CLIPPING TRAJECTORY';
      gradeColor = '#5ff2c8';
    } else if (clip < 1) {
      grade = 'A';
      gradeLabel = 'SUB-THRESHOLD RIM GRAZE';
      gradeColor = '#8ef0ff';
    } else if (clip < 2.5) {
      grade = 'B';
      gradeLabel = 'MINOR RIM INCURSION';
      gradeColor = '#c7e86b';
    } else if (clip < 5) {
      grade = 'C';
      gradeLabel = 'MARGINAL RIM FAILURE';
      gradeColor = '#ffc857';
    } else if (clip < 10) {
      grade = 'D';
      gradeLabel = 'SEVERE RIM IMPACT';
      gradeColor = '#ff914d';
    }
    const db = s.acousticDb;
    const stealthLabel =
      db <= 0
        ? 'NO IMPACT DATA'
        : db <= 50
          ? 'EXEMPLARY: PORCELAIN-SLOPE DIFFUSION'
          : db <= 58
            ? 'ACCEPTABLE: LOW OBSERVABILITY'
            : db <= 64
              ? 'ELEVATED: WATER-SURFACE RESONANCE'
              : 'POOR: HIGH ACOUSTIC SIGNATURE';
    return {
      missionId: this.missionId,
      grade,
      gradeLabel,
      gradeColor,
      clippingRatePct: clip,
      minClearanceMm: isFinite(this.minClearanceMm) ? this.minClearanceMm : 0,
      peakVelocity: this.peakVelocity,
      acousticDb: db,
      stealthLabel,
      peakSplashKE: this.peakSplashKE,
      durationS: this.time,
      totalResolved: this.totalResolved,
      counts: { ...this.counts },
      rimHits: this.counts.rim,
      pidEngaged: this.pidEngagedThisRun,
      rogueEpisodes: this.rogueEpisodes,
      peakRogueDivergenceDeg: this.peakRogueDivergenceDeg,
      peakPitchTrimDeg: this.peakPitchTrimDeg,
      peakHipLeanM: this.peakHipLeanM,
      windX: this.config.windX,
      windZ: this.config.windZ,
      coriolisEnabled: this.config.coriolisEnabled,
      latitudeDeg: this.config.latitudeDeg,
      initialVolumeMl: this.config.initialVolumeMl,
      finalVolumeMl: this.volumeMl,
      peakPressureKPa: this.peakPressure,
      finalPressureKPa: this.snapshot.pressureKPa,
      config: { ...this.config },
    };
  }
}

function probeDirection(start: Vec3, dir: Vec3, v0: number, ctx: ForceContext): number {
  if (v0 < 0.05) return rimSDF(start.x, start.y, start.z);
  const pos: Vec3 = { ...start };
  const vel: Vec3 = { x: dir.x * v0, y: dir.y * v0, z: dir.z * v0 };
  const h = 0.0025;
  let minSdf = Infinity;
  let insideBowl = false;
  let t = 0;
  while (t < 4.0) {
    const a = parcelAccel(vel, ctx);
    vel.x += a.x * h;
    vel.y += a.y * h;
    vel.z += a.z * h;
    pos.x += vel.x * h;
    pos.y += vel.y * h;
    pos.z += vel.z * h;
    t += h;
    const sdf = rimSDF(pos.x, pos.y, pos.z);
    if (sdf < minSdf) minSdf = sdf;
    if (sdf <= 0.001) return 0;
    if (!insideBowl && pos.y < RIM_TOP_Y && pos.y > WATER_Y) {
      if (Math.hypot(pos.x / INNER_RX, pos.z / INNER_RZ) < 0.985) insideBowl = true;
    }
    if (insideBowl) {
      if (pos.y <= WATER_Y || bowlWallQ(pos.x, pos.y, pos.z) > 1.02) return Math.max(0, minSdf);
    } else if (pos.y < RIM_TOP_Y && (insideOuterBody(pos.x, pos.y, pos.z) || insideTank(pos.x, pos.y, pos.z))) {
      return Math.max(0, minSdf);
    }
    if (pos.y <= 0) return Math.max(0, minSdf);
  }
  return Math.max(0, minSdf);
}
