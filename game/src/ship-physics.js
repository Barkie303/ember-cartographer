// ship-physics.js — thrust, drift, fuel burn and drive modes for the Ember Moth.
export function createShip() {
  return {
    x: 3380, y: 2740, vx: 0, vy: 0, angle: -0.6,
    fuel: 100, maxFuel: 100, hull: 100, maxHull: 100,
    thrusting: false, thrustPower: 1, tankLevel: 0, thrusterLevel: 0,
    driveModes: { drift: true, boost: false, slingshot: false, scoop: false, jump: false },
    trail: [],
  };
}

export function fuelCostForDistance(distance, ship) {
  const efficiency = 1 - ship.thrusterLevel * 0.09;
  return Math.max(0.4, distance * 0.011 * efficiency);
}

export function applyThrust(ship, input, dt) {
  ship.thrusting = false;
  let ax = 0;
  let ay = 0;
  const power = 260 * (1 + ship.thrusterLevel * 0.18) * (input.boost && ship.driveModes.boost ? 2.1 : 1);
  if (input.left) ax -= power;
  if (input.right) ax += power;
  if (input.up) ay -= power;
  if (input.down) ay += power;
  if (input.courseX !== null && input.courseY !== null) {
    const dx = input.courseX - ship.x;
    const dy = input.courseY - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) { ax += (dx / d) * power; ay += (dy / d) * power; }
  }
  if (ax !== 0 || ay !== 0) {
    ship.thrusting = true;
    const burn = dt * (input.boost && ship.driveModes.boost ? 4.2 : 1.55);
    ship.fuel = Math.max(0, ship.fuel - burn);
  }
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const drag = ship.driveModes.drift ? 0.55 : 1.4;
  ship.vx -= ship.vx * drag * dt * 0.28;
  ship.vy -= ship.vy * drag * dt * 0.28;
  const speed = Math.hypot(ship.vx, ship.vy);
  const maxSpeed = input.boost && ship.driveModes.boost ? 520 : 310;
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (speed > 8) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  if (ship.trail.length > 46) ship.trail.shift();
  for (const p of ship.trail) p.life -= dt * 1.6;
  ship.trail = ship.trail.filter((p) => p.life > 0);
}

export function applyGravitySlingshot(ship, body, dt) {
  if (!ship.driveModes.slingshot) return;
  const dx = body.x - ship.x;
  const dy = body.y - ship.y;
  const d = Math.max(60, Math.hypot(dx, dy));
  if (d < body.radius * 4.2) {
    const pull = (26000 / (d * d)) * dt * 60;
    ship.vx += (dx / d) * pull * 0.016;
    ship.vy += (dy / d) * pull * 0.016;
  }
}

export function scoopIonFuel(ship, dt) {
  if (!ship.driveModes.scoop) return 0;
  const gained = dt * 0.55;
  ship.fuel = Math.min(ship.maxFuel, ship.fuel + gained);
  return gained;
}

export function beaconJump(ship, beacon) {
  if (!ship.driveModes.jump || !beacon.lit) return false;
  if (ship.fuel < 12) return false;
  ship.fuel -= 12;
  ship.x = beacon.x + 90;
  ship.y = beacon.y + 40;
  ship.vx = 0;
  ship.vy = 0;
  ship.trail.length = 0;
  return true;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
