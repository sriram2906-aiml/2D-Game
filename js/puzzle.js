import { COLORS, PUZZLE, TILE_TYPES } from "./config.js";

const rand = (max) => Math.floor(Math.random() * max);

export class Puzzle {
  constructor(onMatch) {
    this.onMatch = onMatch;
    this.grid = [];
    this.selected = null;
    this.keyboardAnchor = null;
    this.dragStart = null;
    this.previousSelection = null;
    this.resolving = false;
    this.resolveTimer = 0;
    this.pendingMatches = [];
    this.particles = [];
    this.invalidSwap = 0;
    this.hover = null;
    this.createBoard();
  }

  createBoard() {
    do {
      this.grid = Array.from({ length: PUZZLE.rows }, () => Array(PUZZLE.columns).fill(null));
      for (let row = 0; row < PUZZLE.rows; row++) {
        for (let col = 0; col < PUZZLE.columns; col++) {
          let tile;
          do {
            tile = TILE_TYPES[rand(TILE_TYPES.length)];
          } while (
            (col >= 2 && this.grid[row][col - 1] === tile && this.grid[row][col - 2] === tile) ||
            (row >= 2 && this.grid[row - 1][col] === tile && this.grid[row - 2][col] === tile)
          );
          this.grid[row][col] = tile;
        }
      }
    } while (!this.hasPossibleMove());
  }

  cellAt(x, y) {
    const col = Math.floor((x - PUZZLE.x) / PUZZLE.cell);
    const row = Math.floor((y - PUZZLE.y) / PUZZLE.cell);
    if (row < 0 || row >= PUZZLE.rows || col < 0 || col >= PUZZLE.columns) return null;
    return { row, col };
  }

  pointerDown(x, y) {
    if (this.resolving) return false;
    const cell = this.cellAt(x, y);
    if (!cell) return false;
    this.keyboardAnchor = null;
    this.dragStart = cell;
    this.previousSelection = this.selected;
    this.selected = cell;
    return true;
  }

  pointerMove(x, y) {
    this.hover = this.cellAt(x, y);
  }

  pointerUp(x, y) {
    if (!this.dragStart || this.resolving) {
      this.dragStart = null;
      this.previousSelection = null;
      return;
    }
    const start = this.dragStart;
    const previousSelection = this.previousSelection;
    const end = this.cellAt(x, y);
    this.dragStart = null;
    this.previousSelection = null;
    if (!end) return;
    if (start.row === end.row && start.col === end.col) {
      if (previousSelection && (start.row !== previousSelection.row || start.col !== previousSelection.col)) {
        this.trySwap(previousSelection, start);
      }
      return;
    }
    this.trySwap(start, end);
  }

  pointerCancel() {
    this.dragStart = null;
    this.previousSelection = null;
  }

  moveSelection(rowDelta, colDelta) {
    if (this.resolving) return false;
    const current = this.selected || { row: 0, col: 0 };
    this.selected = {
      row: Math.max(0, Math.min(PUZZLE.rows - 1, current.row + rowDelta)),
      col: Math.max(0, Math.min(PUZZLE.columns - 1, current.col + colDelta))
    };
    return true;
  }

  activateSelection() {
    if (this.resolving) return false;
    if (!this.selected) this.selected = { row: 0, col: 0 };
    if (!this.keyboardAnchor) {
      this.keyboardAnchor = this.selected;
      return true;
    }
    const anchor = this.keyboardAnchor;
    this.keyboardAnchor = null;
    this.trySwap(anchor, this.selected);
    return true;
  }

  trySwap(a, b) {
    const distance = Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
    if (distance !== 1 || this.resolving) {
      this.selected = b;
      return;
    }
    this.swap(a, b);
    const matches = this.findMatches();
    if (matches.length) {
      this.selected = null;
      this.beginClear(matches);
    } else {
      this.swap(a, b);
      this.invalidSwap = 0.18;
      this.selected = b;
    }
  }

  swap(a, b) {
    const value = this.grid[a.row][a.col];
    this.grid[a.row][a.col] = this.grid[b.row][b.col];
    this.grid[b.row][b.col] = value;
  }

  findMatches() {
    const matched = new Set();
    const key = (row, col) => `${row},${col}`;
    for (let row = 0; row < PUZZLE.rows; row++) {
      let start = 0;
      while (start < PUZZLE.columns) {
        const type = this.grid[row][start];
        let end = start + 1;
        while (type && end < PUZZLE.columns && this.grid[row][end] === type) end++;
        if (type && end - start >= 3) {
          for (let col = start; col < end; col++) matched.add(key(row, col));
        }
        start = end;
      }
    }
    for (let col = 0; col < PUZZLE.columns; col++) {
      let start = 0;
      while (start < PUZZLE.rows) {
        const type = this.grid[start][col];
        let end = start + 1;
        while (type && end < PUZZLE.rows && this.grid[end][col] === type) end++;
        if (type && end - start >= 3) {
          for (let row = start; row < end; row++) matched.add(key(row, col));
        }
        start = end;
      }
    }
    return [...matched].map((cell) => {
      const [row, col] = cell.split(",").map(Number);
      return { row, col, type: this.grid[row][col] };
    });
  }

  hasPossibleMove() {
    for (let row = 0; row < PUZZLE.rows; row++) {
      for (let col = 0; col < PUZZLE.columns; col++) {
        const from = { row, col };
        for (const to of [{ row, col: col + 1 }, { row: row + 1, col }]) {
          if (to.row >= PUZZLE.rows || to.col >= PUZZLE.columns) continue;
          this.swap(from, to);
          const matches = this.findMatches().length > 0;
          this.swap(from, to);
          if (matches) return true;
        }
      }
    }
    return false;
  }

  beginClear(matches) {
    if (!matches.length) return;
    this.resolving = true;
    this.pendingMatches = matches;
    this.resolveTimer = 0.2;
    const grouped = new Map();
    for (const match of matches) grouped.set(match.type, (grouped.get(match.type) || 0) + 1);
    for (const [type, count] of grouped) this.onMatch({ type, count, veteran: count >= 4 });
    for (const match of matches) {
      const x = PUZZLE.x + match.col * PUZZLE.cell + PUZZLE.cell / 2;
      const y = PUZZLE.y + match.row * PUZZLE.cell + PUZZLE.cell / 2;
      for (let i = 0; i < 7; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 105;
        this.particles.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 0.3 + Math.random() * 0.35, maxLife: 0.65,
          color: COLORS.tiles[match.type], size: 2 + Math.random() * 3
        });
      }
    }
  }

  update(dt) {
    this.invalidSwap = Math.max(0, this.invalidSwap - dt);
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 90 * dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    if (!this.resolving) return;
    this.resolveTimer -= dt;
    if (this.resolveTimer > 0) return;
    for (const match of this.pendingMatches) this.grid[match.row][match.col] = null;
    for (let col = 0; col < PUZZLE.columns; col++) {
      const survivors = this.grid.map((row) => row[col]).filter(Boolean);
      const missing = PUZZLE.rows - survivors.length;
      const filled = Array.from({ length: missing }, () => TILE_TYPES[rand(TILE_TYPES.length)]).concat(survivors);
      for (let row = 0; row < PUZZLE.rows; row++) this.grid[row][col] = filled[row];
    }
    this.pendingMatches = [];
    const cascade = this.findMatches();
    if (cascade.length) {
      this.beginClear(cascade);
    } else {
      this.resolving = false;
      if (!this.hasPossibleMove()) {
        this.selected = null;
        this.createBoard();
      }
    }
  }

  draw(ctx) {
    const { x, y, cell, rows, columns } = PUZZLE;
    ctx.save();
    ctx.fillStyle = "rgba(10, 17, 29, 0.92)";
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    roundRect(ctx, x - 12, y - 12, columns * cell + 24, rows * cell + 24, 12);
    ctx.fill();
    ctx.stroke();
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const px = x + col * cell;
        const py = y + row * cell;
        ctx.fillStyle = "rgba(255,255,255,0.025)";
        roundRect(ctx, px + 2, py + 2, cell - 4, cell - 4, 8);
        ctx.fill();
        const type = this.grid[row][col];
        const fading = this.resolving && this.pendingMatches.some((match) => match.row === row && match.col === col);
        if (type && !fading) this.drawTile(ctx, type, px + cell / 2, py + cell / 2, cell * 0.36, 1);
        if (fading) {
          ctx.globalAlpha = Math.max(0, this.resolveTimer / 0.2);
          ctx.fillStyle = COLORS.tiles[type];
          roundRect(ctx, px + 5, py + 5, cell - 10, cell - 10, 8);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
    if (this.selected) {
      ctx.strokeStyle = this.invalidSwap > 0 ? COLORS.red : COLORS.cyan;
      ctx.lineWidth = 2;
      const px = x + this.selected.col * cell + 3;
      const py = y + this.selected.row * cell + 3;
      roundRect(ctx, px, py, cell - 6, cell - 6, 8);
      ctx.stroke();
    }
    if (this.hover && !this.resolving) {
      ctx.strokeStyle = "rgba(232,241,255,0.26)";
      ctx.lineWidth = 1;
      const px = x + this.hover.col * cell + 4;
      const py = y + this.hover.row * cell + 4;
      roundRect(ctx, px, py, cell - 8, cell - 8, 7);
      ctx.stroke();
    }
    for (const particle of this.particles) {
      ctx.globalAlpha = Math.min(1, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawTile(ctx, type, x, y, size, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = COLORS.tiles[type];
    ctx.shadowColor = COLORS.tiles[type];
    ctx.shadowBlur = 13;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = "#101827";
    ctx.fillStyle = "#101827";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawIcon(ctx, type, size * 0.62);
    ctx.restore();
  }
}

export function drawIcon(ctx, type, size) {
  ctx.beginPath();
  if (type === "sword") {
    ctx.moveTo(-size * 0.55, size * 0.48);
    ctx.lineTo(size * 0.42, -size * 0.49);
    ctx.lineTo(size * 0.55, -size * 0.13);
    ctx.lineTo(-size * 0.18, size * 0.59);
    ctx.moveTo(-size * 0.49, size * 0.13);
    ctx.lineTo(size * 0.03, size * 0.61);
    ctx.moveTo(-size * 0.62, size * 0.58);
    ctx.lineTo(-size * 0.36, size * 0.32);
    ctx.stroke();
  } else if (type === "bow") {
    ctx.moveTo(-size * 0.34, -size * 0.58);
    ctx.quadraticCurveTo(size * 0.58, 0, -size * 0.34, size * 0.58);
    ctx.moveTo(-size * 0.33, -size * 0.58);
    ctx.lineTo(-size * 0.33, size * 0.58);
    ctx.moveTo(-size * 0.44, 0);
    ctx.lineTo(size * 0.58, 0);
    ctx.lineTo(size * 0.3, -size * 0.2);
    ctx.moveTo(size * 0.58, 0);
    ctx.lineTo(size * 0.3, size * 0.2);
    ctx.stroke();
  } else if (type === "shield") {
    ctx.moveTo(-size * 0.48, -size * 0.48);
    ctx.lineTo(size * 0.48, -size * 0.48);
    ctx.lineTo(size * 0.39, size * 0.15);
    ctx.quadraticCurveTo(0, size * 0.66, -size * 0.39, size * 0.15);
    ctx.closePath();
    ctx.stroke();
    ctx.moveTo(0, -size * 0.35);
    ctx.lineTo(0, size * 0.37);
    ctx.stroke();
  } else {
    ctx.arc(0, 0, size * 0.39, 0, Math.PI * 2);
    ctx.arc(0, 0, size * 0.12, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      ctx.moveTo(Math.cos(angle) * size * 0.42, Math.sin(angle) * size * 0.42);
      ctx.lineTo(Math.cos(angle) * size * 0.62, Math.sin(angle) * size * 0.62);
    }
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}
