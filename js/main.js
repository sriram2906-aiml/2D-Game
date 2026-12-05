import { ARENA, COLORS, HEIGHT, LANES, PUZZLE, WAVES, WIDTH } from "./config.js";
import { Battle } from "./battle.js";
import { HazardSystem } from "./hazards.js";
import { Puzzle } from "./puzzle.js";
import { loadBestScore, saveBestScore } from "./records.js";

const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const liveStatus = document.querySelector("#gameStatus");
const STATES = {
  START: "START",
  LEVEL_1: "LEVEL_1",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  LEVEL_2: "LEVEL_2",
  VICTORY: "VICTORY",
  GAME_OVER: "GAME_OVER"
};
const laneHeight = (ARENA.bottom - ARENA.top) / LANES;

let state = STATES.START;
let paused = false;
let battle = new Battle();
let puzzle;
let hazards = new HazardSystem();
let level = 1;
let elapsed = 0;
let spawnIndex = 0;
let spawnTimer = 0;
let tutorialCleared = false;
let toast = "";
let toastTimer = 0;
let failureReason = "Your base has fallen. Regroup and try again.";
let bestScore = loadBestScore();
let buttons = [];
let pointerPuzzleDown = false;
let lastFrame = 0;

function resetPuzzle() {
  puzzle = new Puzzle(handleMatch);
}

function startLevel(nextLevel, carryScore = false) {
  const previousScore = carryScore ? battle.score : 0;
  level = nextLevel;
  state = nextLevel === 1 ? STATES.LEVEL_1 : STATES.LEVEL_2;
  paused = false;
  battle = new Battle();
  battle.score = previousScore;
  hazards = new HazardSystem();
  spawnIndex = 0;
  spawnTimer = WAVES[level][0].delay;
  tutorialCleared = nextLevel !== 1;
  failureReason = "Your base has fallen. Regroup and try again.";
  resetPuzzle();
  announce(`Level ${nextLevel} mission started.`);
}

function handleMatch({ type, count, veteran }) {
  if (state !== STATES.LEVEL_1 && state !== STATES.LEVEL_2) return;
  battle.score += count * 10 + (veteran ? 30 : 0);
  if (type === "cog") {
    battle.baseHp = Math.min(100, battle.baseHp + 15);
    const threatened = battle.units
      .filter((unit) => unit.side === "enemy")
      .sort((a, b) => a.x - b.x)[0];
    if (threatened) {
      for (const enemy of battle.units) {
        if (enemy.side === "enemy" && enemy.lane === threatened.lane) enemy.stun = Math.max(enemy.stun, 1.8);
      }
      showToast("REPAIR +15  /  EMP: LANE LOCKED");
    } else {
      showToast("REPAIR +15 BASE HP");
    }
    return;
  }
  const unitType = { sword: "infantry", bow: "archer", shield: "heavy" }[type];
  const enemies = battle.units.filter((unit) => unit.side === "enemy");
  const lane = enemies.length
    ? enemies.reduce((furthest, unit) => unit.x < furthest.x ? unit : furthest).lane
    : Math.floor(Math.random() * LANES);
  battle.spawnPlayer(unitType, lane, veteran);
  if (state === STATES.LEVEL_1 && !tutorialCleared && type === "bow") {
    tutorialCleared = true;
    showToast("COUNTER DEPLOYED — ARCHER ENGAGED");
  } else {
    showToast(`${veteran ? "VETERAN " : ""}${unitType.toUpperCase()} DEPLOYED · LANE ${lane + 1}`);
  }
}

function showToast(message) {
  toast = message;
  toastTimer = 2.2;
  announce(message);
}

function announce(message) {
  liveStatus.textContent = message;
}

function update(dt) {
  if (paused || (state !== STATES.LEVEL_1 && state !== STATES.LEVEL_2)) return;
  elapsed += dt;
  toastTimer = Math.max(0, toastTimer - dt);
  puzzle.update(dt);
  if (state === STATES.LEVEL_2) hazards.update(dt, battle);
  battle.update(dt);
  if (battle.score > bestScore) bestScore = saveBestScore(battle.score);

  const wave = WAVES[level];
  if (spawnIndex < wave.length) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const enemy = wave[spawnIndex];
      const lane = level === 1 && spawnIndex === 0 ? 2 : Math.floor(Math.random() * LANES);
      battle.spawnEnemy(enemy.type, lane);
      spawnIndex++;
      if (spawnIndex < wave.length) spawnTimer = wave[spawnIndex].delay;
    }
  }

  if (battle.baseHp <= 0) {
    failureReason = "Your base has fallen. Regroup and try again.";
    state = STATES.GAME_OVER;
    announce(failureReason);
  } else if (spawnIndex === wave.length && !battle.units.some((unit) => unit.side === "enemy")) {
    if (battle.enemiesKilled === wave.length && battle.enemiesBreached === 0) {
      state = level === 1 ? STATES.LEVEL_COMPLETE : STATES.VICTORY;
      announce(state === STATES.VICTORY ? "Victory. The battlefield is secure." : "Sector cleared. Proceed to the next level.");
    } else {
      failureReason = "Hostiles breached the perimeter. Defeat every enemy to secure the mission.";
      state = STATES.GAME_OVER;
      announce(failureReason);
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawBackdrop();
  buttons = [];
  drawHeader();
  if (state === STATES.START) {
    drawStartScreen();
    return;
  }
  battle.draw(ctx);
  if (state === STATES.LEVEL_2) hazards.draw(ctx);
  puzzle.draw(ctx);
  drawLowerPanel();
  drawStatus();
  drawControls();
  drawToast();
  if (paused) drawPauseOverlay();
  if (state === STATES.LEVEL_COMPLETE) drawModal("SECTOR CLEARED", "All 8 hostiles neutralized.", "NEXT LEVEL", onNextLevel);
  if (state === STATES.VICTORY) drawModal("VICTORY", "The battlefield is secure.", "PLAY AGAIN", onPlayAgain);
  if (state === STATES.GAME_OVER) drawModal(
    battle.baseHp <= 0 ? "BASE OVERRUN" : "PERIMETER BREACHED",
    failureReason,
    "RESTART",
    onRestart
  );
}

function drawBackdrop() {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#0b1220");
  gradient.addColorStop(0.55, "#101929");
  gradient.addColorStop(1, "#0b111e");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = "rgba(110,151,204,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
}

function drawHeader() {
  ctx.fillStyle = "rgba(10,16,27,0.88)";
  ctx.fillRect(0, 0, WIDTH, 68);
  ctx.strokeStyle = "rgba(104,145,197,0.23)";
  ctx.beginPath();
  ctx.moveTo(0, 67.5);
  ctx.lineTo(WIDTH, 67.5);
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.cyan;
  ctx.font = "700 12px Orbitron, sans-serif";
  ctx.fillText("G0090", 28, 27);
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 20px Orbitron, sans-serif";
  ctx.fillText("BATTLE PUZZLE", 28, 51);
  if (state === STATES.START) return;

  const activeLevel = level === 1 ? "LEVEL 01 · FIRST CONTACT" : "LEVEL 02 · HAZARD ZONE";
  ctx.fillStyle = COLORS.text;
  ctx.font = "600 12px Orbitron, sans-serif";
  ctx.fillText(activeLevel, 480, 25);
  const wave = WAVES[level];
  const remaining = battle.units.filter((unit) => unit.side === "enemy").length;
  const cleared = battle.enemiesKilled;
  const progress = cleared / wave.length;
  ctx.fillStyle = "#26384e";
  roundRect(ctx, 480, 37, 260, 8, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.cyan;
  roundRect(ctx, 480, 37, 260 * progress, 8, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.muted;
  ctx.font = "600 11px Rajdhani, sans-serif";
  ctx.fillText(`${cleared} / ${wave.length} HOSTILES NEUTRALIZED`, 480, 60);

  ctx.textAlign = "right";
  ctx.fillStyle = COLORS.muted;
  ctx.font = "600 10px Orbitron, sans-serif";
  ctx.fillText("MISSION TIME", 1005, 23);
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 19px Orbitron, sans-serif";
  ctx.fillText(formatTime(elapsed), 1005, 48);
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = "left";
  ctx.font = "600 10px Orbitron, sans-serif";
  ctx.fillText("SCORE", 1030, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 18px Orbitron, sans-serif";
  ctx.fillText(String(battle.score).padStart(5, "0"), 1030, 47);
  ctx.fillStyle = COLORS.green;
  ctx.font = "600 10px Orbitron, sans-serif";
  ctx.fillText("BASE", 1163, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 18px Orbitron, sans-serif";
  ctx.fillText(`${Math.ceil(battle.baseHp)}%`, 1163, 47);
}

function drawLowerPanel() {
  ctx.fillStyle = "rgba(16,25,40,0.88)";
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  roundRect(ctx, 455, 397, 741, 311, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 13px Orbitron, sans-serif";
  ctx.fillText("TACTICAL COMMAND", 480, 426);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 15px Rajdhani, sans-serif";
  ctx.fillText("Swap adjacent tiles to deploy counter-units into the threatened lane.", 480, 450);
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(480, 464, 680, 1);
  drawLegend(488, 490, "sword", "SWORD", "Infantry · counters Archers");
  drawLegend(830, 490, "bow", "BOW", "Archer · counters Heavy");
  drawLegend(488, 544, "shield", "SHIELD", "Heavy Knight · counters Infantry");
  drawLegend(830, 544, "cog", "COG", "Repair +15 HP · lane EMP");
  ctx.fillStyle = "rgba(85,217,232,0.09)";
  ctx.strokeStyle = "rgba(85,217,232,0.25)";
  roundRect(ctx, 480, 598, 680, 43, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.cyan;
  ctx.font = "700 11px Orbitron, sans-serif";
  ctx.fillText("FIELD INTEL", 495, 616);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 14px Rajdhani, sans-serif";
  const intel = level === 1
    ? "4+ tile matches deploy a Veteran · Cog matches restore base health."
    : "Hazard zones telegraph in yellow, then deal damage while active in red.";
  ctx.fillText(intel, 495, 634);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 12px Rajdhani, sans-serif";
  ctx.fillText("Drag tiles or click one tile, then an adjacent tile to swap.", 480, 675);

  if (level === 1 && !tutorialCleared && state === STATES.LEVEL_1) {
    ctx.fillStyle = "rgba(255,209,102,0.1)";
    ctx.strokeStyle = "rgba(255,209,102,0.64)";
    roundRect(ctx, 492, 686, 642, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.font = "700 10px Orbitron, sans-serif";
    ctx.fillText("TUTORIAL: HEAVY DETECTED — MATCH 3 BOW TILES TO DEPLOY ITS COUNTER", 505, 701);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(255,209,102,0.76)";
    ctx.beginPath();
    ctx.moveTo(615, 686);
    ctx.lineTo(PUZZLE.x + PUZZLE.cell * 3, PUZZLE.y + PUZZLE.cell * 1.5);
    ctx.stroke();
    ctx.setLineDash([]);
    drawTileHighlight();
  }
}

function drawLegend(x, y, type, title, description) {
  const color = COLORS.tiles[type];
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.15;
  roundRect(ctx, x, y, 34, 34, 9);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.font = "700 11px Orbitron, sans-serif";
  ctx.fillText(title, x + 44, y + 12);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 14px Rajdhani, sans-serif";
  ctx.fillText(description, x + 44, y + 29);
}

function drawTileHighlight() {
  const now = performance.now() / 1000;
  const alpha = 0.3 + (Math.sin(now * 4) + 1) * 0.19;
  ctx.strokeStyle = `rgba(89,200,237,${alpha})`;
  ctx.lineWidth = 2;
  for (let row = 0; row < PUZZLE.rows; row++) {
    for (let col = 0; col < PUZZLE.columns; col++) {
      if (puzzle.grid[row][col] !== "bow") continue;
      ctx.strokeRect(PUZZLE.x + col * PUZZLE.cell + 5, PUZZLE.y + row * PUZZLE.cell + 5, PUZZLE.cell - 10, PUZZLE.cell - 10);
    }
  }
}

function drawStatus() {
  if (!battle) return;
  const playerUnits = battle.units.filter((unit) => unit.side === "player").length;
  const enemies = battle.units.filter((unit) => unit.side === "enemy").length;
  ctx.fillStyle = COLORS.muted;
  ctx.font = "600 10px Orbitron, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`ALLIES ${playerUnits}`, ARENA.left + 18, ARENA.bottom + 16);
  ctx.fillStyle = COLORS.red;
  ctx.fillText(`ENEMIES ${enemies}`, ARENA.right - 100, ARENA.bottom + 16);
}

function drawControls() {
  if (state !== STATES.LEVEL_1 && state !== STATES.LEVEL_2) return;
  addButton(paused ? "RESUME" : "PAUSE", 1082, 82, 102, 32, () => { paused = !paused; }, "quiet");
  addButton("RESTART", 1082, 119, 102, 30, onRestart, "quiet");
}

function drawToast() {
  if (toastTimer <= 0) return;
  const alpha = Math.min(1, toastTimer / 0.25);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(8,14,24,0.94)";
  ctx.strokeStyle = "rgba(85,217,232,0.5)";
  roundRect(ctx, 480, 658, 680, 30, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.cyan;
  ctx.font = "700 11px Orbitron, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(toast, 820, 678);
  ctx.restore();
}

function drawStartScreen() {
  ctx.fillStyle = "rgba(5,10,18,0.5)";
  ctx.fillRect(0, 68, WIDTH, HEIGHT - 68);
  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.cyan;
  ctx.font = "700 13px Orbitron, sans-serif";
  ctx.fillText("TACTICAL MATCH-3 · REAL-TIME BATTLE", WIDTH / 2, 222);
  ctx.fillStyle = COLORS.text;
  ctx.font = "800 42px Orbitron, sans-serif";
  ctx.fillText("BUILD YOUR COUNTER.", WIDTH / 2, 281);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 20px Rajdhani, sans-serif";
  ctx.fillText("Swap tiles. Deploy a squad. Hold the line.", WIDTH / 2, 321);
  ctx.fillStyle = "rgba(20,32,49,0.86)";
  ctx.strokeStyle = COLORS.line;
  roundRect(ctx, 340, 365, 600, 82, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.tiles.sword;
  ctx.font = "700 14px Orbitron, sans-serif";
  ctx.fillText("SWORD  ›  ARCHER", 470, 399);
  ctx.fillStyle = COLORS.tiles.bow;
  ctx.fillText("BOW  ›  HEAVY", 640, 399);
  ctx.fillStyle = COLORS.tiles.shield;
  ctx.fillText("SHIELD  ›  INFANTRY", 810, 399);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 16px Rajdhani, sans-serif";
  ctx.fillText("Complete two enemy waves. Watch for hazard telegraphs in Level 2.", WIDTH / 2, 430);
  addButton("START MISSION", 515, 487, 250, 54, () => startLevel(1), "primary");
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 14px Rajdhani, sans-serif";
  ctx.fillText("Mouse: drag tiles or click two adjacent tiles · Pause and restart are always available", WIDTH / 2, 577);
  ctx.fillStyle = COLORS.gold;
  ctx.font = "600 13px Orbitron, sans-serif";
  ctx.fillText(`BEST SCORE  ${String(bestScore).padStart(5, "0")}`, WIDTH / 2, 612);
}

function drawPauseOverlay() {
  ctx.fillStyle = "rgba(5,10,18,0.62)";
  ctx.fillRect(0, 68, WIDTH, HEIGHT - 68);
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = "center";
  ctx.font = "700 30px Orbitron, sans-serif";
  ctx.fillText("MISSION PAUSED", WIDTH / 2, 325);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 17px Rajdhani, sans-serif";
  ctx.fillText("Press RESUME when you're ready.", WIDTH / 2, 356);
}

function drawModal(title, subtitle, buttonLabel, onClick) {
  buttons = [];
  ctx.fillStyle = "rgba(4,8,15,0.74)";
  ctx.fillRect(0, 68, WIDTH, HEIGHT - 68);
  ctx.fillStyle = "#111c2c";
  ctx.strokeStyle = "rgba(110,169,226,0.55)";
  roundRect(ctx, 390, 235, 500, 280, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = state === STATES.GAME_OVER ? COLORS.red : COLORS.cyan;
  ctx.font = "700 12px Orbitron, sans-serif";
  ctx.fillText(state === STATES.LEVEL_COMPLETE ? "MISSION REPORT" : "G0090 · BATTLE PUZZLE", WIDTH / 2, 278);
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 28px Orbitron, sans-serif";
  ctx.fillText(title, WIDTH / 2, 324);
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 17px Rajdhani, sans-serif";
  ctx.fillText(subtitle, WIDTH / 2, 357);
  ctx.fillStyle = COLORS.gold;
  ctx.font = "600 13px Orbitron, sans-serif";
  ctx.fillText(
    `SCORE ${String(battle.score).padStart(5, "0")}   BEST ${String(bestScore).padStart(5, "0")}   TIME ${formatTime(elapsed)}`,
    WIDTH / 2,
    396
  );
  addButton(buttonLabel, 530, 425, 220, 48, onClick, "primary");
}

function addButton(label, x, y, width, height, action, style = "primary") {
  buttons.push({ x, y, width, height, action });
  const hovered = mouse.x >= x && mouse.x <= x + width && mouse.y >= y && mouse.y <= y + height;
  ctx.save();
  ctx.fillStyle = style === "primary"
    ? hovered ? "#6ee7f2" : "#38bfd0"
    : hovered ? "rgba(55,83,112,0.95)" : "rgba(25,39,58,0.9)";
  ctx.strokeStyle = style === "primary" ? "rgba(197,251,255,0.7)" : "rgba(133,164,203,0.35)";
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, width, height, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = style === "primary" ? "#07131c" : COLORS.text;
  ctx.textAlign = "center";
  ctx.font = "700 12px Orbitron, sans-serif";
  ctx.fillText(label, x + width / 2, y + height / 2 + 4);
  ctx.restore();
}

const mouse = { x: -1, y: -1 };

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

canvas.addEventListener("pointermove", (event) => {
  const point = canvasPoint(event);
  mouse.x = point.x;
  mouse.y = point.y;
  if (puzzle) puzzle.pointerMove(point.x, point.y);
});

canvas.addEventListener("pointerleave", () => {
  mouse.x = -1;
  mouse.y = -1;
  if (puzzle) puzzle.pointerMove(-1, -1);
});

canvas.addEventListener("pointerdown", (event) => {
  const point = canvasPoint(event);
  mouse.x = point.x;
  mouse.y = point.y;
  for (const button of [...buttons].reverse()) {
    if (point.x >= button.x && point.x <= button.x + button.width && point.y >= button.y && point.y <= button.y + button.height) {
      button.action();
      event.preventDefault();
      return;
    }
  }
  if (!paused && (state === STATES.LEVEL_1 || state === STATES.LEVEL_2)) {
    pointerPuzzleDown = puzzle.pointerDown(point.x, point.y);
    if (pointerPuzzleDown) {
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
    }
  }
});

canvas.addEventListener("pointerup", (event) => {
  if (!pointerPuzzleDown || !puzzle) return;
  const point = canvasPoint(event);
  puzzle.pointerUp(point.x, point.y);
  pointerPuzzleDown = false;
});

canvas.addEventListener("pointercancel", () => {
  if (puzzle) puzzle.pointerCancel();
  pointerPuzzleDown = false;
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const activeMission = state === STATES.LEVEL_1 || state === STATES.LEVEL_2;
  if (activeMission && !paused && key.startsWith("arrow")) {
    const movement = {
      arrowup: [-1, 0],
      arrowright: [0, 1],
      arrowdown: [1, 0],
      arrowleft: [0, -1]
    }[key];
    puzzle.moveSelection(...movement);
    event.preventDefault();
  } else if (activeMission && !paused && (key === "enter" || key === " ")) {
    puzzle.activateSelection();
    event.preventDefault();
  } else if ((key === "escape" || key === "p") && activeMission) {
    paused = !paused;
    event.preventDefault();
  } else if (key === "r" && (activeMission || state === STATES.GAME_OVER)) {
    onRestart();
    event.preventDefault();
  }
});

document.addEventListener("visibilitychange", () => {
  const activeMission = state === STATES.LEVEL_1 || state === STATES.LEVEL_2;
  if (document.hidden && activeMission && !paused) {
    paused = true;
    announce("Mission paused while this tab is hidden.");
  }
});

function onRestart() {
  elapsed = 0;
  startLevel(level);
}

function onNextLevel() {
  startLevel(2, true);
}

function onPlayAgain() {
  elapsed = 0;
  startLevel(1);
}

function formatTime(seconds) {
  const total = Math.floor(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
  lastFrame = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

resetPuzzle();
requestAnimationFrame(frame);
