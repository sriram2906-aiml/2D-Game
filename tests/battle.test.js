import assert from "node:assert/strict";
import test from "node:test";
import { ARENA } from "../js/config.js";
import { Battle } from "../js/battle.js";

test("defeating an enemy records its kill and score once", () => {
  const battle = new Battle();
  const enemy = battle.spawnEnemy("enemyInfantry", 0);

  battle.damageUnit(enemy, enemy.hp);
  battle.damageUnit(enemy, 100);

  assert.equal(battle.enemiesKilled, 1);
  assert.equal(battle.score, 70);
});

test("veteran units receive boosted combat stats", () => {
  const battle = new Battle();
  const regular = battle.spawnPlayer("infantry", 0);
  const veteran = battle.spawnPlayer("infantry", 1, true);

  assert.equal(veteran.maxHp, regular.maxHp * 1.5);
  assert.equal(veteran.speed, regular.speed * 1.5);
  assert.equal(veteran.attack, regular.attack * 1.5);
});

test("an enemy reaching the base records the breach and deals damage", () => {
  const battle = new Battle();
  const enemy = battle.spawnEnemy("enemyInfantry", 0);
  enemy.x = ARENA.left + 8;

  battle.update(0.01);

  assert.equal(battle.enemiesBreached, 1);
  assert.equal(battle.baseHp, 91);
  assert.equal(battle.units.includes(enemy), false);
});

test("projectiles retarget only units in their original lane", () => {
  const battle = new Battle();
  const archer = battle.spawnPlayer("archer", 0);
  archer.cooldown = 10;
  const fallenTarget = battle.spawnEnemy("enemyInfantry", 0);
  fallenTarget.dead = true;
  const sameLaneTarget = battle.spawnEnemy("enemyHeavy", 0);
  sameLaneTarget.x = archer.x + 120;
  const nearerOtherLane = battle.spawnEnemy("enemyInfantry", 1);
  nearerOtherLane.x = archer.x + 10;
  battle.projectiles.push({
    x: archer.x,
    y: archer.y,
    target: fallenTarget,
    targetSide: "enemy",
    lane: 0,
    damage: 10,
    speed: 360
  });

  battle.update(0.01);

  assert.equal(battle.projectiles[0].target, sameLaneTarget);
});
