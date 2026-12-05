// beacon-network.js — the 5 lost beacons: relighting one reveals its sector and unlocks a drive mode.
export function litBeaconCount(system) {
  return system.beacons.filter((b) => b.lit).length;
}

export function sectorRevealed(system, sector) {
  if (sector === 0) return true;
  const beacon = system.beacons[sector - 1];
  return beacon ? beacon.lit : false;
}

export function tryRelightBeacon(state, beacon) {
  if (beacon.lit) return { ok: false, reason: "already lit" };
  if (state.cores < 1) return { ok: false, reason: "needs 1 Beacon Core" };
  const d = Math.hypot(beacon.x - state.ship.x, beacon.y - state.ship.y);
  if (d > 150) return { ok: false, reason: "too far" };
  state.cores -= 1;
  beacon.lit = true;
  const unlockMap = { Drift: "drift", Boost: "boost", "Gravity Slingshot": "slingshot", "Ion Scoop": "scoop", "Beacon Jump": "jump" };
  state.ship.driveModes[unlockMap[beacon.driveUnlock]] = true;
  state.score += 600;
  return { ok: true, unlocked: beacon.driveUnlock };
}

export function drawBeacon(ctx, beacon, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  if (beacon.lit) {
    const beam = ctx.createLinearGradient(0, 0, 0, -340);
    beam.addColorStop(0, "rgba(255,220,120,0.75)");
    beam.addColorStop(1, "rgba(255,220,120,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(0, -340);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 90);
    glow.addColorStop(0, "rgba(255,230,150,0.8)");
    glow.addColorStop(1, "rgba(255,230,150,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-90, -90, 180, 180);
  }
  ctx.fillStyle = beacon.lit ? "#ffd23f" : "#5a6070";
  ctx.strokeStyle = "#1a1d2e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(12, 6);
  ctx.lineTo(7, 24);
  ctx.lineTo(-7, 24);
  ctx.lineTo(-12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = beacon.lit ? "#fff6c9" : "#2b2f3f";
  ctx.beginPath();
  ctx.arc(0, -8, 6 + (beacon.lit ? Math.sin(time * 4) * 1.2 : 0), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function nearestBeacon(system, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const b of system.beacons) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestDist) { bestDist = d; best = b; }
  }
  return { beacon: best, distance: bestDist };
}
