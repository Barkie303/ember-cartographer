// hazards.js — asteroid belts, ion storms, solar flares and the black hole that punish careless routes.
export function hazardAtPoint(system, x, y) {
  for (const h of system.hazards) {
    if (Math.hypot(h.x - x, h.y - y) < h.radius) return h;
  }
  const bh = system.blackHole;
  if (Math.hypot(bh.x - x, bh.y - y) < bh.radius * 2.6) return { kind: "blackhole", x: bh.x, y: bh.y, radius: bh.radius };
  return null;
}

export function applyHazardDamage(state, hazard, dt) {
  if (!hazard) return;
  if (hazard.kind === "asteroid") state.ship.hull = Math.max(0, state.ship.hull - dt * 3.2);
  if (hazard.kind === "storm") {
    state.ship.hull = Math.max(0, state.ship.hull - dt * 1.6);
    state.ship.fuel = Math.max(0, state.ship.fuel - dt * 1.1);
  }
  if (hazard.kind === "flare") state.ship.hull = Math.max(0, state.ship.hull - dt * 4.5);
  if (hazard.kind === "blackhole") {
    const dx = hazard.x - state.ship.x;
    const dy = hazard.y - state.ship.y;
    const d = Math.max(40, Math.hypot(dx, dy));
    state.ship.vx += (dx / d) * dt * 150;
    state.ship.vy += (dy / d) * dt * 150;
    if (d < hazard.radius) state.ship.hull = Math.max(0, state.ship.hull - dt * 12);
  }
}

export function drawHazardZone(ctx, hazard, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  if (hazard.kind === "asteroid") {
    ctx.fillStyle = "rgba(160,130,90,0.14)";
    ctx.beginPath();
    ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9a876";
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + hazard.phase;
      const rr = hazard.radius * (0.25 + ((i * 37) % 70) / 100);
      const x = Math.cos(a + time * 0.05) * rr;
      const y = Math.sin(a + time * 0.05) * rr;
      ctx.beginPath();
      ctx.arc(x, y, 3 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,200,120,0.5)";
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (hazard.kind === "storm") {
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, hazard.radius);
    g.addColorStop(0, "rgba(140,90,255,0.4)");
    g.addColorStop(1, "rgba(140,90,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(190,150,255,0.8)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, hazard.radius * (0.3 + i * 0.2), time * 0.6 + i, time * 0.6 + i + 2.2);
      ctx.stroke();
    }
  } else {
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, hazard.radius);
    g.addColorStop(0, "rgba(255,110,60,0.45)");
    g.addColorStop(1, "rgba(255,110,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffb84d";
    for (let i = 0; i < 12; i++) {
      const a = time * 0.8 + i * 0.52;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * hazard.radius * 0.55, Math.sin(a) * hazard.radius * 0.55, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBlackHole(ctx, bh, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  const glow = ctx.createRadialGradient(0, 0, bh.radius * 0.4, 0, 0, bh.radius * 2.4);
  glow.addColorStop(0, "rgba(120,90,255,0.35)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-bh.radius * 2.4, -bh.radius * 2.4, bh.radius * 4.8, bh.radius * 4.8);
  ctx.strokeStyle = "#c9b3ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, bh.radius * 1.5, bh.radius * 0.42, -0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#05030f";
  ctx.beginPath();
  ctx.arc(0, 0, bh.radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function hazardWarningText(hazard) {
  if (!hazard) return "";
  if (hazard.kind === "asteroid") return "⚠ ASTEROID BELT — hull scraping!";
  if (hazard.kind === "storm") return "⚠ ION STORM — fuel draining!";
  if (hazard.kind === "flare") return "⚠ SOLAR FLARE — hull burning!";
  return "⚠ BLACK HOLE GRAVITY — break away!";
}
