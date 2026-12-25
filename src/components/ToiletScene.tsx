import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Html, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AeroSimulation,
  INNER_RX,
  INNER_RZ,
  MAX_HIP_LEAN,
  RIM_AX,
  RIM_AZ,
  RIM_CENTER_Y,
  RIM_TUBE,
  WATER_RX,
  WATER_RZ,
  WATER_Y,
  directionFromAngles,
} from '../sim/physicsEngine';

export type CameraMode = 'orbital' | 'side' | 'rim';

const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

const CAM_PRESETS: Record<CameraMode, { pos: [number, number, number]; target: [number, number, number]; fov: number }> = {
  orbital: { pos: [2.2, 1.6, 2.8], target: [0, 0.68, 0.22], fov: 42 },
  side: { pos: [4.7, 1.01, 0.3], target: [0, 0.78, 0.3], fov: 30 },
  rim: { pos: [0.56, 0.78, 0.72], target: [0, 0.4, 0.14], fov: 37 },
};

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface CamTransition {
  fromPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toPos: THREE.Vector3;
  toTarget: THREE.Vector3;
  fromFov: number;
  toFov: number;
  t: number;
  dur: number;
}

function CameraRig({ cameraMode }: { cameraMode: CameraMode }) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const target = useRef(new THREE.Vector3(...CAM_PRESETS.orbital.target));
  const transition = useRef<CamTransition | null>(null);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const p = CAM_PRESETS[cameraMode];
    transition.current = {
      fromPos: cam.position.clone(),
      fromTarget: target.current.clone(),
      toPos: new THREE.Vector3(...p.pos),
      toTarget: new THREE.Vector3(...p.target),
      fromFov: cam.fov,
      toFov: p.fov,
      t: 0,
      dur: cameraMode === 'orbital' ? 1.05 : 0.85,
    };
  }, [cameraMode, camera]);

  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const tr = transition.current;
    if (tr) {
      tr.t = Math.min(1, tr.t + dt / tr.dur);
      const e = easeInOutCubic(tr.t);
      cam.position.lerpVectors(tr.fromPos, tr.toPos, e);
      target.current.lerpVectors(tr.fromTarget, tr.toTarget, e);
      cam.fov = THREE.MathUtils.lerp(tr.fromFov, tr.toFov, e);
      cam.updateProjectionMatrix();
      cam.lookAt(target.current);
      if (tr.t >= 1) transition.current = null;
    }
    const c = controls.current;
    if (c) {
      if (cameraMode === 'orbital') {
        if (!transition.current) {
          c.target.copy(target.current);
          c.update();
        }
        c.enabled = !transition.current;
      } else {
        c.enabled = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      minDistance={1.2}
      maxDistance={8}
      minPolarAngle={0.12}
      maxPolarAngle={Math.PI * 0.492}
      target={CAM_PRESETS.orbital.target}
    />
  );
}

class EllipseCurve3D extends THREE.Curve<THREE.Vector3> {
  constructor(
    private ax: number,
    private az: number,
    private y: number,
  ) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2;
    return target.set(Math.cos(a) * this.ax, this.y, Math.sin(a) * this.az);
  }
}

function makeLathe(points: [number, number][], segments = 72) {
  const pts = points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  return new THREE.LatheGeometry(pts, segments);
}

function ellipsePoints(rx: number, rz: number, y: number, n = 96): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(new THREE.Vector3(Math.cos(a) * rx, y, Math.sin(a) * rz));
  }
  return out;
}

function Floor() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[34, 34]} />
        <meshStandardMaterial color="#06111c" roughness={0.36} metalness={0.58} />
      </mesh>
      <Grid
        position={[0, 0.003, 0]}
        args={[24, 24]}
        cellSize={0.25}
        cellThickness={0.55}
        cellColor="#0c2c3e"
        sectionSize={1}
        sectionThickness={0.8}
        sectionColor="#154d66"
        fadeDistance={12}
        fadeStrength={1.5}
        followCamera={false}
        infiniteGrid
      />
      <gridHelper args={[6, 24, '#12465e', '#071c2a']} position={[0, 1.5, -1.65]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh position={[-2.3, 1.5, -1.6]}>
        <boxGeometry args={[0.028, 2.7, 0.028]} />
        <meshBasicMaterial color="#1a7fa3" toneMapped={false} />
      </mesh>
      <mesh position={[2.3, 1.5, -1.6]}>
        <boxGeometry args={[0.028, 2.7, 0.028]} />
        <meshBasicMaterial color="#b86a2a" toneMapped={false} />
      </mesh>
    </>
  );
}

const RIPPLE_POOL = 6;

function ToiletModel({ sim, cameraMode }: { sim: AeroSimulation; cameraMode: CameraMode }) {
  const rimGeo = useMemo(
    () => new THREE.TubeGeometry(new EllipseCurve3D(RIM_AX, RIM_AZ, RIM_CENTER_Y), 140, RIM_TUBE, 22, true),
    [],
  );
  const outerGeo = useMemo(
    () =>
      makeLathe(
        [
          [0.0001, 0.0],
          [0.13, 0.0],
          [0.136, 0.02],
          [0.112, 0.045],
          [0.106, 0.11],
          [0.09, 0.2],
          [0.092, 0.245],
          [0.135, 0.295],
          [0.168, 0.34],
          [0.19, 0.39],
          [0.198, 0.43],
          [0.198, 0.447],
          [0.186, 0.455],
        ],
        80,
      ),
    [],
  );
  const innerGeo = useMemo(
    () =>
      makeLathe(
        [
          [0.0001, 0.305],
          [0.07, 0.303],
          [0.098, 0.3],
          [0.104, 0.305],
          [0.118, 0.34],
          [0.132, 0.39],
          [0.14, 0.425],
          [0.143, 0.437],
        ],
        80,
      ),
    [],
  );
  const waterGeo = useMemo(() => {
    const g = new THREE.CircleGeometry(1, 72);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const rippleGeo = useMemo(() => {
    const g = new THREE.RingGeometry(0.86, 1.0, 56);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const waterRingGeo = useMemo(
    () => new THREE.BufferGeometry().setFromPoints(ellipsePoints(WATER_RX + 0.003, WATER_RZ + 0.003, WATER_Y + 0.006)),
    [],
  );
  const innerRingGeo = useMemo(
    () => new THREE.BufferGeometry().setFromPoints(ellipsePoints(INNER_RX - 0.002, INNER_RZ - 0.002, 0.39)),
    [],
  );

  const rimMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const wireMat = useRef<THREE.MeshBasicMaterial>(null);
  const alarmLight = useRef<THREE.PointLight>(null);
  const rippleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rippleMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const targetRing = useRef<THREE.Mesh>(null);
  const targetMat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const s = sim.snapshot;
    const alarm = s.alarmActive || s.recentClip;
    const t = clock.elapsedTime;
    const pulse = 0.5 + 0.5 * Math.sin(t * 24);
    if (wireMat.current) {
      wireMat.current.color.set(alarm ? '#ff2d46' : '#3fe8ff');
      wireMat.current.opacity = alarm ? 0.5 + 0.5 * pulse : 0.17 + 0.06 * Math.sin(t * 2.2);
    }
    if (rimMat.current) {
      rimMat.current.emissive.set(alarm ? '#ff1736' : '#000000');
      rimMat.current.emissiveIntensity = alarm ? 0.45 + 0.75 * pulse : 0;
    }
    if (alarmLight.current) alarmLight.current.intensity = alarm ? 3 + 4 * pulse : 0;

    const ripples = s.ripples.slice(-RIPPLE_POOL);
    for (let i = 0; i < RIPPLE_POOL; i++) {
      const mesh = rippleRefs.current[i];
      const mat = rippleMats.current[i];
      if (!mesh || !mat) continue;
      const r = ripples[i];
      if (!r) {
        mesh.visible = false;
        continue;
      }
      const age = s.time - r.time;
      const k = age / 1.15;
      if (k < 0 || k > 1) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      const rad = 0.025 + 0.15 * k * (0.6 + 0.4 * r.strength);
      mesh.position.set(r.x, WATER_Y + 0.006, r.z);
      mesh.scale.set(rad, 1, rad * 1.38);
      mat.opacity = (1 - k) * 0.72 * Math.min(1.3, r.strength);
    }

    if (targetRing.current && targetMat.current) {
      const p = 1 + 0.16 * Math.sin(t * 4.2);
      targetRing.current.scale.set(p, 1, p * 1.38);
      const c = s.currentClearanceMm;
      targetMat.current.color.set(s.alarmActive ? '#ff4d5e' : c < 15 ? '#ffb347' : '#5fe9ff');
    }
  });

  return (
    <group>
      <mesh geometry={outerGeo} scale={[1, 1, 1.36]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#eef4fa" roughness={0.13} metalness={0.05} clearcoat={0.9} clearcoatRoughness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={innerGeo} scale={[1, 1, 1.4]} receiveShadow>
        <meshPhysicalMaterial color="#f4f8fc" roughness={0.16} metalness={0.04} clearcoat={0.8} clearcoatRoughness={0.1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rimGeo} castShadow receiveShadow>
        <meshPhysicalMaterial ref={rimMat} color="#f2f7fc" roughness={0.11} metalness={0.06} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      <mesh geometry={rimGeo} scale={[1.006, 1.006, 1.006]} renderOrder={3}>
        <meshBasicMaterial ref={wireMat} wireframe color="#3fe8ff" transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight ref={alarmLight} position={[0, 0.58, 0.28]} color="#ff2d46" intensity={0} distance={2.2} decay={2} />

      <mesh geometry={waterGeo} position={[0, WATER_Y, 0]} scale={[WATER_RX, 1, WATER_RZ]} receiveShadow>
        <meshPhysicalMaterial color="#0c8dff" emissive="#0b55ff" emissiveIntensity={0.6} roughness={0.06} metalness={0.2} transparent opacity={0.88} clearcoat={1} />
      </mesh>
      <lineLoop geometry={waterRingGeo}>
        <lineBasicMaterial color="#5fe9ff" transparent opacity={0.85} toneMapped={false} />
      </lineLoop>
      <lineLoop geometry={innerRingGeo}>
        <lineBasicMaterial color="#ffb347" transparent opacity={0.42} toneMapped={false} />
      </lineLoop>

      <mesh ref={targetRing} position={[0, WATER_Y + 0.009, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 1.38]}>
        <ringGeometry args={[0.018, 0.024, 40]} />
        <meshBasicMaterial ref={targetMat} color="#5fe9ff" transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>

      {Array.from({ length: RIPPLE_POOL }).map((_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            rippleRefs.current[i] = m;
          }}
          geometry={rippleGeo}
          visible={false}
          renderOrder={2}
        >
          <meshBasicMaterial
            ref={(m) => {
              rippleMats.current[i] = m;
            }}
            color="#8feaff"
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}

      <RoundedBox args={[0.36, 0.37, 0.17]} radius={0.028} smoothness={4} position={[0, 0.605, -0.365]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#edf3f9" roughness={0.14} metalness={0.05} clearcoat={0.9} clearcoatRoughness={0.08} />
      </RoundedBox>
      <RoundedBox args={[0.39, 0.05, 0.2]} radius={0.018} smoothness={4} position={[0, 0.812, -0.365]} castShadow>
        <meshPhysicalMaterial color="#f5f9fd" roughness={0.1} metalness={0.06} clearcoat={1} clearcoatRoughness={0.06} />
      </RoundedBox>
      <mesh position={[0.095, 0.842, -0.365]} castShadow>
        <cylinderGeometry args={[0.034, 0.034, 0.012, 28]} />
        <meshStandardMaterial color="#9fb4c8" roughness={0.18} metalness={0.95} />
      </mesh>
      <mesh position={[-0.095, 0.842, -0.365]} castShadow>
        <cylinderGeometry args={[0.034, 0.034, 0.012, 28]} />
        <meshStandardMaterial color="#9fb4c8" roughness={0.18} metalness={0.95} />
      </mesh>
      <mesh position={[0, 0.012, 0]} scale={[1, 1, 1.36]}>
        <torusGeometry args={[0.132, 0.006, 10, 64]} />
        <meshStandardMaterial color="#7c93a8" roughness={0.25} metalness={0.85} />
      </mesh>

      {cameraMode !== 'rim' && (
        <>
          <Html position={[0.03, WATER_Y + 0.028, 0.0]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
            <div className="scene-tag tag-water">WATER_ZONE // TARGET</div>
          </Html>
          <Html position={[0.02, 0.055, 0.17]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
            <div className="scene-tag tag-porcelain">PORCELAIN_WALL</div>
          </Html>
          <Html position={[0.47, RIM_CENTER_Y + 0.13, 0.1]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
            <div className="scene-tag tag-rim">RIM_COLLISION_TORUS</div>
          </Html>
        </>
      )}
    </group>
  );
}

function placeSegment(mesh: THREE.Mesh | undefined, a: THREE.Vector3, b: THREE.Vector3, radius: number) {
  if (!mesh) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz) || 1e-5;
  mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(dx / len, dy / len, dz / len));
  mesh.scale.set(radius, len, radius);
}

function placeJoint(mesh: THREE.Mesh | undefined, p: THREE.Vector3, radius: number) {
  if (!mesh) return;
  mesh.position.copy(p);
  mesh.scale.setScalar(radius);
}

function solveKnee(hip: THREE.Vector3, ankle: THREE.Vector3, l1: number, l2: number, out: THREE.Vector3) {
  let dx = ankle.x - hip.x;
  let dy = ankle.y - hip.y;
  let dz = ankle.z - hip.z;
  let d = Math.hypot(dx, dy, dz);
  const maxD = l1 + l2 - 0.003;
  if (d > maxD) {
    const k = maxD / d;
    dx *= k;
    dy *= k;
    dz *= k;
    d = maxD;
  }
  const ux = dx / d;
  const uy = dy / d;
  const uz = dz / d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let fx = ux * uz;
  let fy = uy * uz;
  let fz = -1 + uz * uz;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;
  out.set(hip.x + ux * a + fx * h, hip.y + uy * a + fy * h, hip.z + uz * a + fz * h);
}

function Stickman({ sim }: { sim: AeroSimulation }) {
  const meshes = useRef<Record<string, THREE.Mesh>>({});
  const headGroup = useRef<THREE.Group>(null);
  const feetGroup = useRef<THREE.Group>(null);
  const nozzleLight = useRef<THREE.PointLight>(null);

  const geos = useMemo(
    () => ({
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
      sph: new THREE.SphereGeometry(1, 22, 16),
      visor: new THREE.BoxGeometry(1, 1, 1),
      torus: new THREE.TorusGeometry(1, 0.24, 10, 28),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      white: new THREE.MeshStandardMaterial({ color: '#e4eef7', roughness: 0.46, metalness: 0.12 }),
      grey: new THREE.MeshStandardMaterial({ color: '#3d5165', roughness: 0.42, metalness: 0.45 }),
      dark: new THREE.MeshStandardMaterial({ color: '#182330', roughness: 0.3, metalness: 0.8 }),
      joint: new THREE.MeshStandardMaterial({
        color: '#0a313a',
        emissive: '#34e7ff',
        emissiveIntensity: 2.3,
        roughness: 0.25,
        metalness: 0.2,
        toneMapped: false,
      }),
      tip: new THREE.MeshStandardMaterial({
        color: '#062a33',
        emissive: '#3ff0ff',
        emissiveIntensity: 2.8,
        roughness: 0.2,
        metalness: 0.1,
        toneMapped: false,
      }),
      visor: new THREE.MeshStandardMaterial({
        color: '#05242c',
        emissive: '#3ff0ff',
        emissiveIntensity: 2.1,
        roughness: 0.15,
        metalness: 0.3,
        toneMapped: false,
      }),
    }),
    [],
  );

  const setRef = (key: string) => (m: THREE.Mesh | null) => {
    if (m) meshes.current[key] = m;
  };

  useFrame(() => {
    const cfg = sim.config;
    const s = sim.snapshot;
    const stance = cfg.stanceCm / 100;
    const lean = s.hipLeanM;
    const leanNorm = Math.min(1, lean / MAX_HIP_LEAN);
    const yaw = s.effectiveYawDeg * DEG;
    const pitch = s.effectivePitchDeg * DEG;
    const roll = s.swayRollDeg * DEG * 2.1;
    const swayX = s.swayRollDeg * 0.006 + s.swayYawDeg * 0.004;

    if (feetGroup.current) feetGroup.current.position.set(0, 0, stance);

    const pelvis = new THREE.Vector3(swayX, 0.9 - 0.015 * leanNorm + s.swayPitchDeg * 0.0015, stance - lean);
    const tilt = 0.1 + 0.34 * leanNorm + s.swayPitchDeg * DEG * 1.15;
    const torsoLen = 0.48;
    const chest = new THREE.Vector3(
      pelvis.x + Math.sin(roll) * 0.12,
      pelvis.y + Math.cos(tilt) * torsoLen,
      pelvis.z - Math.sin(tilt) * torsoLen,
    );
    const upTorso = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt));

    placeSegment(meshes.current.torso, pelvis, chest, 0.052);
    placeJoint(meshes.current.pelvisHub, pelvis, 1);
    if (meshes.current.pelvisHub) meshes.current.pelvisHub.scale.set(0.15, 0.085, 0.1);
    placeJoint(meshes.current.chestHub, chest, 1);
    if (meshes.current.chestHub) meshes.current.chestHub.scale.set(0.18, 0.068, 0.088);

    const half = 0.17;
    const sx = Math.cos(roll) * half;
    const sy = Math.sin(roll) * half;
    const SL = new THREE.Vector3(chest.x - sx, chest.y - sy, chest.z);
    const SR = new THREE.Vector3(chest.x + sx, chest.y + sy, chest.z);
    placeJoint(meshes.current.shoulderL, SL, 0.044);
    placeJoint(meshes.current.shoulderR, SR, 0.044);

    if (headGroup.current) {
      const headPos = chest.clone().addScaledVector(upTorso, 0.215).add(new THREE.Vector3(Math.sin(roll) * 0.035, 0.018, 0));
      headGroup.current.position.copy(headPos);
      headGroup.current.rotation.set(pitch * 0.3 + s.swayPitchDeg * 0.02, -yaw * 0.45, roll * 0.65);
    }

    const ankleL = new THREE.Vector3(-0.11 + swayX * 0.12, 0.06, stance);
    const ankleR = new THREE.Vector3(0.11 + swayX * 0.12, 0.06, stance);
    const hipL = new THREE.Vector3(pelvis.x - 0.085, pelvis.y - 0.015, pelvis.z);
    const hipR = new THREE.Vector3(pelvis.x + 0.085, pelvis.y - 0.015, pelvis.z);
    const kneeL = new THREE.Vector3();
    const kneeR = new THREE.Vector3();
    solveKnee(hipL, ankleL, 0.45, 0.45, kneeL);
    solveKnee(hipR, ankleR, 0.45, 0.45, kneeR);
    placeSegment(meshes.current.thighL, hipL, kneeL, 0.036);
    placeSegment(meshes.current.thighR, hipR, kneeR, 0.036);
    placeSegment(meshes.current.shinL, kneeL, ankleL, 0.03);
    placeSegment(meshes.current.shinR, kneeR, ankleR, 0.03);
    placeJoint(meshes.current.hipL, hipL, 0.042);
    placeJoint(meshes.current.hipR, hipR, 0.042);
    placeJoint(meshes.current.kneeL, kneeL, 0.039);
    placeJoint(meshes.current.kneeR, kneeR, 0.039);
    placeJoint(meshes.current.ankleL, ankleL, 0.034);
    placeJoint(meshes.current.ankleR, ankleR, 0.034);

    const nz = new THREE.Vector3(s.nozzle.x, s.nozzle.y, s.nozzle.z);
    const d = directionFromAngles(s.effectivePitchDeg + s.tremorPitchDeg * 0.35, s.effectiveYawDeg + s.tremorYawDeg * 0.35);
    const nDir = new THREE.Vector3(d.x, d.y, d.z).normalize();
    const base = nz.clone().addScaledVector(nDir, -0.115);
    placeSegment(meshes.current.nozzleBarrel, base, nz, 0.024);
    placeJoint(meshes.current.nozzleBase, base, 0.044);
    placeJoint(meshes.current.nozzleTip, nz, 0.026);

    const handLTarget = new THREE.Vector3(pelvis.x - 0.155, pelvis.y + 0.03, pelvis.z + 0.0);
    const elbowL = SL.clone().lerp(handLTarget, 0.52).add(new THREE.Vector3(-0.105, 0.035, 0.07));
    placeSegment(meshes.current.upperArmL, SL, elbowL, 0.028);
    placeSegment(meshes.current.foreArmL, elbowL, handLTarget, 0.024);
    placeJoint(meshes.current.elbowL, elbowL, 0.031);
    placeJoint(meshes.current.handL, handLTarget, 0.036);

    const handRTarget = base.clone().add(new THREE.Vector3(0.06, 0.04, 0.04));
    const elbowR = SR.clone().lerp(handRTarget, 0.5).add(new THREE.Vector3(0.115, 0.03, 0.055));
    placeSegment(meshes.current.upperArmR, SR, elbowR, 0.028);
    placeSegment(meshes.current.foreArmR, elbowR, handRTarget, 0.024);
    placeJoint(meshes.current.elbowR, elbowR, 0.031);
    placeJoint(meshes.current.handR, handRTarget, 0.036);
    const ring = meshes.current.nozzleRing;
    if (ring) {
      ring.position.copy(nz).addScaledVector(nDir, -0.012);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nDir);
      ring.scale.setScalar(0.033);
    }
    const hot = s.rogueActive || s.alarmActive;
    mats.tip.emissive.set(hot ? '#ff9d3c' : '#3ff0ff');
    mats.visor.emissive.set(s.alarmActive ? '#ff4055' : s.rogueActive ? '#ffb347' : '#3ff0ff');
    if (nozzleLight.current) {
      nozzleLight.current.position.copy(nz);
      nozzleLight.current.color.set(hot ? '#ffb347' : '#39e6ff');
      nozzleLight.current.intensity = 0.9 + 0.4 * Math.sin(performance.now() * 0.01);
    }
  });

  return (
    <group>
      <group ref={feetGroup}>
        <RoundedBox args={[0.095, 0.062, 0.24]} radius={0.026} smoothness={3} position={[-0.11, 0.035, -0.05]} rotation={[0, 0.1, 0]} material={mats.grey} castShadow receiveShadow />
        <RoundedBox args={[0.095, 0.062, 0.24]} radius={0.026} smoothness={3} position={[0.11, 0.035, -0.05]} rotation={[0, -0.1, 0]} material={mats.grey} castShadow receiveShadow />
      </group>

      <mesh ref={setRef('torso')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('pelvisHub')} geometry={geos.sph} material={mats.grey} castShadow />
      <mesh ref={setRef('chestHub')} geometry={geos.sph} material={mats.white} castShadow />
      <mesh ref={setRef('thighL')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('thighR')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('shinL')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('shinR')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('upperArmL')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('foreArmL')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('upperArmR')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('foreArmR')} geometry={geos.cyl} material={mats.white} castShadow />
      <mesh ref={setRef('nozzleBarrel')} geometry={geos.cyl} material={mats.dark} castShadow />

      {(['hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'handL', 'handR', 'nozzleBase'] as const).map((k) => (
        <mesh key={k} ref={setRef(k)} geometry={geos.sph} material={mats.joint} />
      ))}
      <mesh ref={setRef('nozzleTip')} geometry={geos.sph} material={mats.tip} />
      <mesh ref={setRef('nozzleRing')} geometry={geos.torus} material={mats.tip} />

      <group ref={headGroup}>
        <mesh geometry={geos.sph} material={mats.white} scale={[0.115, 0.132, 0.115]} castShadow />
        <mesh geometry={geos.visor} material={mats.visor} position={[0, 0.012, -0.098]} scale={[0.15, 0.032, 0.034]} />
        <mesh geometry={geos.sph} material={mats.grey} position={[0, -0.12, 0]} scale={[0.055, 0.06, 0.055]} />
      </group>
      <pointLight ref={nozzleLight} color="#39e6ff" intensity={1} distance={0.9} decay={2} />
    </group>
  );
}

const RIBBON_MAX = 200;

function StreamRibbon({ sim, variant }: { sim: AeroSimulation; variant: 'primary' | 'rogue' }) {
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(RIBBON_MAX * 2 * 3);
    const sides = new Float32Array(RIBBON_MAX * 2);
    const prog = new Float32Array(RIBBON_MAX * 2);
    const indices = new Uint16Array((RIBBON_MAX - 1) * 6);
    for (let i = 0; i < RIBBON_MAX; i++) {
      sides[i * 2] = -1;
      sides[i * 2 + 1] = 1;
      prog[i * 2] = i / (RIBBON_MAX - 1);
      prog[i * 2 + 1] = i / (RIBBON_MAX - 1);
    }
    for (let i = 0; i < RIBBON_MAX - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.set([a, b, c, b, d, c], i * 6);
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSide', new THREE.BufferAttribute(sides, 1));
    g.setAttribute('aProg', new THREE.BufferAttribute(prog, 1));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.setDrawRange(0, 0);
    return g;
  }, []);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(variant === 'primary' ? '#4fe6ff' : '#ff9d3c') },
          uOpacity: { value: 1.0 },
        },
        vertexShader: `
          attribute float aSide;
          attribute float aProg;
          varying float vSide;
          varying float vProg;
          void main() {
            vSide = aSide;
            vProg = aProg;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vSide;
          varying float vProg;
          void main() {
            float edge = 1.0 - abs(vSide);
            float core = smoothstep(0.0, 0.85, edge);
            vec3 col = mix(uColor, vec3(1.0), core * 0.55);
            float taper = 1.0 - 0.6 * smoothstep(0.7, 1.0, vProg);
            float a = (0.2 + 0.8 * core) * uOpacity * taper;
            gl_FragColor = vec4(col * a, a);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [variant],
  );

  useFrame(({ camera }) => {
    const s = sim.snapshot;
    const pts = variant === 'primary' ? s.primaryRibbon : s.rogueRibbon;
    const n = Math.min(pts.length, RIBBON_MAX);
    if (n < 2) {
      geom.setDrawRange(0, 0);
      return;
    }
    const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const baseHalf = variant === 'primary' ? 0.015 : 0.0105;
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const view = new THREE.Vector3();
    const side = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(n - 1, i + 1)];
      tan.set(b.x - a.x, b.y - a.y, b.z - a.z);
      if (tan.lengthSq() < 1e-12) tan.set(0, 0, -1);
      view.set(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z);
      side.crossVectors(tan, view).normalize();
      const t = i / (n - 1);
      const half = baseHalf * (1 - 0.6 * Math.pow(t, 2.2));
      p0.set(p.x - side.x * half, p.y - side.y * half, p.z - side.z * half);
      p1.set(p.x + side.x * half, p.y + side.y * half, p.z + side.z * half);
      arr[i * 6] = p0.x;
      arr[i * 6 + 1] = p0.y;
      arr[i * 6 + 2] = p0.z;
      arr[i * 6 + 3] = p1.x;
      arr[i * 6 + 4] = p1.y;
      arr[i * 6 + 5] = p1.z;
    }
    posAttr.needsUpdate = true;
    geom.setDrawRange(0, (n - 1) * 6);
  });

  return <mesh geometry={geom} material={mat} frustumCulled={false} renderOrder={6} />;
}

function DropletInstances({ sim }: { sim: AeroSimulation }) {
  const MAX = 900;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.96 }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const cPrimary = useMemo(() => new THREE.Color('#c8f7ff'), []);
  const cRogue = useMemo(() => new THREE.Color('#ffc266'), []);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const s = sim.snapshot;
    let idx = 0;
    for (const p of s.parcels) {
      if (idx >= MAX - 3) break;
      const col = p.rogue ? cRogue : cPrimary;
      if (!p.broken) {
        const bead = 0.0042 * (1.0 + 0.18 * Math.sin(p.seed * 23.1 + p.age * 70));
        dummy.position.set(p.pos.x, p.pos.y, p.pos.z);
        dummy.rotation.set(p.seed * 6 + p.age * 3, p.seed * 3, 0);
        dummy.scale.set(bead, bead * 1.25, bead);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.setColorAt(idx, col);
        idx++;
        continue;
      }
      const since = p.age - p.breakupAge;
      if (since < 0) continue;
      const baseSize = 0.0058 + 0.0026 * Math.sin(p.seed * 37.7 + p.id);
      const mainSize = baseSize * (1.0 + 0.25 * Math.sin(p.seed * 19.1 + p.age * 55));
      dummy.position.set(p.pos.x, p.pos.y, p.pos.z);
      dummy.rotation.set(p.seed * 6 + p.age * 3, p.seed * 3, 0);
      dummy.scale.set(mainSize, mainSize * (1.0 + 0.4 * Math.sin(p.seed * 11 + p.age * 30)), mainSize);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      mesh.setColorAt(idx, col);
      idx++;
      for (let k = 0; k < 2; k++) {
        if (idx >= MAX) break;
        const sign = k === 0 ? 1 : -0.55;
        const off = since * (0.55 + 0.35 * p.seed) * sign;
        const wob = 0.004 * Math.sin(p.seed * 40 + p.age * 24 + k * 2.1);
        dummy.position.set(
          p.pos.x + p.dispVel.x * off + wob,
          p.pos.y + p.dispVel.y * off + wob * 0.5,
          p.pos.z + p.dispVel.z * off - wob,
        );
        const sz = mainSize * (k === 0 ? 0.72 : 0.58);
        dummy.scale.setScalar(sz);
        dummy.rotation.set(p.age * 4 + k, p.seed * 5, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.setColorAt(idx, col);
        idx++;
      }
    }
    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, MAX]} frustumCulled={false} renderOrder={5} />;
}

function SplashInstances({ sim }: { sim: AeroSimulation }) {
  const MAX = 900;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(1, 9, 7), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.95 }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(
    () => ({
      Water_Zone: new THREE.Color('#8fe8ff'),
      Porcelain_Wall: new THREE.Color('#fff0cf'),
      Rim_Collision_Torus: new THREE.Color('#ff4d5e'),
      Miss: new THREE.Color('#8899aa'),
    }),
    [],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const s = sim.snapshot;
    const n = Math.min(s.splash.length, MAX);
    for (let i = 0; i < n; i++) {
      const sp = s.splash[i];
      const life = sp.age / sp.life;
      const size = sp.radius * (1.75 - 0.8 * life);
      dummy.position.set(sp.pos.x, sp.pos.y, sp.pos.z);
      dummy.rotation.set(sp.age * 8 + i, sp.age * 5, 0);
      dummy.scale.set(size, size * (1.15 - 0.3 * life), size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, colors[sp.colorType]);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, MAX]} frustumCulled={false} renderOrder={5} />;
}

function PredictionLine({ sim }: { sim: AeroSimulation }) {
  const MAX = 64;
  const lineObj = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    const m = new THREE.LineBasicMaterial({
      color: '#66e6ff',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      toneMapped: false,
    });
    const l = new THREE.Line(g, m);
    l.frustumCulled = false;
    l.renderOrder = 2;
    return l;
  }, []);
  useFrame(() => {
    const s = sim.snapshot;
    const pts = s.predictedPath;
    const n = Math.min(pts.length, MAX);
    const geom = lineObj.geometry as THREE.BufferGeometry;
    if (n < 2 || s.phase === 'complete') {
      geom.setDrawRange(0, 0);
      return;
    }
    const attr = geom.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < n; i++) {
      arr[i * 3] = pts[i].x;
      arr[i * 3 + 1] = pts[i].y;
      arr[i * 3 + 2] = pts[i].z;
    }
    attr.needsUpdate = true;
    geom.setDrawRange(0, n);
  });
  return <primitive object={lineObj} />;
}

function PredictionMarker({ sim }: { sim: AeroSimulation }) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const s = sim.snapshot;
    const m = mesh.current;
    const mm = mat.current;
    if (!m || !mm) return;
    if (s.phase === 'complete') {
      m.visible = false;
      return;
    }
    m.visible = true;
    m.position.set(s.predictedImpactX, WATER_Y + 0.011, s.predictedImpactZ);
    const p = 1 + 0.15 * Math.sin(clock.elapsedTime * 5);
    m.scale.set(p, p * 1.38, 1);
    mm.color.set(s.currentClearanceMm <= 0.01 ? '#ff4d5e' : s.currentClearanceMm < 15 ? '#ffb347' : '#6fe9ff');
  });
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
      <ringGeometry args={[0.013, 0.021, 32]} />
      <meshBasicMaterial ref={mat} color="#6fe9ff" transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function FluidSystem({ sim }: { sim: AeroSimulation }) {
  return (
    <>
      <StreamRibbon sim={sim} variant="primary" />
      <StreamRibbon sim={sim} variant="rogue" />
      <DropletInstances sim={sim} />
      <SplashInstances sim={sim} />
      <PredictionLine sim={sim} />
      <PredictionMarker sim={sim} />
    </>
  );
}

function WindArrow({ sim }: { sim: AeroSimulation }) {
  const arrow = useRef<THREE.Group>(null);
  const shaft = useRef<THREE.Mesh>(null);
  const cone = useRef<THREE.Mesh>(null);
  const label = useRef<HTMLSpanElement>(null);
  const labelWrap = useRef<HTMLDivElement>(null);
  const shaftGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 12);
    g.translate(0, 0.5, 0);
    return g;
  }, []);
  const coneGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1, 16);
    g.translate(0, 0.5, 0);
    return g;
  }, []);
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const s = sim.snapshot;
    const wx = s.windX;
    const wz = s.windZ;
    const speed = Math.hypot(wx, wz);
    if (arrow.current) {
      if (speed < 0.02) {
        arrow.current.visible = false;
      } else {
        arrow.current.visible = true;
        dir.set(wx, 0, wz).normalize();
        arrow.current.quaternion.setFromUnitVectors(Y_AXIS, dir);
        const len = 0.32 + Math.min(1.5, speed) * 0.22;
        const shaftLen = Math.max(0.05, len - 0.1);
        if (shaft.current) shaft.current.scale.set(0.011, shaftLen, 0.011);
        if (cone.current) {
          cone.current.position.y = shaftLen;
          cone.current.scale.set(0.04, 0.1, 0.04);
        }
      }
    }
    if (label.current) {
      label.current.textContent = speed < 0.02 ? 'PANKHA HAWA // SHAANT' : `PANKHA HAWA // ${speed.toFixed(2)} m/s`;
    }
    if (labelWrap.current) labelWrap.current.style.opacity = speed < 0.02 ? '0.55' : '1';
  });

  return (
    <group>
      <group ref={arrow} position={[-1.08, 1.12, -0.15]}>
        <mesh ref={shaft} geometry={shaftGeo}>
          <meshBasicMaterial color="#4fe6ff" transparent opacity={0.9} toneMapped={false} />
        </mesh>
        <mesh ref={cone} geometry={coneGeo}>
          <meshBasicMaterial color="#4fe6ff" transparent opacity={0.95} toneMapped={false} />
        </mesh>
      </group>
      <Html position={[-1.72, 1.38, 0.02]} zIndexRange={[14, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={labelWrap} className="scene-tag tag-wind">
          <span ref={label}>PANKHA HAWA</span>
        </div>
      </Html>
    </group>
  );
}

function ProfileGrid() {
  const gridGeo = useMemo(() => {
    const pts: number[] = [];
    const x = 1.35;
    for (let z = -0.8; z <= 1.81; z += 0.1) pts.push(x, 0, z, x, 1.9, z);
    for (let y = 0; y <= 1.91; y += 0.1) pts.push(x, y, -0.8, x, y, 1.8);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const datumGeo = useMemo(() => {
    const x = 1.345;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [x, WATER_Y, -0.8, x, WATER_Y, 1.8, x, RIM_CENTER_Y, -0.8, x, RIM_CENTER_Y, 1.8, x, 0.001, -0.8, x, 0.001, 1.8],
        3,
      ),
    );
    return g;
  }, []);
  return (
    <group>
      <lineSegments geometry={gridGeo} renderOrder={1}>
        <lineBasicMaterial color="#3cc8f0" transparent opacity={0.16} depthWrite={false} toneMapped={false} />
      </lineSegments>
      <lineSegments geometry={datumGeo} renderOrder={1}>
        <lineBasicMaterial color="#ffb347" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
      </lineSegments>
    </group>
  );
}

function SceneContent({ sim, cameraMode }: { sim: AeroSimulation; cameraMode: CameraMode }) {
  return (
    <>
      <color attach="background" args={['#03080f']} />
      <fog attach="fog" args={['#03080f', 6, 15]} />
      <ambientLight intensity={0.55} color="#a9cdea" />
      <hemisphereLight args={['#9bdcff', '#07111a', 0.6]} />
      <directionalLight
        position={[2.8, 4.2, 3.2]}
        intensity={2.4}
        color="#f0f8ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-2.4, 1.9, -1.0]} intensity={9} distance={7} color="#1a8cff" />
      <pointLight position={[2.4, 1.2, -0.6]} intensity={8} distance={6} color="#ff8a3d" />
      <Floor />
      <ToiletModel sim={sim} cameraMode={cameraMode} />
      <Stickman sim={sim} />
      <FluidSystem sim={sim} />
      {cameraMode === 'side' && <ProfileGrid />}
      <WindArrow sim={sim} />
      <CameraRig cameraMode={cameraMode} />
    </>
  );
}

function ToiletScene({ sim, cameraMode }: { sim: AeroSimulation; cameraMode: CameraMode }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      camera={{ fov: CAM_PRESETS.orbital.fov, position: CAM_PRESETS.orbital.pos, near: 0.04, far: 60 }}
    >
      <SceneContent sim={sim} cameraMode={cameraMode} />
    </Canvas>
  );
}

export default memo(ToiletScene);
