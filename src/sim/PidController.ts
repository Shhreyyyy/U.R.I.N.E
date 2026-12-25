import { clamp } from './PerlinNoise';

export interface PidGains {
  kp: number;
  ki: number;
  kd: number;
  outMin: number;
  outMax: number;
}

export interface PidAxisState {
  output: number;
  p: number;
  i: number;
  d: number;
  error: number;
}

export class PidAxis {
  private integral = 0;
  private prevError = 0;
  private derivFiltered = 0;
  private first = true;
  private gains: PidGains;
  private tau: number;

  constructor(gains: PidGains, derivativeFilterTau = 0.035) {
    this.gains = gains;
    this.tau = derivativeFilterTau;
  }

  reset() {
    this.integral = 0;
    this.prevError = 0;
    this.derivFiltered = 0;
    this.first = true;
  }

  setGains(g: Partial<PidGains>) {
    this.gains = { ...this.gains, ...g };
  }

  bumplessInitialize(output: number, error = 0) {
    const g = this.gains;
    const clamped = clamp(output, g.outMin, g.outMax);
    this.integral = g.ki !== 0 ? (clamped - g.kp * error) / g.ki : 0;
    this.prevError = error;
    this.derivFiltered = 0;
    this.first = true;
  }

  update(error: number, dt: number): PidAxisState {
    const g = this.gains;
    const safeDt = Math.max(dt, 1e-4);
    const p = g.kp * error;

    let rawDeriv = 0;
    if (!this.first) {
      rawDeriv = (error - this.prevError) / safeDt;
    }
    const alpha = safeDt / (this.tau + safeDt);
    this.derivFiltered += alpha * (rawDeriv - this.derivFiltered);
    const d = g.kd * this.derivFiltered;

    const candidateIntegral = this.integral + error * safeDt;
    const candidateRaw = p + g.ki * candidateIntegral + d;
    const saturatedHigh = candidateRaw > g.outMax && error > 0;
    const saturatedLow = candidateRaw < g.outMin && error < 0;
    if (!saturatedHigh && !saturatedLow) {
      this.integral = clamp(candidateIntegral, -25, 25);
    }

    const i = g.ki * this.integral;
    const output = clamp(p + i + d, g.outMin, g.outMax);
    this.prevError = error;
    this.first = false;
    return { output, p, i, d, error };
  }
}

export interface PidErrors {
  ez: number;
  ex: number;
  lean: number;
}

export interface PidOutputs {
  pitchTrimDeg: number;
  yawTrimDeg: number;
  hipLeanM: number;
  pitch: PidAxisState;
  yaw: PidAxisState;
  lean: PidAxisState;
}

export class AimPidController {
  readonly pitch: PidAxis;
  readonly yaw: PidAxis;
  readonly lean: PidAxis;

  constructor() {
    this.pitch = new PidAxis({ kp: 0.6, ki: 2.4, kd: 0.0015, outMin: -85, outMax: 85 });
    this.yaw = new PidAxis({ kp: 0.6, ki: 2.4, kd: 0.0015, outMin: -24, outMax: 24 });
    this.lean = new PidAxis({ kp: 0.55, ki: 1.9, kd: 0.0012, outMin: 0, outMax: 0.26 });
  }

  reset() {
    this.pitch.reset();
    this.yaw.reset();
    this.lean.reset();
  }

  bumplessSet(pitchTrimDeg: number, yawTrimDeg: number, hipLeanM = 0) {
    this.pitch.bumplessInitialize(pitchTrimDeg, 0);
    this.yaw.bumplessInitialize(yawTrimDeg, 0);
    this.lean.bumplessInitialize(hipLeanM, 0);
  }

  update(errors: PidErrors, dt: number): PidOutputs {
    const pitch = this.pitch.update(errors.ez, dt);
    const yaw = this.yaw.update(errors.ex, dt);
    const lean = this.lean.update(errors.lean, dt);
    return {
      pitchTrimDeg: pitch.output,
      yawTrimDeg: yaw.output,
      hipLeanM: lean.output,
      pitch,
      yaw,
      lean,
    };
  }

  snapshot(): PidOutputs {
    const mk = (axis: PidAxis, output: number): PidAxisState => ({
      output,
      p: 0,
      i: 0,
      d: 0,
      error: axis === this.pitch ? 0 : 0,
    });
    return {
      pitchTrimDeg: 0,
      yawTrimDeg: 0,
      hipLeanM: 0,
      pitch: mk(this.pitch, 0),
      yaw: mk(this.yaw, 0),
      lean: mk(this.lean, 0),
    };
  }
}
