// surface-expedition.js — land the rover on a scanned world: collect samples, dodge hazards, return to the ship.
import { paletteForKind } from "./planet-renderer.js";

export function createExpedition(world) {
  const samples = [];
  for (let i = 0; i < world.sampleStock + 2; i++) {
    samples.push({ x: 180 + i * 150, y: 520 - (i % 3) * 40, taken: false });
  }
  return {
    world,
    rover: { x: 120, y: 540, vx: 0, angle: 0, hull: 100 },
    samples,
    hazards: [
      { x: 420, y: 545, kind: "crevasse" },
      { x: 760, y: 540, kind: "geyser" },
      { x: 1040, y: 548, kind: "crevasse" },
    ],
    collected: 0,
    timeLeft: 75,
    done: false,
  };
}

export function updateExpedition(exp, input, dt, treadsLevel) {
  if (exp.done) return;
  const speed = 190 + treadsLevel * 45;
  if (input.left) exp.rover.vx = -speed;
  else if (input.right) exp.rover.vx = speed;
  else exp.rover.vx = 0;
  exp.rover.x = Math.max(40, Math.min(1240, exp.rover.x + exp.rover.vx * dt));
  exp.rover.angle = exp.rover.vx !== 0 ? (exp.rover.vx > 0 ? 0.06 : -0.06) : 0;
  exp.timeLeft -= dt;
  for (const s of exp.samples) {
    if (!s.taken && Math.abs(s.x - exp.rover.x) < 34) {
      s.taken = true;
      exp.collected += 1;
    }
  }
  for (const h of exp.hazards) {
    if (Math.abs(h.x - exp.rover.x) < 26) exp.rover.hull = Math.max(0, exp.rover.hull - dt * 9);
  }
  if (exp.rover.x < 70 && exp.collected > 0) exp.done = true;
  if (exp.timeLeft <= 0) exp.done = true;
  if (exp.rover.hull <= 0) exp.done = true;
}

export function drawSurfaceExpedition(ctx, exp, time, W, H) {
  const pal = paletteForKind(exp.world.kind);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0a1030");
  sky.addColorStop(0.55, "#2b1f4d");
  sky.addColorStop(1, pal.dark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.4 + ((i * 13) % 60) / 100;
    ctx.fillRect((i * 173) % W, (i * 97) % 300, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.light;
  ctx.beginPath();
  ctx.arc(860, 150, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.arc(882, 140, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd9a0";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EMBER MOTH IN ORBIT", 860, 242);
  ctx.fillStyle = pal.base;
  ctx.beginPath();
  ctx.moveTo(0, 500);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 500 - Math.sin(x * 0.01 + 2) * 26);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.dark + "cc";
  ctx.fillRect(0, 560, W, H - 560);
  ctx.fillStyle = pal.accent;
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    ctx.arc((i * 211) % W, 520 + (i % 4) * 22, 4 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const h of exp.hazards) {
    if (h.kind === "crevasse") {
      ctx.fillStyle = "#05030f";
      ctx.beginPath();
      ctx.ellipse(h.x, h.y + 18, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ff5964";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = "#9df2ff";
      const jet = 40 + Math.sin(time * 6 + h.x) * 14;
      ctx.fillRect(h.x - 5, h.y - jet, 10, jet);
      ctx.beginPath();
      ctx.arc(h.x, h.y - jet, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const s of exp.samples) {
    if (s.taken) continue;
    ctx.fillStyle = "#7CFC9B";
    ctx.save();
    ctx.translate(s.x, s.y - 8 + Math.sin(time * 3 + s.x) * 3);
    ctx.rotate(0.78);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(s.x - 12, s.y - 22, 24, 24);
  }
  drawRover(ctx, exp.rover, time);
  ctx.fillStyle = "#ffd9a0";
  ctx.fillRect(38, 430, 8, 120);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("LANDER →", 52, 425);
}

function drawRover(ctx, rover, time) {
  ctx.save();
  ctx.translate(rover.x, rover.y);
  ctx.rotate(rover.angle);
  ctx.fillStyle = "#ffd9a0";
  ctx.fillRect(-26, -22, 52, 20);
  ctx.strokeStyle = "#3a2410";
  ctx.lineWidth = 2;
  ctx.strokeRect(-26, -22, 52, 20);
  ctx.fillStyle = "#9df2ff";
  ctx.fillRect(-6, -34, 16, 12);
  ctx.strokeRect(-6, -34, 16, 12);
  ctx.fillStyle = "#2b2f3f";
  for (const wx of [-18, 0, 18]) {
    ctx.beginPath();
    ctx.arc(wx, 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd9a0";
    ctx.stroke();
  }
  ctx.fillStyle = "#ff5964";
  ctx.beginPath();
  ctx.arc(22, -26, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
