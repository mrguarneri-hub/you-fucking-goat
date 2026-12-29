// ============================================================================
// YOU FUCKING GOAT! — Master Configuration & Data-Driven Level Definitions
// All tunable speeds, health, damage, Fastidio rates, waves, and boss scripts
// ============================================================================

window.GAME_CONFIG = {
  WIDTH: 960,
  HEIGHT: 540,
  FPS: 60,

  // Walkable 2.5D depth lane (matching the flat dirt & grass meadow lane in Pontida backgrounds)
  LANE: {
    MIN_Y: 348,
    MAX_Y: 508,
    DEPTH_HIT_TOLERANCE: 42
  },

  // Player tuning (forgiving for casual friends — 4-6 min full run)
  PLAYER: {
    MAX_HP: 120,
    LIVES: 3,
    SPEED_X: 255,
    SPEED_Y: 165,
    JUMP_VEL: -520,
    GRAVITY: 1320,
    INVULN_MS: 950,
    HIT_STOP_MS: 58,
    HEAL_PANINO: 42,

    // Bud Spencer slap combo & moves
    SLAP1_DMG: 12,
    SLAP2_DMG: 16,
    SLAP3_DMG: 26, // Colossal Mega Bud Spencer Slap!
    KICK_DMG: 18,
    JUMP_ATTACK_DMG: 20,
    THROW_DMG: 28,
    THROW_SPLASH_DMG: 18,
    COMBO_WINDOW_MS: 560,
    SLAP_RANGE_X: 88,
    KICK_RANGE_X: 98,
    GRAB_RANGE_X: 74
  },

  // "Fastidio" (Annoyance) Meter & "YOU FUCKING GOAT!" Shout Special
  FASTIDIO: {
    MAX: 100,
    GAIN_ON_HIT_LANDED: 6,
    GAIN_ON_DAMAGE_TAKEN: 16,
    GAIN_ON_ENEMY_TAUNT: 8,
    GAIN_PER_INTRO_LINE: 19,
    SHOUT_STUN_MS: 3800,
    SHOUT_DMG: 16,
    SHOUT_SLOWMO_MS: 550
  },

  // Score values
  SCORE: {
    SLAP_HIT: 50,
    PARRY_PROJECTILE: 150,
    MINION_GOAT: 350,
    DOLL_REFLECT: 400,
    PLUS_BAG_HIT: 600,
    CABLE_HIT: 500,
    BOSS_DEFEAT: 3000,
    LIFE_BONUS: 1000
  },

  // Minion Archetypes (generic caricatures, harmless Italian entry lines)
  MINIONS: {
    gazebista: {
      name: "Gazebista",
      hp: 40,
      speedX: 112,
      speedY: 82,
      attackRange: 300,
      preferredDist: 230,
      telegraphMs: 480,
      cooldownMs: 2250,
      damage: 9,
      projSpeed: 280,
      projTexture: "proj_flyer",
      parriable: true,
      entryLines: [
        "Firmi qui per il ponte!",
        "Un volantino? È gratis!",
        "Senza tessera non si passa!",
        "Prima il gazebo!"
      ]
    },
    paninaro: {
      name: "Paninaro",
      hp: 58,
      speedX: 92,
      speedY: 74,
      attackRange: 330,
      preferredDist: 245,
      telegraphMs: 520,
      cooldownMs: 2200,
      reloadMs: 1900, // Vulnerable reloading window after throwing 2 sausages!
      shotsBeforeReload: 2,
      damage: 14,
      projSpeed: 195, // Giant slow sausage
      projTexture: "proj_sausage",
      parriable: true,
      entryLines: [
        "Salamella calda o ceffoni!",
        "Con cipolla? Troppo tardi!",
        "Griglia rovente, scappa!",
        "Un panino volante per lei!"
      ]
    },
    alberto: {
      name: "Alberto da Giussano",
      hp: 68,
      speedX: 118,
      speedY: 86,
      attackRange: 250,
      preferredDist: 170,
      telegraphMs: 620, // Clear readable telegraph to sidestep & counter!
      chargeSpeed: 375,
      chargeDurationMs: 680,
      recoverMs: 1050,
      cooldownMs: 2100,
      damage: 16,
      entryLines: [
        "Per l'elmo di plastica!",
        "Spada in gommapiuma: CARICA!",
        "Da Giussano con furore!",
        "Tremate! È certificata CE!"
      ]
    }
  },

  // Boss Tuning ("Il Capitano del Ponte" — 3 Phases)
  BOSS: {
    NAME: "IL CAPITANO DEL PONTE",
    PHASE_HP: [110, 130, 120], // Total 360 HP across 3 distinct phases
    PHASE_LABELS: [
      'FASE 1: "120.000"',
      'FASE 2: "Si ripaga da solo"',
      'FASE 3: "Sotto controllo"'
    ],
    DOLL_DAMAGE_TO_BOSS: 28,
    PLUS_BAG_STUN_MS: 4200,
    CABLE_FALL_STUN_MS: 3800,
    WIND_DRIFT_SPEED: 138, // Horizontal push during Phase 3 gusts
    PHASE_LINES: {
      0: [
        "Centoventimila posti! Beccatene uno!",
        "Diciottomilanovecento? Era arrotondato!",
        "Unità lavorative annue, mica persone!",
        "Un altro modellino e ci siamo!"
      ],
      1: [
        "Si ripaga da solo! Pedaggio e fiducia!",
        "Pioggia di fondi! Tutti coriandoli!",
        "Ragazzi del gazebo, mano sul palco!",
        "Quel sacco col '+'? È contabilità creativa!"
      ],
      2: [
        "Un po' di brezza? È tipo un'amaca!",
        "Tutto sotto controllo! Giuro!",
        "Non toccate il cavo centrale!",
        "Oscilla solo per salutare i turisti!"
      ]
    }
  },

  // Comic hit words (NO blood, NO gore — Bud Spencer cartoon slapstick!)
  HIT_WORDS: ["SMACK!", "SBAAM!", "PATAPIM!", "BOING!", "CIOMP!", "SBERLA!"],

  // Data-driven level definitions (add new levels here; see README.md!)
  LEVELS: {
    level1: {
      id: "level1",
      title: 'LIVELLO 1: "Ci siamo! (stavolta davvero)"',
      subtitle: "Prato di Pontida",
      worldWidth: 2880,
      backgrounds: [
        { key: "bg_meadow", x: 0 },
        { key: "bg_meadow", x: 960 },
        { key: "bg_stage",  x: 1920 }
      ],
      introLines: [
        "Centoventimila posti di lavoro! Anzi, unità lavorative annue. Anzi... centoventimila a testa!",
        "Il ponte si ripaga da solo! Con il pedaggio, il turismo e... la fiducia.",
        "Quattro miliardi al chilometro, ma è un chilometro di orgoglio nazionale.",
        "Il ponte oscilla? È una caratteristica! Tipo un'amaca.",
        "Ci siamo!"
      ],
      waves: [
        {
          id: 1,
          label: "ONDATA 1 — I GAZEBISTI",
          triggerX: 0,
          lockLeft: 0,
          lockRight: 960,
          dropPaninoOnClear: false,
          enemies: [
            { type: "gazebista", side: "right", delay: 200 },
            { type: "gazebista", side: "right", delay: 800 },
            { type: "gazebista", side: "left",  delay: 1900 },
            { type: "gazebista", side: "right", delay: 2700 }
          ]
        },
        {
          id: 2,
          label: "ONDATA 2 — PANINARI & VOLANTINI",
          triggerX: 760,
          lockLeft: 760,
          lockRight: 1720,
          dropPaninoOnClear: true,
          enemies: [
            { type: "paninaro",  side: "right", delay: 250 },
            { type: "gazebista", side: "right", delay: 850 },
            { type: "paninaro",  side: "left",  delay: 1800 },
            { type: "gazebista", side: "right", delay: 2600 },
            { type: "paninaro",  side: "right", delay: 3600 }
          ]
        },
        {
          id: 3,
          label: "ONDATA 3 — CARICA DI GIUSSANO!",
          triggerX: 1460,
          lockLeft: 1460,
          lockRight: 2420,
          dropPaninoOnClear: true,
          enemies: [
            { type: "alberto",   side: "right", delay: 250 },
            { type: "gazebista", side: "right", delay: 950 },
            { type: "alberto",   side: "left",  delay: 1900 },
            { type: "paninaro",  side: "right", delay: 2800 },
            { type: "gazebista", side: "left",  delay: 3600 }
          ]
        }
      ],
      bossArena: {
        triggerX: 1920,
        lockLeft: 1920,
        lockRight: 2880,
        stageCenterX: 2560,
        stageDeckY: 318
      }
    }
  }
};
