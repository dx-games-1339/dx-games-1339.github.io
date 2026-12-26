/* Game data (spec sections 4, 5, 8, 9, 12). Pure data: no DOM, no three.js, no logic.
   Change numbers here, never inside the rules. Everything is deep-frozen. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {};
  const freeze = o => { for (const v of Object.values(o)) if (v && typeof v === 'object') freeze(v); return Object.freeze(o); };

  // Prices (DECISIONS D8 / D9): every hull and part costs its listed `cost`. There is no price per slot.
  // Slots come in two kinds, exterior and interior. zone 'any' (weapons) = either kind, but all of one item's slots are of one kind; 'interior' (shields) = interior only.
  // docs/balance/prices-spec-6.3.json is an older price list, kept for the record: it names retired parts, so the game refuses it.
  const hulls = {
    firefly: {
      id: 'firefly', name: 'Firefly', explosionScaling: 4, modelScale: 1, cuboids: 6, slots: { exterior: 2, interior: 4 }, cost: 100, integrity: 100, visibility: 1000,
      speed: 16.7,                              // flat movement speed, map units per second; the same on every map
      turnTime: 12,                              // seconds for a 180 degree turn (only while moving)
      energyMax: 100, moveUpkeep: 0,            // energy: capacity, and use per second while moving (hulls generate nothing)
      jump: { rangeFrac: 0.20, prepTime: 45 },  // range as a share of the diagonal D; seconds of preparation (jumps are unused, D12)
      // Visual only: generator formula (1 standard, 2 tornado), size class (see view.classes) and seed of the generated model.
      // modelScale (size of every cuboid, so of the whole craft; 1 = class diameter) and cuboids (their number) are editable on the Game balance screen.
      model: { formula: 1, cls: 0, seed: 20240607 },      // Corvette class (reference sizes): bounding diameter 6
      // Hit location (spec 8.10.8): how often each part is the one that is hit. composition.hull is the HULL SIZE, not the hull integrity above.
      composition: { hull: 200, internals: [{ id: 'reactor', size: 50 }] },
      dangerZone: { small: 100, large: 250 }   // 8.10.9: radii in map units around this hull when it explodes
    },
    raptor: {
      id: 'raptor', name: 'Raptor', explosionScaling: 4, modelScale: 1, cuboids: 9, slots: { exterior: 4, interior: 5 }, cost: 200, integrity: 200, visibility: 1700,
      speed: 13.9,
      turnTime: 12,                                // seconds for a 180 degree turn
      energyMax: 130, moveUpkeep: 0.15,
      jump: { rangeFrac: 0.30, prepTime: 80 },
      model: { formula: 1, cls: 1, seed: 40417 },         // Frigate class
      composition: { hull: 300, internals: [{ id: 'reactor', size: 50 }] },
      dangerZone: { small: 150, large: 300 }
    },
    bastion: {
      id: 'bastion', name: 'Bastion', explosionScaling: 4, modelScale: 1, cuboids: 13, slots: { exterior: 7, interior: 8 }, cost: 600, integrity: 300, visibility: 5200,
      speed: 12.5,
      turnTime: 12,
      energyMax: 140, moveUpkeep: 0.2,
      jump: { rangeFrac: 0.40, prepTime: 120 },
      model: { formula: 1, cls: 2, seed: 1028 },         // Cruiser class
      composition: { hull: 500, internals: [{ id: 'reactor', size: 80 }] },
      dangerZone: { small: 200, large: 350 }
    }
  };

  const weapons = {
    // The c1 and c2 tiers (DECISIONS D9). look = the view.weaponFx entry it is drawn with.
    // Visual only, read by the view (the simulation ignores them), from the reference arena:
    //   missRays, missSpread  a miss casts this many rays in a cone of this half-angle (degrees) and flies the one crossing the most rocks and wreckage (0 = plain miss)
    //   kOverride             fixed effect scale K for everything this weapon spawns (0 = use view.kappa)
    //   kMax                  highest K this weapon may use (0 = only the limits of view.kappa)
    c1_cannon: { vRef: 225, id: 'c1_cannon', type: 'weapon', zone: 'any', name: 'C1 Small Cannon', slots: 1, cost: 30, look: 'small_cannon',
      impact: 25, aimTime: 10, aimVariation: 0.25, cooldown: 20, preferredRange: 200, maxRange: 450, preferredVisibility: 2000, visibilityIncrease: 0.20, shotEnergy: 16, energyUpkeep: 0.05, speedBase: 200, speedMin: 150, speedMax: 350,
      missRays: 12, missSpread: 7, kOverride: 0, kMax: 0 },
    c1_medium_cannon: { vRef: 275, id: 'c1_medium_cannon', type: 'weapon', zone: 'any', name: 'C1 Medium Cannon', slots: 1, cost: 60, look: 'medium_cannon',
      impact: 90, aimTime: 10, aimVariation: 0.25, cooldown: 25, preferredRange: 150, maxRange: 600, preferredVisibility: 3400, visibilityIncrease: 0.40, shotEnergy: 24, energyUpkeep: 0.05, speedBase: 260, speedMin: 150, speedMax: 350,
      missRays: 19, missSpread: 8, kOverride: 0, kMax: 0 },
    c1_large_cannon: { vRef: 275, id: 'c1_large_cannon', type: 'weapon', zone: 'any', name: 'C1 Large Cannon', slots: 1, cost: 50, look: 'medium_cannon',
      impact: 110, aimTime: 20, aimVariation: 0.25, cooldown: 50, preferredRange: 350, maxRange: 700, preferredVisibility: 3400, visibilityIncrease: 0.60, shotEnergy: 90, energyUpkeep: 0.05, speedBase: 200, speedMin: 150, speedMax: 350,
      missRays: 19, missSpread: 8, kOverride: 0, kMax: 0 },
    c2_small_cannon: { vRef: 225, id: 'c2_small_cannon', type: 'weapon', zone: 'any', name: 'C2 Small Cannon', slots: 1, cost: 60, look: 'small_cannon',
      impact: 100, aimTime: 3, aimVariation: 0.25, cooldown: 10, preferredRange: 150, maxRange: 350, preferredVisibility: 3100, visibilityIncrease: 0.20, shotEnergy: 70, energyUpkeep: 0.1, speedBase: 200, speedMin: 150, speedMax: 350,
      missRays: 12, missSpread: 7, kOverride: 0, kMax: 0 },
    c2_medium_cannon: { vRef: 275, id: 'c2_medium_cannon', type: 'weapon', zone: 'any', name: 'C2 Medium Cannon', slots: 1, cost: 80, look: 'medium_cannon',
      impact: 560, aimTime: 20, aimVariation: 0.25, cooldown: 50, preferredRange: 350, maxRange: 750, preferredVisibility: 8700, visibilityIncrease: 0.40, shotEnergy: 400, energyUpkeep: 0.2, speedBase: 200, speedMin: 150, speedMax: 350,
      missRays: 19, missSpread: 8, kOverride: 0, kMax: 0 },
    c2_large_cannon: { vRef: 275, id: 'c2_large_cannon', type: 'weapon', zone: 'any', name: 'C2 Large Cannon', slots: 1, cost: 120, look: 'medium_cannon',
      impact: 1100, aimTime: 25, aimVariation: 0.25, cooldown: 90, preferredRange: 500, maxRange: 900, preferredVisibility: 10000, visibilityIncrease: 0.60, shotEnergy: 900, energyUpkeep: 0.2, speedBase: 200, speedMin: 150, speedMax: 350,
      missRays: 19, missSpread: 8, kOverride: 0, kMax: 0 }
  };

  const shields = {
    // D9. The strength values 40 and 250 are build defaults: the owner has not confirmed them.
    c1_shield: { id: 'c1_shield', type: 'shield', zone: 'interior', name: 'C1 Shield', slots: 2, cost: 40, strength: 40, integrity: 120, energyUpkeep: 0.15, regenEnergy: 0.1 },
    c2_shield: { id: 'c2_shield', type: 'shield', zone: 'interior', name: 'C2 Shield', slots: 5, cost: 300, strength: 250, integrity: 600, energyUpkeep: 0.1, regenEnergy: 0.1 }
  };

  // Reactors and batteries (D9), interior only. energyMax adds capacity, generation is energy per second.
  const module = (id, name, slots, cost, energyMax, generation) => ({ id, type: 'module', zone: 'interior', name, slots, cost, energyMax, generation });
  const modules = {
    c1_reactor: module('c1_reactor', 'C1 Reactor', 1, 20, 5, 0.35),
    c1_battery: module('c1_battery', 'C1 Battery', 1, 20, 100, 0),
    c2_reactor: module('c2_reactor', 'C2 Reactor', 4, 800, 10, 4),
    c2_battery: module('c2_battery', 'C2 Battery', 3, 40, 600, 0)
  };
  // Devices take slots like weapons. The converter moves transferRate energy per second to an ally within range, after aimTime seconds.
  const devices = {
    energy_converter: { id: 'energy_converter', type: 'device', kind: 'converter', zone: 'any', name: 'Energy Converter', slots: 2, cost: 40, transferRate: 10, range: 130, aimTime: 20 }
  };

  const rules = {
    budget: 1000,
    matchBudget: { min: 100, max: 5000, step: 100 },   // limits for the Match Configuration screen (spec 3.3); step is only the spinner increment
    maxFleet: 10,
    // Energy (spec 8.11): how long a craft that cannot pay its upkeep stays offline, how long switching a part takes, how often upkeep is paid, how long shots are remembered
    energy: { offlineSeconds: 30, powerSwitchSeconds: 10, upkeepPeriod: 1, shotLogSeconds: 30 },

    // 8.8.2 visibility penalty: every shot adds its own stack (they compound); each stack is full for 10 s,
    // then fades linearly to nothing over the next 20 s
    visibilityDebuff: { hold: 10, decay: 20 },

    // 8.9 shields
    shield: {
      base: 10, slope: 100,
      stackPenalty: 0.2,                        // no shield limit; every switched-on shield beyond the first takes this much off the stats of every shield (0 from 6 on)
      degradation: [0, 30, 60, 90],             // by previous successful deflections (3 or more = 90)
      minPercent: 5, maxPercent: 95,
      distancePenaltyMax: 30, distancePenaltyRangeFrac: 0.75,
      deflectLossFactor: 0.25, penetrateLossFactor: 0.5,
      regenDelay: 30, regenRate: 1
    },

    // 8.10.4 hull outcome chances for a HULL hit, in percent, by impact ratio = weapon impact / hull integrity.
    // Hull integrity is static (8.10.2): it is only used for this ratio and never reduced by hits.
    // Between two rows every chance changes in a straight line; above the last row the last row applies. Each row adds up to 100.
    hullOutcome: [
      { ratio: 0, damaged: 100, disabled: 0, destroyed: 0 },
      { ratio: 1.1, damaged: 70, disabled: 20, destroyed: 10 },      // Firefly hit by a Small Cannon (110 / 100)
      { ratio: 2.4, damaged: 45, disabled: 30, destroyed: 25 },      // Firefly hit by a Medium Cannon (240 / 100)
      { ratio: 4, damaged: 20, disabled: 35, destroyed: 45 }         // placeholder for future weapons: no current weapon and hull reach it
    ],

    // 8.10.10 overpenetration: a shot that reaches the hull with impact / hull integrity ABOVE this passes through the craft and flies on; at or below it, it stops inside.
    // It decides where the shot ends up, not the damage (the outcome table above does that).
    overpenetrationRatio: 0.12,

    // 8.10.8: what a hit on each part of a craft's composition does. A part with no row here is an error (rules.componentOutcome throws).
    //   table:  one outcome roll on rules.hullOutcome (impact ratio), outcomes damaged / disabled / destroyed
    //   always: a fixed outcome, no roll
    componentOutcomes: {
      hull: { kind: 'table' },
      reactor: { kind: 'always', outcome: 'reactor_bloom' }
    },

    // Reactor Bloom timing (rules.reactorBloom = { fuse, active }) is not written here: it follows from the three phase times in view.bloom (see bloomRule below).

    // 8.10.9 danger zones of every explosion (a craft destroyed by a hull hit, or the end of a Reactor Bloom). The radii belong to the exploding
    // craft's hull (hulls.*.dangerZone). Small zone: ordinary explosion = Damaged, Reactor Bloom = removed. Large zone: the debuffs.
    dangerZones: {
      visibilityIncrease: 0.50, visibilityDuration: 15,
      aimIncrease: 0.25, aimDuration: 10
    },

    // 9.4 / 9.5 environments (simple multipliers on a craft's visibility, kept here). A craft is "inside" an area while its centre is within the circle
    // (distance <= r). Every area the craft is inside gives one multiplier and they stack by multiplication (spec 9.7). A multiplier below 1 is cover: the hit chance is
    // capped by visibility / preferredVisibility, so less visibility means fewer hits. Areas never block movement, aim or shots.
    //   asteroids.visibility  fixed multiplier of an asteroid field
    //   gas.maxReduction      a gas cloud with intensity i (0..1, per area, default 1) gives 1 - i x maxReduction
    // Rocks removed by a Reactor Bloom change the look only: the logical area keeps its multiplier (the spec removes no area).
    environment: {
      asteroids: { visibility: 0.75 },
      gas: { maxReduction: 0.5 }
    },

    // 9.2 movement
    movement: {
      jumpSpeed: 2500,                          // map units per second
      accel: 1.67,                              // one constant acceleration for every hull, map units per second squared
      turnTime: 12,                              // seconds for a 180 degree turn of a hull that names none
      turnSpeedFrac: 0.5                        // while turning, a craft slows to this share of its hull's speed
    },

    // Projectiles. Each weapon has speedBase / speedMin / speedMax (map units per second). A shot that would fly for less than minFlight seconds
    // at its base speed is slowed (not below speedMin); one that would fly for more than maxFlight is sped up (not above speedMax). A shot that misses ends at a random point
    // between min and max map units from where the target was when the shot was fired.
    // hugeMiss: a shot at a craft that is jumping (9.2) always misses by a lot; no hit roll is made, only the offset (this range) is drawn.
    projectile: { minFlight: 0.6, maxFlight: 3.5, miss: { min: 40, max: 120 }, hugeMiss: { min: 300, max: 700 } },

    // Simulation clock. The simulation advances in fixed ticks; the view asks the clock how many to run each frame.
    sim: {
      tick: 0.1,                                // seconds of simulated time per step
      timeScales: [0.5, 1, 2, 5],               // simulated seconds per real second the player can pick (the top speed is 5x)
      defaultScale: 1,
      maxStepsPerFrame: 40,                     // a slow frame never runs more than this many ticks (the rest is dropped, so there is no spiral)
      maxFrameSeconds: 0.25                     // a real frame longer than this (a sleeping tab, say) counts as this long
    }
  };

  // Who the player faces (spec 3.3). Each entry becomes one extra player in the match; more local players can be added later.
  const opponents = {
    human: { id: 'human', kind: 'human', label: 'Player 2', name: 'Player 2', hint: 'A second person on this device. You take turns building and deploying.' },
    ai: { id: 'ai', kind: 'ai', label: 'AI opponent', name: 'AI opponent', hint: 'The computer builds and deploys its own fleet.' }
  };

  // Team (main) colours for up to four local players (markers also differ in shape by hull).
  const teamColors = ['#4fb8ff', '#26d99c', '#ffa63d', '#c58bff'];
  // Every team has four colours: main, offset1, offset2, secondary. The last three are derived from the main one by the hue, saturation
  // and lightness differences between these four reference colours (view/fxMath.js teamPalette).
  const teamShades = { main: '#26d99c', offset1: '#46b99c', offset2: '#07f88f', secondary: '#15ea54' };

  // Battlefield view, all visual. Lengths in map units, sizes in screen pixels.
  // Visual settings. Taken from the reference arena (scaling_arena_v12), which has authority over the earlier look.
  const view = {
    // Ship classes of the reference: bounding diameters in map units, names, and the default cuboid count of each class.
    classes: { od: [6, 11.2, 20.8, 38.7, 72], names: ['Corvette', 'Frigate', 'Cruiser', 'Battleship', 'Dreadnought'], defaultN: [6, 9, 13, 18, 26] },
    hover: 2,                                                         // ships float this far above the map plane
    ringDrop: 22,                                                     // ship circles lie this far under the plane the ships are on
    // Performance budget (js/view/perf.js). The battle screen asks for 45 frames a second (30 on a touch screen). When the measured average frame interval
    // stays above `slowFactor` times the wanted one for a whole window, the quality drops one level (never up again by itself: that would flicker); a level lowers the
    // drawing resolution (a ceiling on the pixel ratio), the share of the particle pools that may be used, and switches the lens distortion off from level 2.
    perf: {
      warmupFrames: 90,                                               // frames ignored at the start and after a change (shader compiles, resizing)
      windowFrames: 90,                                               // frames averaged for one decision
      slowFactor: 1.6, spikeMs: 250,                                  // an interval longer than spikeMs (tab switch, a pause in the browser) is not counted
      levels: [
        { name: 'High',    pixelRatio: 1.5,  fx: 1,    lens: true },
        { name: 'Medium',  pixelRatio: 1,    fx: 0.6,  lens: true },
        { name: 'Low',     pixelRatio: 0.75, fx: 0.35, lens: false },
        { name: 'Minimum', pixelRatio: 0.5,  fx: 0.2,  lens: false }
      ],
      touchFps: 30, desktopFps: 45                                    // frame rate cap a battle starts with (a coarse pointer = a phone or tablet)
    },
    camera: {
      near: 0.1, far: 60000, pixelRatioMax: 1.5,
      fov: { free: 45, tactical: 40, engage: 45 },                    // degrees, per view
      // tactical: the camera looks at a focus point from `dist` away at `tilt` degrees above the horizon (90 = straight down).
      // The reference limits dist to 3000 on an 8000 map; here the limit is large enough to see a whole map.
      tactical: { dist: 200, min: 20, max: 8000, tilt: 45 },
      presets: { top: { tilt: 90 }, angled: { tilt: 38 } },           // whole-map views (reference: from above / angled)
      fitMargin: 0.9,                                                 // a fitted map keeps its corners inside this share of the screen
      engageDefault: 'C',
      engage: {                                                       // engagement camera variants (reference ENG_VARS): pitch, yaw in degrees, focus bias towards the target
        A: { name: 'Tactical top', pitch: 60, yaw: 90, bias: 0.5 }, B: { name: 'Cinematic side', pitch: 18, yaw: 90, bias: 0.5 },
        C: { name: 'Three-quarter (sway)', pitch: 35, yaw: 55, bias: 0.55, sway: 1 }, D: { name: 'Shooter shoulder', pitch: 25, yaw: 0, bias: 0.65 },
        E: { name: 'Impact flank', pitch: 30, yaw: 155, bias: 0.8, dm: 0.7 }
      },
      dragSpeed: 0.005, wheelSensitivity: 0.001, keyZoom: 1.25, slide: 0.8,   // radians per pixel; zoom per wheel unit; zoom per key press; slide speed in distances per second
      padding: 0.15                                                   // how far past the map edge the focus may go, as a share of the map size
    },
    light: { ambient: [0x8a9bb8, 0.65], sun: [0xffffff, 0.9], sunAt: [6, 10, 8] },
    floor: 0x0b111c, border: 0x8caae0,
    // grid off: a border line is drawn, this faint, only while a craft or the camera is this close to it (map units)
    borderOff: { opacity: 0.5, craft: 100, camera: 250 },
    // grids: spacing, colour, opacity, and the camera heights between which the grid fades out completely (null = never)
    grids: [{ step: 1000, color: 0x7896c8, opacity: 0.4, fade: null }, { step: 100, color: 0x7896c8, opacity: 0.2, fade: [2500, 6000] }, { step: 10, color: 0x7896c8, opacity: 0.12, fade: [150, 700] }],
    // light line sweeping head to tail over every hull (reference HL; minPx / bloomMinPx keep it visible on small craft)
    highlight: { on: true, interval: 12.5, dur: 3.8, width: 0.1, trail: 0.5, strength: 0.75, rim: 1, color: '#ffffff', minPx: 3, bloom: 0.65, bloomSize: 0.5, bloomMinPx: 23, xray: 0.45, xrayLine: 1 },
    // effect scale (reference KCFG, v12): every effect is scaled by ITS OWN distance to the camera: k = clamp((d / ref) ^ power, min, max).
    // Effects (flashes, halos, projectile cores, ribbons, impacts) use ref / power / min / max; particles and smoke use refP / powerP / minP / maxP.
    kappa: { auto: true, fixed: 1, ref: 100, power: 0.7, min: 0.8, max: 6, refP: 41.76, powerP: 0.4425, minP: 2, maxP: 3, minDist: 5 },
    // Weapon looks, from the reference arena's projectile settings: Small Cannon = reference "Cannon 1" (C1), Medium Cannon = reference "Cannon 2" (C2).
    // Visual values only: speed, cooldown, hit chance, range are NOT here (the simulation decides them; miss rays and K limits are on each weapon). `power` is the
    // reference's projectile strength for the shield reactions; vRef = the reference's shot speed, used only to pace the launch smoke; everything else is described in the reference.
    weaponFx: {
      small_cannon: {
      vRef: 275, coreRadius: 0.1, coreLen: 0.9, haloSize: 3, haloOffset: 0.5, haloOpacity: 0.6, muzzle: 1, ribTail: 0.1, ribWidth: 0.9, ribTaper: 0.5, ribOpacity: 0.35,
      ribCurve: 1.2, ribL: 10, ribFade: 5, contactCount: 26, contactSize: 4.8, contactForce: 1.5, contactSpread: 0.9, contactLift: 0.35, contactDrag: 1.2,
      contactLife: 1.35, contactFlash: 1.2, b1Count: 70, b1Spread: 12, b1Speed: 8.8, b1Life: 2.76, b1Size: 0.4, b1Bright: 0.9, b2Count: 30, b2Spread: 28, b2Speed: 28,
      b2Life: 1.2, b2Size: 0.4, b2Bright: 1.2, exitRate: 18, exitDur: 4, exitSmokeSize: 3.6, exitLife: 2.5, exitOpacity: 0.35, exitDrag: 0.9, exitLift: 0.3, dmgSize: 1.08,
      heatSize: 1.44, heatTime: 16, exitFlash: 4, core: "#e4f0ff", halo: "#4d9dff", tint: "#b7c8fb", b2: "#cfe4ff", heat: "#ff0000", lnCount: 0, lnSpread: 6, lnDist: 80,
      lnFade: 3, lnSize: 0.35, lnBright: 1.2, lnColor: "#ff2a1a", lnFlash: 4.4, lnFlashColor: "#471c9c", lnSmokeCount: 75, lnSmokeSpread: 7, lnSmokeSize: 2,
      lnSmokeFade: 5, lnSmokeOpacity: 0.45, lnSmokeDist: 18, lnRandDist: 0.15, lnSmokeRandDist: 0.75, lnSpeed: 1, lnRandSpeed: 0.2, lnRandSize: 0.3, lnRandLife: 0.3,
      lnRandPos: 0.1, lnFlashSize: 41, lnFlashTime: 0.25, lnFlashCurve: 1.5, lnFlashOffset: 0.8, lnFlashDisc: 7.6, lnSmokeSpeed: 1.09, lnSmokeGrow: 2.25,
      lnSmokeRandSpeed: 0.55, lnSmokeRandSize: 0.9, lnSmokeRandLife: 0.7, lnSmokeRandPos: 0.2, power: 2.3, lnType: "target", lnGlow: 0, lnGlowOp: 0.35, lnStartOp: 1,
      lnRise: 0, lnFlicker: 0, lnFlickerAmt: 0.5, lnSizeEnd: 0.6, l2Count: 0, l2Spread: 6, l2Dist: 80, l2Speed: 1, l2Fade: 3, l2Size: 0.35, l2Bright: 1.2,
      l2Color: "#ff2a1a", l2RandSpeed: 0.2, l2RandDist: 0.15, l2RandSize: 0.3, l2RandLife: 0.3, l2RandPos: 0.1, l2Type: "target", l2Glow: 0, l2GlowOp: 0.35, l2StartOp: 1,
      l2Rise: 0, l2Flicker: 0, l2FlickerAmt: 0.5, l2SizeEnd: 0.6, lnSmokeDur: 0, lnSmokeDelay: 0, lnSmokeSpreadType: "target", plLight: 1, plRadius: 15,
      plColor: "#4d9dff", plFlicker: 0.15, plFlickerRate: 12, ctFlash: 0, ctFlashSize: 11, ctFlashTime: 0.66, ctFlashCurve: 1.5, ctFlashOffset: 0.8, ctFlashDisc: 5.22,
      ctFlashColor: "#ffffff", lnVT: 0, lnHold: 0, lnAcc: 0, lnCap: 0, l2VT: 0, l2Hold: 0, l2Acc: 0, l2Cap: 0, lnSmokeColor: "#aab0b8",
      lnSmokeColor2: "#6c717a", lnSmokeVT: 0, lnSmokeHold: 0, lnSmokeAcc: 0, lnSmokeCap: 0, contactVT: 0, contactHold: 0, contactAcc: 0, contactCap: 0, contactDist: 0,
      exitVT: 0, exitHold: 0, exitAcc: 0, exitCap: 0, exitDist: 0, exitSpeed: 1, lnSmokeColRand: 0, contactColor: "#959ba5", contactColRand: 0, exitColor: "#9aa0a8",
      exitColRand: 0
    },
      medium_cannon: {
      vRef: 275, coreRadius: 0.1, coreLen: 0.9, haloSize: 4, haloOffset: 0.5, haloOpacity: 0.75, muzzle: 1, ribTail: 0.1, ribWidth: 0.9, ribTaper: 0.5, ribOpacity: 0.35,
      ribCurve: 1.2, ribL: 10, ribFade: 6, contactCount: 26, contactSize: 4.8, contactForce: 1.5, contactSpread: 0.9, contactLift: 0.35, contactDrag: 1.2,
      contactLife: 1.35, contactFlash: 1.2, b1Count: 70, b1Spread: 12, b1Speed: 8.8, b1Life: 7.6, b1Size: 0.4, b1Bright: 0.9, b2Count: 30, b2Spread: 14, b2Speed: 22.2,
      b2Life: 2.9, b2Size: 0.4, b2Bright: 1.2, exitRate: 24, exitDur: 8, exitSmokeSize: 2.05, exitLife: 10, exitOpacity: 0.65, exitDrag: 0, exitLift: 0.05, dmgSize: 1.08,
      heatSize: 1.44, heatTime: 16, exitFlash: 4, core: "#ffffff", halo: "#94ff30", tint: "#ffff00", b2: "#cfe4ff", heat: "#ff0000", lnCount: 0, lnSpread: 6, lnDist: 80,
      lnFade: 3, lnSize: 0.35, lnBright: 1.2, lnColor: "#ff2a1a", lnFlash: 2.8, lnFlashColor: "#ffffff", lnSmokeCount: 78, lnSmokeSpread: 25, lnSmokeSize: 6.15,
      lnSmokeFade: 5, lnSmokeOpacity: 0.1, lnSmokeDist: 20, lnRandDist: 0.15, lnSmokeRandDist: 0.7, lnSpeed: 1, lnRandSpeed: 0.2, lnRandSize: 0.3, lnRandLife: 0.3,
      lnRandPos: 0.1, lnFlashSize: 11, lnFlashTime: 0.66, lnFlashCurve: 1.5, lnFlashOffset: 0.8, lnFlashDisc: 5.22, lnSmokeSpeed: 0.4, lnSmokeGrow: 1.33,
      lnSmokeRandSpeed: 0.5, lnSmokeRandSize: 0.2, lnSmokeRandLife: 0.05, lnSmokeRandPos: 0.2, power: 2.3, lnType: "target", lnGlow: 0, lnGlowOp: 0.35, lnStartOp: 1,
      lnRise: 0, lnFlicker: 0, lnFlickerAmt: 0.5, lnSizeEnd: 0.6, l2Count: 0, l2Spread: 6, l2Dist: 80, l2Speed: 1, l2Fade: 3, l2Size: 0.35, l2Bright: 1.2,
      l2Color: "#ff2a1a", l2RandSpeed: 0.2, l2RandDist: 0.15, l2RandSize: 0.3, l2RandLife: 0.3, l2RandPos: 0.1, l2Type: "target", l2Glow: 0, l2GlowOp: 0.35, l2StartOp: 1,
      l2Rise: 0, l2Flicker: 0, l2FlickerAmt: 0.5, l2SizeEnd: 0.6, lnSmokeDur: 0, lnSmokeDelay: 0, lnSmokeSpreadType: "target", plLight: 1, plRadius: 15,
      plColor: "#4d9dff", plFlicker: 0.15, plFlickerRate: 12, ctFlash: 0, ctFlashSize: 11, ctFlashTime: 0.66, ctFlashCurve: 1.5, ctFlashOffset: 0.8, ctFlashDisc: 5.22,
      ctFlashColor: "#ffffff", lnVT: 0, lnHold: 0, lnAcc: 0, lnCap: 0, l2VT: 0, l2Hold: 0, l2Acc: 0, l2Cap: 0, lnSmokeColor: "#ffffff",
      lnSmokeColor2: "#8c8c8c", lnSmokeVT: 0.066, lnSmokeHold: 0, lnSmokeAcc: 0, lnSmokeCap: 0, contactVT: 0, contactHold: 0, contactAcc: 0, contactCap: 0, contactDist: 0,
      exitVT: 0, exitHold: 0, exitAcc: 0, exitCap: 0, exitDist: 0, exitSpeed: 1, lnSmokeColRand: 0, contactColor: "#959ba5", contactColRand: 0, exitColor: "#9aa0a8",
      exitColRand: 0
    }
    },
    // Smoke look (reference SMOKE_FX), used by every smoke puff: scale = size multiplier of every smoke emitter (puff sizes and distances); puffSize = a further multiplier of the puff size alone; opacity = multiplier of every smoke puff's opacity; life = lifetime multiplier; noise = ragged edges and holes that erode with age; rot = random angle and spin (rad/s);
    // warp = flow inside a puff (needs noise); vortex = swirling motion (strength in puff sizes per second); dense = more, smaller puffs; tone = thick parts darker, thin parts
    // lighter; curve = fade-in time (s), fade-out and growth curves.
    smoke: {
      scale: 1.6,
      puffSize: 3.3,
      opacity: 0.6,
      life: 2,
      noise: { on: true, scale: 8, amount: 1, hard: 0, erode: 0.65, octaves: 2 },
      rot: { on: true, spin: 0.6 },
      warp: { on: true, amount: 0.15, scale: 0.4, flow: 1.95 },
      vortex: { on: true, strength: 0.05, scale: 3.5, speed: 2.6 },
      dense: { on: true, split: 1.5, size: 0.85, opacity: 0.8, scatter: 0.2 },
      tone: { on: true, amount: 0.3, color: '#252728', thin: 0.05 },
      curve: { on: true, fadeIn: 0.01, fade: 0.3, grow: 1.4 }
    },
    // Shield look (reference SH): colour, breathing, the ring reactions (ringNone / ringFull / ringMid / ringPen), flashes, particles, and the radius by craft size.
    shield: {
      on: true, color: "#4da6ff", opacity: 0.075, pulse: 0.65, pulseTime: 10, strong: 2.5, hitDrop: 0.5, recover: 15, wave: 3, waveTime: 1.4, ringNone: 1.1, ringFull: 2.5,
      ringMid: 0.6667, ringPen: 0.75, ringOpacity: 0.5, flashColor: "#3d8bff", flashSize: 1.6, flashTime: 1.7, flashBright: 2.5, ppDrift: 0.3, ppDrag: 0.25,
      rpColor: "#c9fe67", rpCount: 8, rpSize: 2.6, rpLife: 6, rpHalo: 2.3, rpHaloOp: 0.35, rpFlicker: 0.7, rpFlickerAmt: 0.6, pCount: 20, pSize: 1.25, pSpeed: 4,
      pLife: 5.1, pColor: "#5aa8ff", ppColor: "#eeff00", ppLife: 10, pf1Time: 0.77, pf1Curve: 0.9, pf1Offset: -0.1, pf1Disc: 0.6, pf1Color: "#46ff5a", pf1Delay: 0,
      pf1RandDelay: 0.03, pf1RandSize: 0.25, pf1RandTime: 0.2, pf1RandPos: 0.3, pf2Time: 0.5, pf2Curve: 1.5, pf2Offset: 0.6, pf2Disc: 1.25, pf2Color: "#ffffff",
      pf2Delay: 0.08, pf2RandDelay: 0.1, pf2RandSize: 0.55, pf2RandTime: 0.2, pf2RandPos: 0.35, pf3Time: 1.7, pf3Curve: 3.2, pf3Offset: 0.3, pf3Disc: 0.85,
      pf3Color: "#ffff00", pf3Delay: 0.26, pf3RandDelay: 0.22, pf3RandSize: 0.25, pf3RandTime: 0.2, pf3RandPos: 0.2, scaleOn: true, scaleRef: 10, scaleMin: 0.1,
      ppCount: 12, radSmallSize: 5, radSmallMul: 4, radMidSize: 20, radMidMul: 2, radBigSize: 50, radBigMul: 1, ppSize: 0.7
    },
    // Destruction and damage looks, from the reference arena's destruction settings (DSPEC) and Reactor Bloom settings (RSPEC) at their defaults.
    // Visual only: which craft is destroyed, damaged, removed or burning, and when, is decided by the simulation; the zone radii come from the CraftExploded event.
    // Lengths of the reference are for a craft of radius refShip and scale with each craft's own radius.
    destruction: {
      // The blast starts from one base size for every craft (size x refShip = refRadius, as in the reference), whatever its class or model size.
      // explosionScale x the hull's explosionScaling scales every destruction and Reactor Bloom explosion of a craft (fireball, flash, rings, distortion, thrown pieces, the bloom ball
      // and its blue blast) and nothing else: the danger zones (rules.dangerZones, hull dangerZone) are simulation data and stay as they are. 1 = the reference look.
      explosionScale: 1,
      refRadius: 4.88, refShip: 3.05, refSpeed: 2,
      size: 1.6, light: 1, kappaFloor: 2.4,                           // blast radius = max(size x refShip, kappaFloor x kappa at the blast): the floor keeps a blast readable from far away
      lens: [                                                         // distortion spheres: the main one at the centre, two more at random points of the main cuboid (offset x half size)
        { on: true, offset: 0, radius: 1.5, strength: 0.8, time: 1.2, delay: 0 },
        { on: true, offset: 1.5, radius: 1, strength: 1.1, time: 1, delay: 0.1 },
        { on: true, offset: 2, radius: 1.5, strength: 1.5, time: 1.1, delay: 0.2 }
      ],
      rings: [                                                        // 1 faces the screen (off), 2 lies flat on the battle plane
        { on: false, size: 3.6, time: 0.9, delay: 0, width: 0.1, bright: 1.3, color: '#ffe6b8' },
        { on: true, size: 10.1, time: 0.65, delay: 0, width: 0.05, bright: 0.35, color: '#ff9a50' }
      ],
      wreck: { spread: 1.6, heat: 1.7, halo: 2.5, cool: 15, resting: 0.3, extra: 1.2 },
      flyers: { on: true, count: 4, countRand: 6, speed: 1.6, speedRand: 10, stop: 3, stopRand: 5.5, size: 0.03, sizeRand: 7, trail: 3, trailWidth: 0.64 },
      // The real danger zones (radii from the event, not the reference's): a flat ring runs out to each radius so the player can see how far a blast reaches.
      zoneRings: { small: { time: 0.9, width: 0.035, bright: 0.55 }, large: { time: 1.6, width: 0.02, bright: 0.22 }, color: '#ff9a50' },
      // Damage ray (orange, and the blue one of a Reactor Bloom): one size on every hull, in map units at effect scale K = 1. The default is the Bastion's ray.
      damageRay: { entryLength: 8.04, entryWidth: 1.12, exitLength: 19.28, exitWidth: 1.45, entryGlow: 1.61, exitGlow: 1.61 },
      holeGlow: '#ff8a2a', hullSmoke: { colRand: 0.3, speed: 1, rate: 6 }, maxDecals: 40, maxHoles: 12, zoneRays: 4
    },
    // Reactor Bloom. The three times (seconds) are the real timing, in the simulation too: bloomTime the craft is still a craft (moves, fires, can be shot at), then
    // the reactor consumes it and it is eliminated; consumeTime its hull turns into a ball of light; chargeTime the ball charges, then explodes. The rest is looks.
    bloom: {
      color: '#7fd8ff', rayFade: 3, start: 0.2, bloomTime: 25, consumeTime: 11, chargeTime: 4,
      glowBright: 2.6, flicker: 0.2, light: 5.8,
      hullGone: 1, ballSize: 1.69, ballGrow: 1.75, haloBright: 1.95, inRate: 120,
      blastRadius: 24, lensRadius: 1.5, lensTime: 2.2, ringRadius: 3.1, blastTime: 8, fadeTime: 12,
      disFade: 5, disEdge: 2.2, disCells: 8, disPieces: 1, disDust: 1, disSpeed: 0.35, disGlow: 3.5, disGlowShare: 0.18, disDustColRand: 0.3
    },
    // Environments (looks only; the visibility numbers are rules.environment). Reference ideas: scaling_arena_v12.html asteroid fields and gas clouds.
    //   gas: puffs drift along ONE shared wind (windDir degrees counter-clockwise from +x on the map, windSpeed map units per second), fade in at the upwind edge, fade out
    //        before the far edge and are re-launched upwind. opacity x area intensity. veil = share of puffs drawn above the craft level, in front of the ships.
    environment: {
      gas: { windDir: 40, windSpeed: 6, opacity: 0.2, veil: 0.25, sizeMin: 0.35, sizeMax: 0.6, countMul: 1.6, color: '#8fd9cc' }
    },
    // Asteroid fields, looks only (js/view/asteroids.js).
    //   density = asteroids per square unit of a field whose map gives no count. Heights are asteroid centres above the map plate.
    asteroids: {
      density: 560 / (Math.PI * 380 * 380), h0: -25, h1: 131, bigHigh: 1, iceShare: 0.2, highPct: 2, highMin: 25, highMax: 100, holeCap: 1,
      classes: [{ key: 'S', min: 2, max: 4, share: 50 }, { key: 'M', min: 4, max: 7, share: 30 }, { key: 'L', min: 7, max: 11, share: 15 }, { key: 'X', min: 11, max: 16, share: 5 }],
      light: { sunColor: '#e5f6ff', sunInt: 3, azimuth: 150, elevation: 8, ambColor: '#5685d2', ambInt: 0.1 },
      rock: { colorA: '#787e82', colorB: '#383d42', bright: 0.5, roughness: 0.3 },
      ice: { bright: 0.7, glow: 0.16, reflect: 1 },
      heat: { glow: '#ff6a10', flash: '#ffd84a', haloLo: '#b01204', haloHi: '#ff2a0a', shot: { peak: 1.6, rise: 0.12, fade: 40 }, blast: { peak: 1.8, rise: 0.4, fade: 40 } },
      push: { speedMul: 7.5, maxMul: 10, delay: 3, rate: 0.35, minSpd: 0.3, side: 40, climb: 35 },
      blast: { speed: 0.4, edge: 0.3, time: 15 }
    },
    beacon: 0.035, labelScale: [0.2, 0.03],                           // ring size and label size, as a share of the screen height
    axisLabels: 1000
  };

  // Deployment (spec 3.5). Positions move in these steps (map units); the placeholder fleet is used when STS.ai is not loaded.
  const deploy = {
    nudgeSteps: [1, 10, 50, 100], defaultStep: 10,
    previewHulls: ['firefly', 'firefly', 'raptor'],   // battlefield preview: the sample fleet repeats this list
    aiPlaceholder: {
      maxCount: 5,                                                   // the placeholder fleet is cut short when the budget runs out
      craft: [
        { hull: 'firefly', equipment: ['c1_cannon', 'c1_shield'] },
        { hull: 'raptor', equipment: ['c1_cannon', 'c1_shield'] },
        { hull: 'firefly', equipment: ['c1_cannon', 'c1_shield'] },
        { hull: 'firefly', equipment: ['c1_cannon', 'c1_shield'] },
        { hull: 'firefly', equipment: ['c1_cannon', 'c1_shield'] }
      ]
    },
    // The AI opponent (js/sim/ai.js). Behaviour of the fleet builder and the auto-deployment; not game balance (prices and stats live in hulls / weapons / shields).
    ai: {
      idPrefix: 'ai',                                                // craft ids "ai1", "ai2", ...
      hullWeights: { firefly: 1, raptor: 1, bastion: 1 },                          // relative chance of each hull for the next craft (a hull missing here counts 1)
      countShare: [0.3, 1],                                          // the fleet aims at this share of the most craft the budget could pay for (lowest, highest)
      shieldChance: 0.7,                                             // chance a new craft takes a shield after its first weapon
      extraWeaponChance: 0.6,                                        // chance that each slot still free takes another weapon
      spendTarget: 0.9,                                              // share of the budget the AI tries to spend (equipment is added to its craft, then more craft are bought)
      deployJitter: 0.25,                                            // how far a craft may leave its grid point in the deployment zone, as a share of the grid spacing
      // roles: the most expensive craft and extraRoleShare of the fleet more draw a role by weight; the others get restRole
      roleWeights: { frontline: 3, skirmisher: 2, scout: 1, combatDetachment: 1, combatScreening: 1, supplyGenerator: 0.5, supplyDelivery: 0.5 },
      extraRoleShare: 1 / 3,
      restRole: 'frontline'
    }
  };

  const equipment = Object.assign({}, weapons, shields, modules, devices);   // one lookup by id

  // Loadouts of the energy budget sheet (tools/balance.js budget). Reporting only, not game balance.
  const sheetLoadouts = [
    { hull: 'firefly', equipment: ['c1_cannon', 'c1_shield'] },
    { hull: 'firefly', equipment: ['c1_cannon', 'c1_shield', 'c1_reactor', 'c1_battery'] },
    { hull: 'firefly', equipment: ['c1_cannon', 'c1_cannon', 'c1_shield', 'c1_reactor', 'c1_battery'] },
    { hull: 'firefly', equipment: ['c2_medium_cannon', 'c1_shield', 'c1_reactor', 'c1_battery'] },
    { hull: 'raptor', equipment: ['c1_cannon', 'c1_cannon', 'c1_cannon', 'c1_cannon', 'c1_shield', 'c1_reactor', 'c1_battery'] },
    { hull: 'raptor', equipment: ['c2_medium_cannon', 'c2_reactor', 'c1_battery'] },
    { hull: 'raptor', equipment: ['c2_large_cannon', 'c2_battery', 'c1_reactor', 'c1_battery'] },
    { hull: 'bastion', equipment: ['c1_cannon', 'c1_cannon', 'c1_shield', 'c1_shield', 'c1_reactor', 'c1_reactor', 'c1_battery', 'c1_battery'] },
    { hull: 'bastion', equipment: ['c2_small_cannon', 'c2_small_cannon', 'c2_small_cannon', 'c2_small_cannon', 'c2_reactor', 'c2_battery', 'c1_reactor'] },
    { hull: 'bastion', equipment: ['c2_large_cannon', 'c2_large_cannon', 'c2_reactor', 'c2_battery'] }
  ];

  // the simulation's bloom timing: consumed after bloomTime, exploding when all three phases are over (balance.js runs this again for a balance file)
  STS.bloomRule = b => ({ fuse: b.bloomTime + b.consumeTime + b.chargeTime, active: b.bloomTime });
  rules.reactorBloom = STS.bloomRule(view.bloom);
  STS.data = freeze({ sheetLoadouts, hulls, weapons, shields, modules, devices, equipment, rules, opponents, teamColors, teamShades, view, deploy });
})(typeof globalThis !== 'undefined' ? globalThis : window);
