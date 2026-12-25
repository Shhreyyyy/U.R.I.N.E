<p align="center">
  <img src="./docs/hero-banner.svg" alt="U.R.I.N.E. // AERO-STREAM Banner" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-4.2.1-39e6ff?style=for-the-badge&labelColor=06101c" alt="Version" />
  <img src="https://img.shields.io/badge/physics-60%20Hz%20fixed%20step-ffb347?style=for-the-badge&labelColor=06101c" alt="Physics" />
  <img src="https://img.shields.io/badge/three.js-r170-38f2b8?style=for-the-badge&labelColor=06101c" alt="Three.js" />
  <img src="https://img.shields.io/badge/clipping%20tolerance-0.00%25%20(S%2B)-ff4757?style=for-the-badge&labelColor=06101c" alt="Clipping Tolerance" />
  <img src="https://img.shields.io/badge/acoustic%20stealth-46.5%E2%80%9349%20dB-8ef0ff?style=for-the-badge&labelColor=06101c" alt="Stealth" />
</p>

<p align="center">
  <strong>Unified Real-time Inertial Nozzle Engine: Ballistic Fluid Dynamics &amp; Rim-Avoidance Telemetry Suite</strong><br/>
  <em>A deadpan mission-control simulator engineered to model the single most underestimated aerospace problem in residential architecture.</em>
</p>

---

## Table of Contents

- [1. Abstract & The Daily Briefing](#1-abstract--the-daily-briefing)
- [2. Official Scientific Definition: Clipping](#2-official-scientific-definition-clipping)
- [3. Why You Feel Like a Fighter Jet Pilot](#3-why-you-feel-like-a-fighter-jet-pilot)
- [4. An Excellent Educational Tool for Women](#4-an-excellent-educational-tool-for-women)
- [5. Visual Telemetry & Physics Evidence](#5-visual-telemetry--physics-evidence)
- [6. The Core Enemy: Gravity, Projectile Motion & Fluid Dynamics](#6-the-core-enemy-gravity-projectile-motion--fluid-dynamics)
- [7. Field Case Studies & Real-World Scenarios](#7-field-case-studies--real-world-scenarios)
- [8. Historical Precedent & Cultural References](#8-historical-precedent--cultural-references)
- [9. Selected Quotes from the Hangar](#9-selected-quotes-from-the-hangar)
- [10. The Philosophy of the Arc](#10-the-philosophy-of-the-arc)
- [11. Running the Simulator](#11-running-the-simulator)
- [12. Flight Controls & Camera Modes](#12-flight-controls--camera-modes)
- [13. System Architecture & Simulation Pipeline](#13-system-architecture--simulation-pipeline)
- [14. Mission Grading Scale](#14-mission-grading-scale)

---

## 1. Abstract & The Daily Briefing

Often times, when I walk into the washroom to micturate, I hold my popsicle, take a breath, and run the finest mental ballistic calculations the human frontal cortex can produce under pressure.

And yet, **my judgement still carries roughly a 50% chance of failing.**

Obviously, nobody ever *wants* it to fail. Nobody enters a washroom with hostile intent toward ceramics. You lock in. You estimate range. You eyeball the bowl. And sometimes, without warning and without mercy, the **poison liquid** makes unscheduled contact with the rim of the toilet.

There is no formal dictionary word for this tragedy. No ISO standard. No FAA advisory circular. So I named it: **clipping**.

And when you *do* pull it off cleanly, when you position yourself right, actively adapt to the changing bladder pressure mid-flight, and angle it in a genuinely **banger** way so the stream glides silently down the **inner porcelain walls** instead of hammering the water part (because **the water part is loud af**), something shifts inside you. Your day feels complete. Honestly, if the angles are locked and the run finishes spotless, I genuinely remember it once right before I go to sleep.

**U.R.I.N.E. // AERO-STREAM** turns that exact unspoken struggle into a real-time 3D telemetry suite with Bernoulli exit hydraulics, quadratic drag, Rayleigh-Plateau jet breakup, Perlin-noise hand tremor, fan crosswind (*pankha / cooler hawa*), Coriolis deflection, split-stream anomalies (*dhara phoot*), signed-distance rim collision alarms, and a gain-scheduled 3-axis PID autopilot. No fake numbers. No scripted animations. Every chart, alert, and debrief grade comes straight out of a fixed 60 Hz physics engine.

---

## 2. Official Scientific Definition: *Clipping*

Since modern academia has conspicuously refused to standardize this phenomenon, this repository formally proposes the following clinical, aerodynamic, and geometric definition:

> ### **clip·ping** `/ˈklɪp.ɪŋ/` (*noun*, Hydroballistics / Domestic Aerospace)
>
> **1. (Formal Definition)** The stochastic, unintentional boundary-layer intersection of a free-falling, pressurized bio-fluid jet (or any detached Rayleigh-Plateau satellite droplet thereof) with the convex upper toroidal surface (`Rim_Collision_Torus`) of a sanitary ceramic receptacle, occurring whenever the signed distance function evaluates to `SDF(x, y, z) ≤ 0`.
>
> **2. (Operational Definition)** When the poison liquid hits the rim instead of clearing cleanly into the bowl, triggering instant acoustic exposure (`73–76 dB SPL`), high-energy splashback dispersion (`~30%` kinetic energy transfer), and an immediate emergency maintenance protocol.
>
> **3. (Control-Theory Definition)** A closed-loop tracking failure in which the human operator fails to increase pitch elevation `θ(t)` or forward hip lean `L(t)` fast enough to compensate for exponential bladder-pressure decay `P(t)`, causing the parabolic apogee to collapse onto the proximal rim lip.

### Mathematical Formulation

For a porcelain rim modeled as an elliptical torus with semi-axes $(a_x, a_z) = (0.17\text{ m}, 0.23\text{ m})$, center height $y_r = 0.43\text{ m}$, and tube radius $r_t = 0.032\text{ m}$:

$$
\text{SDF}_{\text{rim}}(x, y, z) = \sqrt{d_{\text{ellipse}}(x, z;\, a_x, a_z)^2 + (y - y_r)^2} - r_t
$$

| Condition | Status | Sound Signature | Emotional Impact |
| :--- | :--- | :--- | :--- |
| `SDF > 15 mm` | **Nominal Clearance** | Clean entry | Inner peace |
| `0 < SDF ≤ 15 mm` | **Advisory Margin** | Sweat forming on brow | Mild cardiac spike |
| `SDF ≤ 0 mm` | **CLIPPING (`Rim_Collision_Torus`)** | **73–76 dB SPL** | Immediate shame + tissue deployment |

---

## 3. Why You Feel Like a Fighter Jet Pilot

Playing this simulator for even sixty seconds makes you realise how absurdly difficult it actually is to be a guy.

Entering a washroom does not feel casual. It feels like **stepping into the cockpit of an F/A-18 on final approach to a pitching aircraft carrier deck at night**. You have no HUD. No flight computer. No LIDAR rangefinder. No synthetic aperture radar. You are running **VFR (Visual Flight Rules)** in dim bathroom lighting at 03:14 AM with one eye closed, calculating:

- **Range-to-target** (varies wildly across every house, hostel, mall, and cafe)
- **Live thrust decay** (starts surging for 0.5 s, plateaus, then nosedives exponentially)
- **Angle-of-attack** (pitch `θ` and yaw `ψ` without a gimbal lock)
- **Crosswind vector** (ceiling fan / exhaust fan / open window)
- **Structural instability** (non-zero probability of an uncommanded dual-jet split)
- **Acoustic stealth budget** (keep it under 50 dB or wake the whole house)
- **Post-mission satisfaction** (nail the banger angle → day complete → quiet smile right before sleep)

```mermaid
flowchart LR
    A["Cockpit Entry<br/>(Washroom)"] --> B["Hold Popsicle<br/>&amp; Acquire Target"]
    B --> C["Mental Ballistic<br/>Solution (~50% Acc.)"]
    C --> D["Ignition<br/>(Surge Phase: 0–0.5s)"]
    D --> E["Cruise Phase<br/>(Inner Wall Stealth?)"]
    E --> F{"End-Stage Droop<br/>(Vol &lt; 28%)"}
    F -->|"Active Pitch/Lean Adapt"| G["0% Clipping<br/>Day Complete (S+)"]
    F -->|"Static Angle / Ego"| H["CLIPPING<br/>Rim Contact (74.5 dB)"]
    G --> I["Quiet Reflection<br/>Before Sleep"]
    H --> J["Emergency Cleanup<br/>&amp; Humility"]
```

---

## 4. An Excellent Educational Tool for Women

Let's be real: from the outside, the physics problem looks trivially easy. *"Just point it into the giant bowl, bro."*

**This simulator is honestly an excellent tool for women** (and anyone else who has never had to run manual ballistic telemetry before breakfast) to actually step into the cockpit and experience the live math firsthand:

1. **Try holding a fixed angle** at the default `80 cm` stance with `350 mL` volume. Watch it cruise cleanly for the first 11 seconds, then watch gravity betray you at `t ≈ 12.0 s` when bladder pressure drops and the arc clips the front rim right as you thought you were safe.
2. **Turn on `DHARA PHOOT` (Split-Stream)** to `50%`. You are no longer piloting one jet. You are piloting two diverging jets with `4°–25°` random separation while one of them aims straight for a different postal code.
3. **Turn on `PANKHA HAWA` (Fan Crosswind)** and bump up hand tremor to `±1.0°`. Notice how Rayleigh-Plateau instability shortens the coherent core and turns the end of the stream into a shotgun spread of satellite droplets.
4. **Try chasing a silent `46.5–49 dB` run** on the inner porcelain wall instead of the `67 dB` water target. Suddenly you realize every guy you know has been silently running gain-scheduled control theory in a tiled room his entire life.

> **Disclaimer:** This simulator builds *empathy*, not excuses. Always clean the rim. True pilots inspect the deck after landing.

---

## 5. Visual Telemetry & Physics Evidence

Every single plot below is **generated directly from `src/sim/physicsEngine.ts`** using real 60 Hz simulation runs and exact toilet collision geometry. Zero hand-drawn faking.

### Figure 01: The Anatomy of Clipping vs. The Banger Stealth Arc

<p align="center">
  <img src="./docs/clipping-anatomy.svg" alt="Side ballistic cross-section showing the banger stealth arc, loud center water hit, and end-stage droop rim clipping" width="100%" />
</p>

Notice how the **exact same pitch angle (`-27.2°`)** goes from a clean center water hit at full pressure (`v₀ = 3.70 m/s`) to a **catastrophic front-rim clip** (`v₀ = 2.70 m/s`) once the tank drops below 28%. Meanwhile, the **banger stealth arc (`-18.5°`)** glides onto the inner porcelain slope at `~47 dB` with zero clipping.

---

### Figure 02: Why Holding the Same Angle Fails (Manual vs. PID Autopilot)

<p align="center">
  <img src="./docs/pressure-droop.svg" alt="Live telemetry curves comparing manual static aim against PID autopilot across bladder pressure decay, rim clearance, and splashback kinetic energy" width="100%" />
</p>

Three brutal truths jump right off this chart:
1. **Initial Surge (`t = 0–0.5 s`):** Pressure ramps up from `75%` to `112%` of nominal before settling, catching sleepy operators off-guard on launch.
2. **Exponential Decay:** Pressure follows `P(f) ∝ 0.42 + 0.58 · e^(−3.2(1−f))`. Even a rock-solid manual aim bleeds `> 70 mm` of rim clearance over 12 seconds.
3. **End-Stage Droop (`< 28%` vol):** Right at the finish line, static human aim crosses `0 mm` and racks up **33 rim hits (`4.35%` clip, Grade C, `34.4 mJ` splashback)**, whereas the 3-axis PID controller trims pitch by `+4.0°` and leans forward `5.8 cm` to finish **Grade S+ (`0.00%` clip, `52.6 mm` min margin)**.

---

### Figure 03: The Fighter-Jet Pilot's Margin (Phase-Space Hit Map)

<p align="center">
  <img src="./docs/angle-window.svg" alt="Phase-space hit map of stance distance vs aim pitch angle comparing full pressure and end-stage droop" width="100%" />
</p>

Each panel plots **1,575 simulated trajectories** (`45 stances × 35 pitch angles`) via `probeTrajectory()`.
- The **amber banger stealth band** (`Porcelain_Wall`) is *razor-thin*.
- Worse: **it physically migrates between `t = 1 s` and `t = 12 s`**. An angle that wins you a medal at launch can put you directly inside the **crimson clipping band** before the run ends.

---

### Figure 04: The 3 AM Acoustic Stealth Spectrum

<p align="center">
  <img src="./docs/acoustic-decibels.svg" alt="Acoustic decibel comparison between porcelain wall, water zone, rim clipping, and household references" width="100%" />
</p>

Decibels are logarithmic: **every +10 dB is roughly 10× the acoustic energy and ~2× the perceived loudness.**
- **Inner Porcelain Wall (`46.5–49 dB`):** Quiet as a library shelf. Approved for stealth operations.
- **Dead-Center Water (`59–67 dB`):** **Loud af.** Roughly **100× the acoustic energy** of the porcelain slope. Every room within two hallways immediately knows what time you woke up.
- **Rim Clipping (`73–76 dB`):** Tactically devastating. Sounds like an off-target pressure washer.

---

### Figure 05: Clipping Rate Stress Matrix (PID vs. Human Hubris)

<p align="center">
  <img src="./docs/failure-taxonomy.svg" alt="Comparison bar chart of clipping rates across disturbance scenarios" width="100%" />
</p>

| Scenario (Real `AeroSimulation` Run) | Grade | Clipping Rate | Min Rim Margin | Acoustic SPL | Peak Splash KE | Outcome |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `Default + PID Autopilot` | **S+** | `0.00%` | `52.6 mm` | `66.5 dB` | `18.3 mJ` | Textbook flight control |
| `PID + Strong Fan (2.5 m/s)` | **S+** | `0.00%` | `49.3 mm` | `66.5 dB` | `18.0 mJ` | Crosswind neutralized |
| `PID + High Tremor (±2.0°)` | **S+** | `0.00%` | `47.6 mm` | `66.2 dB` | `18.3 mJ` | Shaking hands, steady mind |
| `Manual Static (350 mL)` | **C** | `4.35%` | `0.0 mm` | `64.9 dB` | `34.4 mJ` | End-stage droop victim |
| `Manual + 50% Split Stream` | **D** | `9.08%` | `0.0 mm` | `65.7 dB` | `36.1 mJ` | Morning betrayal |
| `PID + 100% Split Stream` | **F** | `19.66%` | `0.0 mm` | `69.0 dB` | `37.3 mJ` | Even NASA cannot save this |
| `Manual + Low Volume (200 mL)` | **F** | `41.27%` | `0.0 mm` | `71.2 dB` | `40.2 mJ` | Complete deck emergency |

---

## 6. The Core Enemy: Gravity, Projectile Motion & Fluid Dynamics

Gravity (`g = 9.81 m/s²`) is not your friend. Combined with changing hydraulic pressure, air drag, and surface-tension breakup, you are fighting five equations at once every single time you step up:

| Subsystem | Governing Physics | Engine Parameters |
| :--- | :--- | :--- |
| **Bladder Hydraulics** | $P(t, f) = P_0(V_0)\cdot S(t)\cdot\left(0.42 + 0.58\,e^{-3.2(1-f)}\right)$ | $P_0 \in [8.0,\,10.5]\text{ kPa}$, $V_0 \in [200,\,600]\text{ mL}$ |
| **Bernoulli Exit Jet** | $v_0 = C_d \sqrt{\dfrac{2P}{\rho}}$ | $C_d = 0.965$, $\rho = 1020\text{ kg/m}^3$, $\mu = 1.05\text{ mPa}\cdot\text{s}$ |
| **Rayleigh–Plateau Breakup** | $\omega = \dfrac{0.343\sqrt{\sigma / (\rho r^3)}}{1 + \mathrm{Oh}}$, $\;L_b = v_0 \dfrac{\ln(1/\varepsilon_0)}{\omega}$ | $\sigma = 0.058\text{ N/m}$, $r = 3.2\text{ mm}$, tremor amplifies $\varepsilon_0$ |
| **Aero Drag & Crosswind** | $\vec{a} = \vec{g} - k_{\text{drag}}\|\vec{v}_{\text{rel}}\|\vec{v}_{\text{rel}} - 2\vec{\Omega}\times\vec{v}$ | $C_D = 0.47$, $\rho_{\text{air}} = 1.2\text{ kg/m}^3$, 3D fan wind |
| **Coriolis Deflection** | $\vec{a}_{\text{cor}} = -2(\vec{\Omega}\times\vec{v})$ | $\Omega = 7.2921\times 10^{-5}\text{ rad/s}$, latitude $[-90^\circ,+90^\circ]$ |
| **Disturbances** | Seeded 2D Perlin fBM tremor + stance sway + bifurcation | `4°–25°` rogue secondary stream divergence |

> *Wait, does Coriolis actually matter?* At `29.76° N`, the deflection is on the order of tens of micrometers. It will not save you from clipping. We included it anyway because **standards matter**.

---

## 7. Field Case Studies & Real-World Scenarios

| Callsign | Scenario | Primary Threat | Recommended Protocol |
| :--- | :--- | :--- | :--- |
| **OP-01** | **The 03:14 AM Stealth Mission** | Household wakes at `> 55 dB` | Eyes half-shut, zero lights, pitch up onto upper-rear `Porcelain_Wall` (`~47 dB`). Do *not* touch the water zone. |
| **OP-02** | **The Post-Sleep Split Stream** | Unannounced bifurcation (`4°–25°`) | Abort ego immediately. Accept humility. Engage dual-vector damage control. Never trust the first `0.4 s`. |
| **OP-03** | **The Unfamiliar Hotel Bowl** | Unknown `a_x`, `a_z`, water height `y_w` | Perform visual sweep before ignition. Start conservatively steep, then walk onto the inner curve. |
| **OP-04** | **The Summer Ceiling Fan (*Pankha*)** | Crosswind `windX ≈ 1.5–2.5 m/s` | Lead slightly into the wind vector. Remember droplet dispersion expands downrange after Rayleigh breakup. |
| **OP-05** | **The End-Stage Betrayal** | Bladder `< 28%`, pressure collapse | Step in `6–12 cm` with forward hip lean *and* raise pitch dynamically as flow weakens. Never leave launch angle frozen. |
| **OP-06** | **The Post-Coffee Overpressure** | `V₀ ≈ 600 mL`, peak `v₀ ≈ 4.55 m/s` | Anticipate initial surge overshoot against the far porcelain slope. Brace for splashback KE spike. |
| **OP-07** | **The Winter Cold-Start** | Elevated tremor (`±1.2°`), low morale | Lower variance by reducing stance distance (`50–65 cm`). Prioritize rim clearance over style points. |
| **OP-08** | **The Flawless Day-Maker** | Steady flow, banger wall angle | Zero sound. Zero clip. Zero splash. Step back like you just landed on the *USS Abraham Lincoln*. Remember it tonight. |

---

## 8. Historical Precedent & Cultural References

Great engineering stands on the shoulders of giants who definitely did not expect their equations to end up in this README:

- **Archimedes of Syracuse (~250 BCE):** Discovered buoyancy and hydrostatics in a bath. Historians omit what happened immediately after he yelled *Eureka!* and ran down the street with no towel.
- **Galileo Galilei (1638):** Proved in *Two New Sciences* that projectile motion in gravity traces a parabola. Every washroom since 1638 has been a live laboratory confirming his thesis.
- **Sir Isaac Newton (1687):** Defined $F = ma$ and universal gravitation, officially turning gravity into the #1 opp of mankind.
- **Daniel Bernoulli (1738):** Published *Hydrodynamica*, connecting internal fluid pressure to exit velocity ($v = \sqrt{2P/\rho}$). Still undefeated 288 years later.
- **Joseph Plateau (1873) & Lord Rayleigh (1878):** Explained why every seemingly solid fluid column inevitably breaks into oscillating droplets, formally predicting why the last 20% of your stream suddenly has trust issues.
- **Gaspard-Gustave de Coriolis (1835):** Formulated the rotating-frame force that conspiracy theorists blame on toilet bowls and engineers measure in micrometers.
- **Apollo 11 Lunar Descent (1969):** Neil Armstrong manually flew the LM past boulders with seconds of fuel remaining and alarms blaring. Sound familiar? Same exact stress profile as a 3 AM rim graze with `12%` bladder remaining.
- **Top Gun (1986):** *"I feel the need... the need for speed"*. Iconic right up until `v₀` hits `4.55 m/s` and splashback kinetic energy crosses `35 mJ`.
- **Sun Tzu (*The Art of War*):** *"Know thyself, know the bowl; a hundred missions, zero clipping."*

---

## 9. Selected Quotes from the Hangar

> *"To be a man is to spend roughly 3% of your waking life performing unassisted, real-time differential calculus over a ceramic ellipse."*
> — **Anonymous Flight Surgeon**

> *"Everyone has a plan until the stream bifurcates."*
> — **Adapted from Mike Tyson**

> *"Gravity is not just a good idea. It is the law, and it wants your arc on the rim."*
> — **U.R.I.N.E. Flight Directorate, Safety Memo #04**

> *"In the midst of water noise, there is also opportunity on the porcelain slope."*
> — **Definitely Not Sun Tzu**

> *"Failure is not an option. Clipping at 4.35%, however, appears to be statistically common."*
> — **Mission Control, Post-Debrief Transcript**

> *"Talk to me, Goose. The rim margin is down to 6 millimeters."*
> — **Internal Monologue, `T+00:11.40`**

> *"The banger angle is not achieved when there is nothing left to splash, but when there is nothing left to hear."*
> — **Adapted from Antoine de Saint-Exupéry**

---

## 10. The Philosophy of the Arc

At first glance, this project looks absurd. Look closer and it is quietly about being human.

### I. Stoicism & the Dichotomy of Control
Marcus Aurelius divided the universe into things within our control and things outside it. You cannot control bladder pressure decay, Coriolis force, or the cruel lottery of a split stream. You *can* control your stance, your breath, your pitch angle, and whether you own the mistake if you clip. *Amor fati*, even when the fluid betrays you.

### II. Taoism & *Wu Wei* (Effortless Alignment)
The loud water hit is brute force. The banger porcelain angle is **harmony**: meeting geometry at a shallow tangent so momentum diffuses silently instead of exploding in chaos. The bowl does not reward aggression; it rewards alignment.

### III. Existentialism & The Ceramic Sisyphus
Albert Camus imagined Sisyphus happy rolling a boulder uphill every day for eternity. Every guy wakes up, steps up to the same white ellipse, rolls the exact same 50% dice against gravity, and tries again tomorrow. And yet, when the angle locks in cleanly, the sound drops to a velvet whisper, and the final droplet clears the rim without a trace, **we can imagine him happy**.

### IV. The Quiet Victory Before Sleep
Modern life rarely gives you instant, unambiguous proof of mastery. Emails stay unread. Bugs come back. Goals drag on for months.
But a flawless arc? **A flawless arc is pure, immediate, undeniable art.** Zero noise. Zero splash. Zero clip. Just you, gravity, and a quiet nod of respect right before your head hits the pillow.

---

## 11. Running the Simulator

### Prerequisites
- Node.js 18+ and npm

### Local Development

```bash
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`). The first mission auto-ignites ~1 second after load.

### Production Build & Physics Test Harness

```bash
npm run build                      # TypeScript check + Vite bundle -> dist/
npx --yes tsx scripts/testSim.ts   # Headless physics & PID stress calibration suite
```

---

## 12. Flight Controls & Camera Modes

Everything is playable live during ignition via keyboard or sidebar sliders. Hold **`Shift`** while pressing sweep keys for **`0.25×` fine adjustment**. Press **`H`** inside the app for the on-screen key map.

### Keyboard Reference

| Keys | Action | Rate / Step |
| :--- | :--- | :--- |
| `W` / `S` | **Jhukaan**: aim pitch up / down | `12°/s` |
| `A` / `D` | **Ghumav**: aim yaw left / right | `10°/s` |
| `Q` / `E` | **Doori**: stance distance closer / farther | `24 cm/s` |
| `←` / `→` | **Pankha hawa**: crosswind X | `1.0 m/s²` |
| `↑` / `↓` | **Cooler hawa**: tailwind / headwind Z | `0.8 m/s²` |
| `Z` / `X` | **Haath ka kanpna**: hand tremor | `0.6°/s` |
| `V` / `B` | **Dhara phoot**: split-stream probability | `25%/s` |
| `[` / `]` | Initial bladder volume *(standby only)* | `±25 mL` |
| `P` | Toggle 3-axis PID autopilot | On / Off |
| `C` | Toggle Coriolis deflection | On / Off |
| `T` | Cycle simulation rate | `1× → 2× → 4×` |
| `1` / `2` / `3` | Switch camera (`Orbital` / `Side Profile` / `Rim-Cam`) | Instant |
| `Space` | Ignite / reset / re-run from debrief | Instant |
| `R` | Reset to standby | Instant |
| `H` | Toggle keyboard overlay | On / Off |

### Camera Modes
- **`CAM 01` (Orbital Free-Cam):** Interactive drag/scroll inspection of the articulated IK stickman, dynamic ribbons, droplet breakup, ripples, and rim alarm lighting.
- **`CAM 02` (Side Ballistic Profile):** Low-distortion arc view overlaid with a `10 cm` coordinate grid and orange datum lines (rim `0.43 m`, water `0.30 m`, floor `0.00 m`).
- **`CAM 03` (Rim-Cam):** Tight close-up directly on the front `Rim_Collision_Torus` clearance lip. Maximum anxiety per pixel.

---

## 13. System Architecture & Simulation Pipeline

```mermaid
flowchart TB
    subgraph Core["Physics Core (src/sim/)"]
        P["PerlinNoise.ts<br/>Tremor &amp; Sway fBM"]
        PID["PidController.ts<br/>3-Axis Gain-Scheduled Loop"]
        ENG["physicsEngine.ts<br/>60 Hz Fixed-Step Engine"]
        P --> ENG
        PID <--> ENG
    end

    subgraph Render["3D &amp; Telemetry UI (src/components/)"]
        SC["ToiletScene.tsx<br/>R3F / Three.js + Shaders + IK"]
        HUD["TelemetryHUD.tsx<br/>Live SVG Charts + Controls"]
        DEB["DebriefModal.tsx<br/>Grade S+ → F Analysis"]
    end

    ENG -->|"Ribbons, Droplets, Ripples, SDF Alarm"| SC
    ENG -->|"20 Hz Snapshots (kPa, mm, mJ, dB)"| HUD
    ENG -->|"Final Debrief Payload"| DEB
    HUD -->|"Live Config &amp; Key Sweeps"| ENG
```

### Project Layout

```text
├── docs/                        # Physics-generated SVG graphs & banner for README
│   ├── hero-banner.svg
│   ├── clipping-anatomy.svg
│   ├── pressure-droop.svg
│   ├── angle-window.svg
│   ├── acoustic-decibels.svg
│   └── failure-taxonomy.svg
├── scripts/
│   └── testSim.ts               # Headless calibration & regression runner
├── src/
│   ├── App.tsx                  # Loop orchestration, keyboard sweeps, layout shell
│   ├── index.css                # Mission-control theme, CRT scanlines, animations
│   ├── main.tsx                 # React entry point
│   ├── components/
│   │   ├── ToiletScene.tsx      # 3D toilet, IK stickman, shader ribbons, cameras
│   │   ├── TelemetryHUD.tsx     # PID panel, metric tiles, SVG charts, sliders
│   │   └── DebriefModal.tsx     # Post-flight grade & diagnostic report
│   └── sim/
│       ├── physicsEngine.ts     # Hydraulics, ballistics, breakup, SDF collisions
│       ├── PidController.ts     # Filtered-D anti-windup 3-axis PID controller
│       └── PerlinNoise.ts       # Seeded 2D gradient noise & math helpers
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

### Tech Stack
- **Frontend:** React 18, TypeScript 5.6, Vite 6, Tailwind CSS 3.4
- **3D Engine:** Three.js `0.170`, `@react-three/fiber`, `@react-three/drei`
- **Icons:** `lucide-react`
- **Simulation:** Pure deterministic TypeScript (zero physics framework bloat; every ODE, SDF, and PID loop is hand-written)

---

## 14. Mission Grading Scale

| Grade | Clipping Rate | Directorate Assessment |
| :---: | :---: | :--- |
| **S+** | `0.00%` | **Zero-Clipping Trajectory.** Sleep well tonight, legend. |
| **A** | `< 1.00%` | **Sub-Threshold Rim Graze.** Technically survived. |
| **B** | `< 2.50%` | **Minor Rim Incursion.** Quietly grab a tissue. |
| **C** | `< 5.00%` | **Marginal Rim Failure.** Default static aim lands here. |
| **D** | `< 10.00%` | **Severe Rim Impact.** Gravity won this round. |
| **F** | `≥ 10.00%` | **Catastrophic Rim Failure.** Immediate deck washdown required. |

> *Note:* Acoustic stealth rating (`dB SPL`) is scored separately from clipping grade. A **Grade S+** run straight into dead-center water (`~66.5 dB`) confirms zero rim contact, but your family still heard every millisecond.

---

<p align="center">
  <strong>Built for engineers, pilots, skeptics, women seeking truth, and anyone who silently nailed the angle today.</strong><br/>
  <sub>May your pressure stay steady, your stream stay singular, and your rim stay dry.</sub>
</p>
