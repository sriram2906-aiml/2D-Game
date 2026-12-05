import { ARENA, COLORS, LANES, UNIT_STATS } from "./config.js";
import { drawIcon } from "./puzzle.js";

const LANE_HEIGHT = (ARENA.bottom - ARENA.top) / LANES;

export class BattleUnit {
  constructor(type, side, lane, veteran = false) {
    this.type = type;
    this.side = side;
    this.lane = lane;
    this.stats = UNIT_STATS[type];
    this.maxHp = this.stats.hp * (veteran ? 1.5 : 1);
    this.hp = this.maxHp;
    this.speed = this.stats.speed * (veteran ? 1.5 : 1);
    this.attack = this.stats.attack * (veteran ? 1.5 : 1);
    this.range = this.stats.range * (veteran ? 1.2 : 1);
    this.cooldown = Math.random() * 0.3;
    this.radius = (type === "heavy" || type === "enemyHeavy" ? 16 : 13) * (veteran ? 1.5 : 1);
    this.x = side === "player" ? ARENA.left + 38 : ARENA.right - 38;
    this.y = ARENA.top + lane * LANE_HEIGHT + LANE_HEIGHT / 2;
    this.veteran = veteran;
    this.flash = 0;
    this.stun = 0;
    this.dead = false;
  }
}

export class Battle {
  constructor() {
    this.units = [];
    this.projectiles = [];
    this.floaters = [];
    this.baseHp = 100;
    this.enemyBaseHp = 100;
    this.score = 0;
    this.enemiesKilled = 0;
    this.enemiesBreached = 0;
    this.shake = 0;
  }

  spawnPlayer(type, lane, veteran = false) {
    const unit = new BattleUnit(type, "player", lane, veteran);
    this.units.push(unit);
    return unit;
  }

  spawnEnemy(type, lane) {
    const unit = new BattleUnit(type, "enemy", lane, false);
    this.units.push(unit);
    return unit;
  }

  damageUnit(unit, amount, x = unit.x, y = unit.y) {
    if (!unit || unit.dead || amount <= 0) return;
    unit.hp -= amount;
    unit.flash = 0.14;
    this.floaters.push({
      x, y: y - 15, value: Math.max(1, Math.round(amount)), color: unit.side === "player" ? COLORS.gold : "#ff8792",
      life: 0.75, maxLife: 0.75
    });
    if (unit.hp <= 0) {
      unit.dead = true;
      if (unit.side === "enemy") {
        this.enemiesKilled++;
        this.score += unit.type === "enemyHeavy" ? 120 : unit.type === "enemyArcher" ? 90 : 70;
      }
    }
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt);
    for (const unit of this.units) {
      if (unit.dead) continue;
      unit.flash = Math.max(0, unit.flash - dt);
      unit.stun = Math.max(0, unit.stun - dt);
      unit.cooldown -= dt;
      if (unit.stun > 0) continue;
      const direction = unit.side === "player" ? 1 : -1;
      const target = this.units
        .filter((other) => !other.dead && other.side !== unit.side && other.lane === unit.lane)
        .sort((a, b) => Math.abs(a.x - unit.x) - Math.abs(b.x - unit.x))[0];
      const distance = target ? Math.abs(target.x - unit.x) - target.radius - unit.radius : Infinity;
      if (target && distance <= unit.range) {
        if (unit.cooldown <= 0) {
          unit.cooldown = unit.stats.cooldown;
          let damage = unit.attack * (unit.stats.counter[target.type] || 1);
          const collisionDamage = !unit.stats.projectile && aabbIntersects(unit, target);
          if (collisionDamage) {
            damage *= 1.15;
            this.shake = Math.max(this.shake, 0.12);
          }
          if (unit.stats.projectile) {
            this.projectiles.push({
              x: unit.x + direction * unit.radius, y: unit.y - 3,
              target, targetSide: target.side, lane: target.lane, damage,
              speed: 360, color: unit.side === "player" ? COLORS.cyan : COLORS.red
            });
          } else {
            this.damageUnit(target, damage);
          }
        }
      } else {
        const move = direction * unit.speed * dt;
        const blocker = this.units.some((other) =>
          !other.dead && other.side !== unit.side && aabbIntersects(unit, other)
        );
        if (!blocker) unit.x += move;
      }
      if (unit.side === "enemy" && unit.x <= ARENA.left + 8) {
        this.baseHp = Math.max(0, this.baseHp - 9);
        this.enemiesBreached++;
        unit.dead = true;
        this.floaters.push({ x: ARENA.left + 14, y: unit.y - 12, value: "-9 BASE", color: COLORS.red, life: 0.85, maxLife: 0.85 });
        this.shake = Math.max(this.shake, 0.25);
      } else if (unit.side === "player" && unit.x >= ARENA.right - 8) {
        this.enemyBaseHp = Math.max(0, this.enemyBaseHp - 12);
        unit.dead = true;
        this.score += 25;
      }
    }
    for (const projectile of this.projectiles) {
      if (!projectile.target || projectile.target.dead) {
        projectile.target = this.units
          .filter((unit) =>
            !unit.dead && unit.side === projectile.targetSide && unit.lane === projectile.lane
          )
          .sort((a, b) => Math.abs(a.x - projectile.x) - Math.abs(b.x - projectile.x))[0];
        if (!projectile.target) continue;
      }
      const dx = projectile.target.x - projectile.x;
      const dy = projectile.target.y - projectile.y;
      const distance = Math.hypot(dx, dy);
      const step = projectile.speed * dt;
      if (distance <= step + projectile.target.radius) {
        this.damageUnit(projectile.target, projectile.damage, projectile.target.x, projectile.target.y);
        projectile.hit = true;
      } else if (distance > 0) {
        projectile.x += (dx / distance) * step;
        projectile.y += (dy / distance) * step;
      }
    }
    this.projectiles = this.projectiles.filter((projectile) => !projectile.hit && projectile.target && !projectile.target.dead);
    for (const floater of this.floaters) {
      floater.life -= dt;
      floater.y -= 27 * dt;
    }
    this.floaters = this.floaters.filter((floater) => floater.life > 0);
    this.units = this.units.filter((unit) => !unit.dead);
  }

  draw(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 8 * this.shake / 0.12, (Math.random() - 0.5) * 5 * this.shake / 0.12);
    }
    ctx.fillStyle = "rgba(13, 23, 38, 0.92)";
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    roundRect(ctx, ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top, 12);
    ctx.fill();
    ctx.stroke();
    for (let lane = 0; lane < LANES; lane++) {
      const y = ARENA.top + lane * LANE_HEIGHT;
      ctx.fillStyle = lane % 2 ? "rgba(255,255,255,0.018)" : "rgba(255,255,255,0.035)";
      ctx.fillRect(ARENA.left + 1, y + 1, ARENA.right - ARENA.left - 2, LANE_HEIGHT - 2);
      if (lane > 0) {
        ctx.strokeStyle = "rgba(116,149,190,0.16)";
        ctx.beginPath();
        ctx.moveTo(ARENA.left + 8, y);
        ctx.lineTo(ARENA.right - 8, y);
        ctx.stroke();
      }
      ctx.fillStyle = COLORS.muted;
      ctx.font = "600 10px Orbitron, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`L${lane + 1}`, ARENA.left + 12, y + 14);
    }
    drawBase(ctx, ARENA.left + 8, ARENA.top + 10, "#68a9ff", false);
    drawBase(ctx, ARENA.right - 8, ARENA.top + 10, "#ff7180", true);
    for (const unit of this.units) this.drawUnit(ctx, unit);
    for (const projectile of this.projectiles) {
      ctx.fillStyle = projectile.color;
      ctx.shadowColor = projectile.color;
      ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.arc(projectile.x, projectile.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    for (const floater of this.floaters) {
      ctx.globalAlpha = Math.min(1, floater.life / floater.maxLife);
      ctx.fillStyle = floater.color;
      ctx.font = "700 14px Rajdhani, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(floater.value), floater.x, floater.y);
    }
    ctx.restore();
  }

  drawUnit(ctx, unit) {
    const { x, y, radius, stats } = unit;
    ctx.save();
    ctx.translate(x, y);
    const facing = unit.side === "player" ? 1 : -1;
    ctx.scale(facing, 1);
    ctx.globalAlpha = unit.stun > 0 ? 0.72 : 1;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.72, radius * 0.95, radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = unit.flash > 0 ? "#ffffff" : stats.color;
    ctx.strokeStyle = unit.side === "player" ? "#d9f5ff" : "#ffd2d6";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (stats.icon === "shield") {
      ctx.moveTo(-radius * 0.7, -radius * 0.55);
      ctx.lineTo(radius * 0.55, -radius * 0.65);
      ctx.lineTo(radius * 0.82, radius * 0.12);
      ctx.lineTo(0, radius * 0.75);
      ctx.lineTo(-radius * 0.82, radius * 0.12);
      ctx.closePath();
    } else if (stats.icon === "bow") {
      ctx.ellipse(0, 0, radius * 0.72, radius * 0.86, 0, 0, Math.PI * 2);
    } else {
      ctx.roundRect(-radius * 0.7, -radius * 0.72, radius * 1.4, radius * 1.45, radius * 0.35);
    }
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(12,18,32,0.85)";
    ctx.beginPath();
    ctx.arc(radius * 0.1, -radius * 0.22, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = unit.side === "player" ? "#102033" : "#371820";
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 1.8;
    drawIcon(ctx, stats.icon, radius * 0.7);
    if (unit.veteran) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    const barWidth = radius * 2;
    const barY = y - radius - 8;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(x - barWidth / 2, barY, barWidth, 4);
    ctx.fillStyle = unit.side === "player" ? COLORS.green : COLORS.red;
    ctx.fillRect(x - barWidth / 2, barY, barWidth * Math.max(0, unit.hp / unit.maxHp), 4);
    if (unit.stun > 0) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = "700 11px Rajdhani, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", x, y - radius - 13);
    }
  }
}

function drawBase(ctx, x, y, color, right) {
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  const direction = right ? -1 : 1;
  ctx.moveTo(x, y);
  ctx.lineTo(x + direction * 13, y + 7);
  ctx.lineTo(x + direction * 13, y + 43);
  ctx.lineTo(x, y + 51);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function aabbIntersects(a, b) {
  return Math.abs(a.x - b.x) <= a.radius + b.radius &&
    Math.abs(a.y - b.y) <= a.radius + b.radius;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}
