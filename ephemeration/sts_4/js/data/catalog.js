/* Game data (spec sections 4, 5, 8, 9, 12). Pure data: no DOM, no three.js, no logic.
   Change numbers here, never inside the rules. Everything is deep-frozen. */
(function (root) {
  'use strict';
  const STS = root.STS = root.STS || {};
  const freeze = o => { for (const v of Object.values(o)) if (v && typeof v === 'object') freeze(v); return Object.freeze(o); };

  const hulls = {
    firefly: {
      id: 'firefly', name: 'Firefly', slots: 2, cost: 100, integrity: 100, visibility: 1000,
      crossingTime: 300,                        // seconds to cross the map diagonal at direct speed
      jump: { rangeFrac: 0.20, prepTime: 45 }   // range as a share of the diagonal D; seconds of preparation
    },
    mole: {
      id: 'mole', name: 'Mole', slots: 4, cost: 200, integrity: 180, visibility: 1700,
      crossingTime: 600,
      jump: { rangeFrac: 0.40, prepTime: 120 }
    }
  };

  const weapons = {
    small_cannon: {
      id: 'small_cannon', type: 'weapon', name: 'Small Cannon', slots: 1, cost: 20,
      impact: 110, aimTime: 8, aimVariation: 0.25, cooldown: 3,
      preferredRange: 500, maxRange: 2000, preferredVisibility: 2000,
      visibilityIncrease: 0.20
    },
    medium_cannon: {
      id: 'medium_cannon', type: 'weapon', name: 'Medium Cannon', slots: 2, cost: 40,
      impact: 240, aimTime: 12, aimVariation: 0.25, cooldown: 6,
      preferredRange: 750, maxRange: 3000, preferredVisibility: 3400,
      visibilityIncrease: 0.40
    }
  };

  const shields = {
    small_shield: { id: 'small_shield', type: 'shield', name: 'Small Shield', slots: 1, cost: 20, strength: 110, integrity: 100 },
    medium_shield: { id: 'medium_shield', type: 'shield', name: 'Medium Shield', slots: 3, cost: 60, strength: 200, integrity: 180 }
  };

  const rules = {
    budget: 1000,
    matchBudget: { min: 100, max: 5000, step: 100 },   // limits for the Match Configuration screen (spec 3.3); step is only the spinner increment
    maxFleet: 10,
    maxShieldsPerCraft: 1,                      // default #5 in the plan: the spec does not say how several shields resolve
    thinkCycle: 15,                             // seconds
    commandLifetime: 180,                       // seconds

    effectiveImpactSpread: 0.10,                // 8.10.2: x Random(0.90, 1.10)

    // 8.5 distance accuracy and 8.4 firing limit
    distanceAccuracy: { fullFrac: 0.5, zeroFrac: 2, slope: 60, floor: 10 },

    // 8.8.2 visibility penalty: every shot adds its own stack (they compound); each stack is full for 10 s,
    // then fades linearly to nothing over the next 20 s
    visibilityDebuff: { hold: 10, decay: 20 },

    // 8.9 shields
    shield: {
      base: 10, slope: 100,
      degradation: [0, 30, 60, 90],             // by previous successful deflections (3 or more = 90)
      minPercent: 5, maxPercent: 95,
      distancePenaltyMax: 30, distancePenaltyRangeFrac: 0.75,
      deflectLossFactor: 0.25, penetrateLossFactor: 0.5,
      regenDelay: 30, regenRate: 1
    },

    // 8.10.5 hull outcomes, by impact ratio = effective impact / hull integrity before the hit.
    // CORRECTION: the old "Disassembled" band (above 1.25, up to 1.75) now gives Damaged.
    hull: { destroyedFrom: 1.0, destroyedTo: 1.25, formerDisassembledTo: 1.75 },

    reactorBloom: {
      // Demo wins on effects: its sequence is 8 s bloom + 4 s consumption + 1.5 s charge = 13.5 s (spec said 5 s).
      fuse: 13.5,
      radius: 300,
      visibilityIncrease: 0.50, visibilityDuration: 15,
      aimIncrease: 0.25, aimDuration: 10
    },

    // 9.2 movement
    movement: { jumpSpeedFrac: 0.5 }            // jump speed = 0.5 x map diagonal per second
  };

  // Behaviour options (spec section 7), used by the lobby, the AI and the behaviour layer.
  const behaviour = {
    targeting: ['random', 'closest', 'highest_hit_chance', 'respond_to_commands'],
    firing: ['fire_at_will', 'fire_at_hit_chance'],
    movement: ['random', 'charge', 'take_cover', 'respond_to_commands'],
    commands: ['none', 'highlight_target', 'highlight_cover', 'highlight_aggression'],

    // Defaults for a newly bought craft. fireThreshold is the X of "Fire at Hit Chance X", in percent.
    defaults: { targeting: 'closest', firing: 'fire_at_will', fireThreshold: 50, movement: 'charge', commands: 'none' },
    fireThreshold: { min: 1, max: 100 },

    // Lobby text (spec 7), one entry per option.
    labels: {
      targeting: { title: 'Targeting', options: {
        random: { label: 'Random', hint: 'Picks any enemy craft at random.' },
        closest: { label: 'Closest', hint: 'Prefers the nearest enemy craft.' },
        highest_hit_chance: { label: 'Highest hit chance', hint: 'Prefers the enemy it is most likely to hit right now.' },
        respond_to_commands: { label: 'Respond to commands', hint: 'Attacks targets that allies have highlighted. Stands idle when there are none.' }
      } },
      firing: { title: 'Firing criterion', options: {
        fire_at_will: { label: 'Fire at will', hint: 'Fires as soon as the target can be engaged.' },
        fire_at_hit_chance: { label: 'Fire at hit chance X', hint: 'Aims at the target, then waits until the hit chance reaches X.' }
      } },
      movement: { title: 'Movement', options: {
        random: { label: 'Random', hint: 'Heads for random destinations.' },
        charge: { label: 'Charge', hint: 'Moves toward its target to improve its hit chance.' },
        take_cover: { label: 'Take cover', hint: 'Prefers an available cover position.' },
        respond_to_commands: { label: 'Respond to commands', hint: 'Follows movement orders from allies. Stands idle when there are none.' }
      } },
      commands: { title: 'Commands', options: {
        none: { label: 'None', hint: 'Never gives commands to allies.' },
        highlight_target: { label: 'Highlight target', hint: 'Marks the enemy it chooses as a target for allies to focus on.' },
        highlight_cover: { label: 'Highlight cover', hint: 'Sends allies to the cover point closest to itself.' },
        highlight_aggression: { label: 'Highlight aggression', hint: 'Marks any enemy that targets it, for allies to focus on.' }
      } }
    }
  };

  // Who the player faces (spec 3.3). Each entry becomes one extra player in the match; more local players can be added later.
  const opponents = {
    human: { id: 'human', kind: 'human', label: 'Player 2', name: 'Player 2', hint: 'A second person on this device. You take turns building and deploying.' },
    ai: { id: 'ai', kind: 'ai', label: 'AI opponent', name: 'AI opponent', hint: 'The computer builds and deploys its own fleet.' }
  };

  const equipment = Object.assign({}, weapons, shields);   // one lookup by id

  STS.data = freeze({ hulls, weapons, shields, equipment, rules, behaviour, opponents });
})(typeof globalThis !== 'undefined' ? globalThis : window);
