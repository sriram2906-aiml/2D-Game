import { ARENA, COLORS, LANES } from "./config.js";

const SEGMENTS = 4;
const LANE_HEIGHT = (ARENA.bottom - ARENA.top) / LANES;
const SEGMENT_WIDTH = (ARENA.right - ARENA.left) / SEGMENTS;

export class HazardSystem {
  constructor() {
    this.time = 0;
    this.zones = [];
    for (let lane = 0; lane < LANES; lane++) {
      for (let segment = 0; segment < SEGMENTS; segment++) {
        this.zones.push({
          lane,
          segment,
          offset: (lane * 1.13 + segment * 0.71) % 4.7,
          nextDamage: 0
        });
      }
    }
  }

  update(dt, battle) {
    this.time += dt;
    for (const zone of this.zones) {
      const phaseTime = (this.time + zone.offset) % 4.7;
      if (phaseTime < 1.5 || phaseTime >= 2.6) continue;
      const left = ARENA.left + zone.segment * SEGMENT_WIDTH;
      const right = left + SEGMENT_WIDTH;
      zone.nextDamage -= dt;
      if (zone.nextDamage <= 0) {
        zone.nextDamage = 0.45;
        for (const unit of battle.units) {
          if (unit.lane === zone.lane && unit.x + unit.radius >= left && unit.x - unit.radius <= right) {
            battle.damageUnit(unit, 9, unit.x, unit.y);
          }
        }
      }
    }
  }

  draw(ctx) {
    for (const zone of this.zones) {
      const phaseTime = (this.time + zone.offset) % 4.7;
      if (phaseTime >= 2.6) continue;
      const active = phaseTime >= 1.5;
      const left = ARENA.left + zone.segment * SEGMENT_WIDTH;
      const top = ARENA.top + zone.lane * LANE_HEIGHT;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, SEGMENT_WIDTH, LANE_HEIGHT);
      ctx.clip();
      ctx.fillStyle = active ? "rgba(255,69,82,0.2)" : "rgba(255,209,102,0.12)";
      ctx.fillRect(left, top, SEGMENT_WIDTH, LANE_HEIGHT);
      ctx.strokeStyle = active ? "rgba(255,94,105,0.82)" : "rgba(255,210,100,0.68)";
      ctx.lineWidth = 4;
      for (let x = left - LANE_HEIGHT; x < left + SEGMENT_WIDTH; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, top + LANE_HEIGHT);
        ctx.lineTo(x + LANE_HEIGHT, top);
        ctx.stroke();
      }
      ctx.fillStyle = active ? COLORS.red : COLORS.gold;
      ctx.font = "700 10px Orbitron, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(active ? "DANGER" : "WARNING", left + SEGMENT_WIDTH / 2, top + 13);
      ctx.restore();
    }
  }
}
