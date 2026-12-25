import { AeroSimulation, DEFAULT_CONFIG, SIM_DT, type SimConfig } from '../src/sim/physicsEngine';

function run(name: string, overrides: Partial<SimConfig>, verbose = false) {
  const sim = new AeroSimulation({ ...DEFAULT_CONFIG, ...overrides });
  sim.start();
  let steps = 0;
  let lastPrint = -1;
  while (sim.phase === 'running' && steps < 60 * 90) {
    sim.step(SIM_DT);
    steps++;
    if (verbose) {
      const s = sim.snapshot;
      const sec = Math.floor(s.time);
      if (sec !== lastPrint && s.time - sec < 0.02) {
        lastPrint = sec;
        console.log(
          `t=${s.time.toFixed(2)} P=${s.pressureKPa.toFixed(2)} v0=${s.exitVelocity.toFixed(2)} vol=${s.volumeMl.toFixed(0)} clear=${s.currentClearanceMm.toFixed(1)} clip=${s.clippingRatePct.toFixed(2)}% pred=(${s.predictedImpactX.toFixed(3)},${s.predictedImpactZ.toFixed(3)}) pitch=${s.effectivePitchDeg.toFixed(2)} yaw=${s.effectiveYawDeg.toFixed(2)} lean=${(s.hipLeanM * 100).toFixed(1)} pidErr=${s.pidErrorMm.toFixed(1)}mm alarm=${s.alarmActive} alert=${s.alertTitle}`,
        );
      }
    }
  }
  const d = sim.getDebrief();
  console.log(
    `${name.padEnd(36)} phase=${sim.phase} grade=${d.grade} clip=${d.clippingRatePct.toFixed(2)}% minClear=${d.minClearanceMm.toFixed(1)}mm peakV=${d.peakVelocity.toFixed(2)} acoustic=${d.acousticDb.toFixed(1)}dB peakSplash=${d.peakSplashKE.toFixed(1)}mJ dur=${d.durationS.toFixed(2)}s counts=${JSON.stringify(d.counts)} peakTrim=${d.peakPitchTrimDeg.toFixed(1)} peakLean=${(d.peakHipLeanM * 100).toFixed(1)}cm`,
  );
}

run('default (no PID)', {}, true);
console.log('---');
run('default + PID', { pidEnabled: true }, true);
console.log('---');
run('PID + wind 2.5', { pidEnabled: true, windX: 2.5 });
run('PID + wind -2.5 + tail 1', { pidEnabled: true, windX: -2.5, windZ: -1 });
run('PID + 200mL', { pidEnabled: true, initialVolumeMl: 200 });
run('PID + 600mL', { pidEnabled: true, initialVolumeMl: 600 });
run('PID + stance 120', { pidEnabled: true, stanceCm: 120 });
run('PID + stance 55', { pidEnabled: true, stanceCm: 55 });
run('PID + bifurcation 100', { pidEnabled: true, bifurcationProb: 100 });
run('noPID + bifurcation 50', { bifurcationProb: 50 });
run('PID + coriolis 60N', { pidEnabled: true, coriolisEnabled: true, latitudeDeg: 60 });
run('PID + tremor 2', { pidEnabled: true, tremorDeg: 2 });
run('PID + pitch 15', { pidEnabled: true, aimPitchDeg: 15 });
run('PID + pitch -30', { pidEnabled: true, aimPitchDeg: -30 });
run('noPID + volume 200', { initialVolumeMl: 200 });
run('noPID + volume 600', { initialVolumeMl: 600 });
