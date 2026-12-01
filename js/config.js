export const WIDTH = 1280;
export const HEIGHT = 720;
export const LANES = 5;

export const COLORS = {
  background: "#0c1220",
  panel: "#121c2d",
  panelLight: "#19263a",
  line: "#293b54",
  text: "#e8f1ff",
  muted: "#8da2bf",
  cyan: "#55d9e8",
  blue: "#65a9ff",
  red: "#ff6378",
  gold: "#ffd166",
  green: "#73e2a7",
  tiles: {
    sword: "#ed6672",
    bow: "#59c8ed",
    shield: "#e8b957",
    cog: "#a98bfa"
  }
};

export const UNIT_STATS = {
  infantry: {
    name: "Infantry", hp: 100, speed: 56, attack: 22, range: 38, cooldown: 0.82,
    color: "#f17079", counter: { enemyArcher: 2 }, icon: "sword"
  },
  archer: {
    name: "Archer", hp: 68, speed: 34, attack: 19, range: 190, cooldown: 1.25,
    color: "#59c8ed", counter: { enemyHeavy: 2 }, icon: "bow", projectile: true
  },
  heavy: {
    name: "Heavy Knight", hp: 190, speed: 23, attack: 25, range: 42, cooldown: 1.2,
    color: "#e8b957", counter: { enemyInfantry: 2 }, icon: "shield"
  },
  enemyInfantry: {
    name: "Raider", hp: 92, speed: 34, attack: 15, range: 38, cooldown: 1.1,
    color: "#d96a77", counter: { heavy: 0.75 }, icon: "sword"
  },
  enemyArcher: {
    name: "Enemy Archer", hp: 62, speed: 19, attack: 12, range: 170, cooldown: 1.5,
    color: "#d77c91", counter: { archer: 0.8 }, icon: "bow", projectile: true
  },
  enemyHeavy: {
    name: "Bulwark", hp: 170, speed: 17, attack: 21, range: 42, cooldown: 1.35,
    color: "#c27b68", counter: { infantry: 0.75 }, icon: "shield"
  }
};

export const WAVES = {
  1: [
    { type: "enemyHeavy", delay: 0.2 },
    { type: "enemyInfantry", delay: 2.4 },
    { type: "enemyArcher", delay: 2.5 },
    { type: "enemyInfantry", delay: 2.1 },
    { type: "enemyHeavy", delay: 2.6 },
    { type: "enemyArcher", delay: 2.1 },
    { type: "enemyInfantry", delay: 2.2 },
    { type: "enemyHeavy", delay: 2.5 }
  ],
  2: [
    { type: "enemyInfantry", delay: 0.3 },
    { type: "enemyArcher", delay: 1.8 },
    { type: "enemyHeavy", delay: 1.9 },
    { type: "enemyInfantry", delay: 1.6 },
    { type: "enemyArcher", delay: 1.7 },
    { type: "enemyHeavy", delay: 1.9 },
    { type: "enemyInfantry", delay: 1.6 },
    { type: "enemyHeavy", delay: 1.8 },
    { type: "enemyArcher", delay: 1.7 },
    { type: "enemyInfantry", delay: 1.6 },
    { type: "enemyHeavy", delay: 1.9 },
    { type: "enemyArcher", delay: 1.6 },
    { type: "enemyInfantry", delay: 1.8 },
    { type: "enemyHeavy", delay: 1.8 },
    { type: "enemyArcher", delay: 1.7 }
  ]
};

export const TILE_TYPES = ["sword", "bow", "shield", "cog"];
export const PUZZLE = { rows: 6, columns: 6, cell: 48, x: 118, y: 409 };
export const ARENA = { left: 84, right: 1196, top: 82, bottom: 380 };
