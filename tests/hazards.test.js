import assert from "node:assert/strict";
import test from "node:test";
import { ARENA } from "../js/config.js";
import { Battle } from "../js/battle.js";
import { HazardSystem } from "../js/hazards.js";

test("hazards telegraph before damaging units in their zone", () => {
  const hazards = new HazardSystem();
  const battle = new Battle();
  const unit = battle.spawnPlayer("infantry", 0);
  const zone = hazards.zones.find((candidate) => candidate.lane === 0 && candidate.segment === 0);
  const health = unit.hp;

  hazards.time = 0.5 - zone.offset;
  hazards.update(0, battle);
  assert.equal(unit.hp, health);

  hazards.time = 1.6 - zone.offset;
  hazards.update(0, battle);
  assert.equal(unit.hp, health - 9);
});

test("hazards do not damage units outside their segment", () => {
  const hazards = new HazardSystem();
  const battle = new Battle();
  const unit = battle.spawnPlayer("infantry", 0);
  unit.x = ARENA.right - 40;
  const zone = hazards.zones.find((candidate) => candidate.lane === 0 && candidate.segment === 0);
  hazards.time = 1.6 - zone.offset;

  hazards.update(0, battle);

  assert.equal(unit.hp, unit.maxHp);
});
