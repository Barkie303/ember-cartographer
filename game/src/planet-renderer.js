// planet-renderer.js — draws worlds as places: gradients, bands, craters, continents, ice caps, rings, terminators.
const KIND_PALETTES = {
  lava: { base: "#7a2a12", light: "#ffb066", dark: "#2b0f08", accent: "#ffd23f" },
  ocean: { base: "#14507e", light: "#7fd4ff", dark: "#08263f", accent: "#aef2c8" },
  desert: { base: "#a06a2c", light: "#ffd9a0", dark: "#4a2d10", accent: "#fff3d6" },
  ice: { base: "#8fc3d9", light: "#ffffff", dark: "#3a6a86", accent: "#dff7ff" },
  jungle: { base: "#1f6b3a", light: "#9be15d", dark: "#0c2f1a", accent: "#ffe08a" },
  crystal: { base: "#6a4aa8", light: "#e3b3ff", dark: "#241238", accent: "#9df2ff" },
  gas: { base: "#b07a3f", light: "#ffe6b0", dark: "#5a3418", accent: "#ffb0d9" },
  ruin: { base: "#6b6f7a", light: "#d8dce6", dark: "#26282f", accent: "#ffd23f" },
};

export function paletteForKind(kind) {
  return KIND_PALETTES[kind] || KIND_PALETTES.desert;
}

function seededDots(seed, count) {
  const dots = [];
  let s = Math.floor(seed * 100000) + 7;
  for (let i = 0; i < count; i++) {
    s = (s * 48271) % 2147483647;
    const a = (s % 628) / 100;
    s = (s * 48271) % 2147483647;
    const r = (s % 100) / 100;
    dots.push({ a, r });
  }
  return dots;
}

export function drawPlanet(ctx, world, sx, sy, time) {
  const pal = paletteForKind(world.kind);
  const r = world.radius;
  ctx.save();
  ctx.translate(sx, sy);
  const glow = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 2.1);
  glow.addColorStop(0, pal.light + "55");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
  if (world.hasRing) drawRingBack(ctx, r, pal);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  const body = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.15, 0, 0, r * 1.25);
  body.addColorStop(0, pal.light);
  body.addColorStop(0.45, pal.base);
  body.addColorStop(1, pal.dark);
  ctx.fillStyle = body;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  drawSurfaceDetail(ctx, world, pal, r, time);
  const term = ctx.createLinearGradient(-r, 0, r, 0);
  term.addColorStop(0, "rgba(0,0,0,0)");
  term.addColorStop(0.62, "rgba(0,0,0,0.08)");
  term.addColorStop(1, "rgba(2,2,12,0.72)");
  ctx.fillStyle = term;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = world.scanned ? "#ffe08a" : "rgba(200,220,255,0.55)";
  ctx.lineWidth = world.scanned ? 2.5 : 1.5;
  ctx.stroke();
  if (world.hasRing) drawRingFront(ctx, r, pal);
  ctx.restore();
}

function drawSurfaceDetail(ctx, world, pal, r, time) {
  ctx.fillStyle = pal.accent + "66";
  if (world.kind === "gas") {
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? pal.light + "55" : pal.dark + "66";
      ctx.fillRect(-r, i * r * 0.24 - r * 0.09, r * 2, r * 0.16);
    }
    ctx.fillStyle = "#ff7a59aa";
    ctx.beginPath();
    ctx.ellipse(r * 0.3, r * 0.18, r * 0.28, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const dots = seededDots(world.hueSeed, 14);
  for (const d of dots) {
    const x = Math.cos(d.a) * d.r * r * 0.8;
    const y = Math.sin(d.a) * d.r * r * 0.75;
    const dr = r * (0.07 + d.r * 0.13);
    ctx.fillStyle = pal.accent + "59";
    ctx.beginPath();
    ctx.arc(x, y, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.dark + "88";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  if (world.kind === "ice") {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.86, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, r * 0.88, r * 0.45, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.kind === "lava") {
    ctx.strokeStyle = "#ffd23fcc";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.7 + i * r * 0.3, -r * 0.4);
      ctx.lineTo(-r * 0.5 + i * r * 0.28, 0);
      ctx.lineTo(-r * 0.65 + i * r * 0.3, r * 0.45);
      ctx.stroke();
    }
  }
  if (world.kind === "ocean" || world.kind === "jungle") {
    ctx.fillStyle = world.kind === "ocean" ? "#2f9e6e99" : "#0f4d2a99";
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, -r * 0.1, r * 0.42, r * 0.28, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.35, r * 0.3, r * 0.3, r * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.3, r * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawRingBack(ctx, r, pal) {
  ctx.save();
  ctx.rotate(-0.32);
  ctx.strokeStyle = pal.accent + "88";
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRingFront(ctx, r, pal) {
  ctx.save();
  ctx.rotate(-0.32);
  ctx.strokeStyle = pal.accent + "cc";
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, 0, Math.PI);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.8, r * 0.47, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawShipSilhouette(ctx, sx, sy, angle, thrusting, time) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);
  if (thrusting) {
    const flick = 26 + Math.sin(time * 34) * 7;
    const flame = ctx.createLinearGradient(-18, 0, -18 - flick, 0);
    flame.addColorStop(0, "#fff3b0");
    flame.addColorStop(0.4, "#ff9f43");
    flame.addColorStop(1, "rgba(255,80,40,0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-16, -7);
    ctx.lineTo(-18 - flick, 0);
    ctx.lineTo(-16, 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(-22, -26);
  ctx.lineTo(-14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, 16);
  ctx.lineTo(-22, 26);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  const hullGrad = ctx.createLinearGradient(-20, 0, 30, 0);
  hullGrad.addColorStop(0, "#8a5a2b");
  hullGrad.addColorStop(0.5, "#ffd9a0");
  hullGrad.addColorStop(1, "#fff3d6");
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(10, -11);
  ctx.lineTo(-18, -9);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-18, 9);
  ctx.lineTo(10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#3a2410";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#9df2ff";
  ctx.beginPath();
  ctx.ellipse(12, 0, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#14507e";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ff5964";
  ctx.beginPath();
  ctx.arc(-19, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDyingSun(ctx, sx, sy, radius, sunHealth, time) {
  ctx.save();
  ctx.translate(sx, sy);
  const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 3.4);
  glow.addColorStop(0, "rgba(255,190,90,0.55)");
  glow.addColorStop(0.5, "rgba(255,120,60,0.18)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 3.4, -radius * 3.4, radius * 6.8, radius * 6.8);
  const body = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.1, 0, 0, radius);
  body.addColorStop(0, "#fff6c9");
  body.addColorStop(0.55, sunHealth > 0.35 ? "#ffb84d" : "#ff7a59");
  body.addColorStop(1, "#a63d1f");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,220,150,0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
