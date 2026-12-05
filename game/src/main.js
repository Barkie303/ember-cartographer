// main.js — Ember Cartographer's beating heart: the frame loop, camera chase, scan/harvest updates and every scene draw call.
import { generateStarSystem, nearestWorld, sectorNameOf } from "./star-system-generator.js";
import { createShip, applyThrust, applyGravitySlingshot, scoopIonFuel, beaconJump, shipSpeed } from "./ship-physics.js";
import { drawPlanet, drawShipSilhouette, drawDyingSun } from "./planet-renderer.js";
import { createDiscoveryLog, addLogEntry, showDiscoveryCard, updateDiscoveryCard, chartedCount, drawDiscoveryLogPanel, drawDiscoveryCard } from "./discovery-log.js";
import { createRoutePlanner, planRouteTo, clearRoute, drawRouteLine, drawRouteReadout } from "./route-planner.js";
import { litBeaconCount, sectorRevealed, tryRelightBeacon, drawBeacon, nearestBeacon } from "./beacon-network.js";
import { hazardAtPoint, applyHazardDamage, drawHazardZone, drawBlackHole, hazardWarningText } from "./hazards.js";
import { createExpedition, updateExpedition, drawSurfaceExpedition } from "./surface-expedition.js";
import { tradeAtStation, drawStation, drawTradePanel } from "./station-trade.js";
import { checkEnding, computeScore, drawEndingOverlay } from "./endings.js";
import { drawResourceBar, drawMinimap, drawPromptBar, drawDriveBadges } from "./hud-panels.js";
import { createAudioSynth, playScanPing, playDiscoveryChime, playThrustLoop, playAlarm, playBeaconLit, playSamplePickup, toggleMute } from "./audio-synth.js";
import { createInputState, bindInputControls, consumeClick } from "./input-controls.js";
import { stageShotScene, shotNameFromQuery } from "./shot-scenes.js";

const W = 1280;
const H = 720;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = W;
canvas.height = H;

function createGameState(seed) {
  return {
    system: generateStarSystem(seed),
    ship: createShip(),
    log: createDiscoveryLog(),
    planner: createRoutePlanner(),
    synth: createAudioSynth(),
    input: createInputState(),
    camera: { x: 3380, y: 2740 },
    sol: 0,
    solLimit: 40,
    samples: 2,
    cores: 1,
    score: 0,
    scannerLevel: 0,
    treadsLevel: 0,
    mode: "space",
    expedition: null,
    scanTarget: null,
    scanPingTimer: 0,
    thrustSoundTimer: 0,
    paused: false,
    ending: null,
    message: "",
    messageTimer: 0,
    tradeOpen: false,
    time: 0,
    shotMode: null,
    finaleBanner: false,
    plannerTargetWorld: null,
    stars: buildStarfield(),
  };
}

function buildStarfield() {
  const stars = [];
  let s = 1234567;
  for (let i = 0; i < 340; i++) {
    s = (s * 48271) % 2147483647;
    const x = s % 6000;
    s = (s * 48271) % 2147483647;
    const y = s % 6000;
    s = (s * 48271) % 2147483647;
    stars.push({ x, y, r: 1 + (s % 3), tw: (s % 100) / 100 });
  }
  return stars;
}

let state = createGameState(20261205);
addLogEntry(state.log, 0, "Ember Moth launched. Chart 30 worlds!", "info");
addLogEntry(state.log, 0, "Relight 5 beacons before Sol 40.", "beacon");

function toScreen(wx, wy) {
  return { x: wx - state.camera.x + W / 2, y: wy - state.camera.y + H / 2 };
}
function toWorld(sx, sy) {
  return { x: sx + state.camera.x - W / 2, y: sy + state.camera.y - H / 2 };
}

function setMessage(text) {
  state.message = text;
  state.messageTimer = 3.2;
}

bindInputControls(state.input, canvas, (code) => {
  if (code === "KeyP") state.paused = !state.paused;
  if (code === "KeyR") restartGame();
  if (code === "KeyM") setMessage(toggleMute(state.synth) ? "Sound off" : "Sound on");
  if (code === "KeyE") handleInteract();
  if (code === "KeyL") handleLand();
  if (code === "KeyJ") handleBeaconJump();
  if (state.tradeOpen) {
    const tradeKeys = { Digit1: "fuel", Digit2: "repair", Digit3: "core", Digit4: "tank", Digit5: "scanner", Digit6: "thrusters", Digit7: "treads" };
    if (tradeKeys[code]) setMessage(tradeAtStation(state, tradeKeys[code]));
  }
});

function restartGame() {
  const synth = state.synth;
  state = createGameState(20261205);
  state.synth = synth;
  addLogEntry(state.log, 0, "New voyage. The sun waits for no one.", "info");
}

function handleInteract() {
  if (state.mode !== "space") return;
  const nb = nearestBeacon(state.system, state.ship.x, state.ship.y);
  if (nb.distance < 170 && !nb.beacon.lit) {
    const result = tryRelightBeacon(state, nb.beacon);
    if (result.ok) {
      playBeaconLit(state.synth);
      addLogEntry(state.log, state.sol, nb.beacon.name + " relit — " + result.unlocked + " unlocked!", "beacon");
      setMessage(nb.beacon.name + " burns again! " + result.unlocked + " drive online.");
    } else {
      setMessage(nb.beacon.name + ": " + result.reason + " (forge cores at Hearth Station)");
    }
    return;
  }
  const stationDist = Math.hypot(state.system.station.x - state.ship.x, state.system.station.y - state.ship.y);
  if (stationDist < 190) {
    state.tradeOpen = !state.tradeOpen;
    setMessage(state.tradeOpen ? "Docked at Hearth Station — keys 1-7 trade" : "Undocked. Fair winds, cartographer.");
    return;
  }
  setMessage("Fly to a beacon or Hearth Station, then press E");
}

function handleLand() {
  if (state.mode !== "space") return;
  const nw = nearestWorld(state.system, state.ship.x, state.ship.y);
  if (nw.world && nw.world.scanned && nw.distance < nw.world.radius + 130) {
    state.expedition = createExpedition(nw.world);
    state.mode = "surface";
    addLogEntry(state.log, state.sol, "Rover landed on " + nw.world.name, "info");
    setMessage("Drive with ← →, collect samples, return to the lander");
  } else {
    setMessage("Scan a world first, then press L in orbit to land");
  }
}

function handleBeaconJump() {
  const nb = nearestBeacon(state.system, state.ship.x, state.ship.y);
  const lit = state.system.beacons.filter((b) => b.lit);
  if (lit.length === 0) { setMessage("Beacon Jump needs a lit beacon"); return; }
  const target = lit[(lit.indexOf(nb.beacon) + 1) % lit.length] || lit[0];
  if (beaconJump(state.ship, target)) {
    playBeaconLit(state.synth);
    setMessage("Beacon Jump → " + target.name);
  } else {
    setMessage("Beacon Jump needs 12 fuel and the Jump drive");
  }
}

function updateScanning(dt) {
  const nw = nearestWorld(state.system, state.ship.x, state.ship.y);
  state.scanTarget = null;
  if (!nw.world || nw.world.scanned) return;
  const range = nw.world.radius + 150;
  if (nw.distance > range) return;
  state.scanTarget = nw.world;
  const rate = dt * (0.34 + state.scannerLevel * 0.16);
  nw.world.scanProgress = Math.min(1, nw.world.scanProgress + rate);
  state.scanPingTimer -= dt;
  if (state.scanPingTimer <= 0) {
    playScanPing(state.synth);
    state.scanPingTimer = 0.45;
  }
  if (nw.world.scanProgress >= 1) {
    nw.world.scanned = true;
    const gained = Math.max(1, Math.round(nw.world.richness * 1.6));
    state.samples += gained;
    state.score += Math.round(180 * nw.world.richness);
    playDiscoveryChime(state.synth);
    showDiscoveryCard(state.log, nw.world, "+" + gained + " SAMPLES");
    addLogEntry(state.log, state.sol, "Charted " + nw.world.name + " — +" + gained + " samples", "info");
    setMessage(nw.world.name + " charted! Press L to land the rover");
  }
}

function updateOrbitHarvest(dt) {
  const nw = nearestWorld(state.system, state.ship.x, state.ship.y);
  if (!nw.world || !nw.world.scanned) return;
  const ringDist = nw.world.radius + 62;
  if (Math.abs(nw.distance - ringDist) < 26) {
    nw.world.orbitHarvest += dt;
    if (nw.world.orbitHarvest >= 3) {
      nw.world.orbitHarvest = 0;
      state.samples += 1;
      state.score += 40;
      playSamplePickup(state.synth);
      addLogEntry(state.log, state.sol, "Orbit harvest at " + nw.world.name + ": +1 sample", "info");
    }
  }
}

function updateSpace(dt) {
  state.sol += dt * 0.055;
  const click = consumeClick(state.input);
  if (click) {
    const wp = toWorld(click.x, click.y);
    const nw = nearestWorld(state.system, wp.x, wp.y);
    if (nw.world && nw.distance < nw.world.radius + 70) {
      planRouteTo(state.planner, state.ship, nw.world);
      state.input.courseX = state.planner.courseX;
      state.input.courseY = state.planner.courseY;
    } else {
      state.input.courseX = wp.x;
      state.input.courseY = wp.y;
      clearRoute(state.planner);
    }
  }
  if (state.planner.target) {
    const d = Math.hypot(state.planner.target.world.x - state.ship.x, state.planner.target.world.y - state.ship.y);
    if (d < state.planner.target.world.radius + 90) {
      state.input.courseX = null;
      state.input.courseY = null;
    }
  }
  applyThrust(state.ship, state.input, dt);
  applyGravitySlingshot(state.ship, state.system.sun, dt);
  scoopIonFuel(state.ship, dt);
  state.ship.x = Math.max(60, Math.min(5940, state.ship.x));
  state.ship.y = Math.max(60, Math.min(5940, state.ship.y));
  const hazard = hazardAtPoint(state.system, state.ship.x, state.ship.y);
  applyHazardDamage(state, hazard, dt);
  if (hazard && Math.random() < dt * 2) playAlarm(state.synth);
  state.currentHazard = hazard;
  if (state.ship.thrusting) {
    state.thrustSoundTimer -= dt;
    if (state.thrustSoundTimer <= 0) { playThrustLoop(state.synth); state.thrustSoundTimer = 0.16; }
  }
  updateScanning(dt);
  updateOrbitHarvest(dt);
  state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 3.2);
  state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 3.2);
  state.score = computeScore(state);
  const ending = checkEnding(state);
  if (ending) state.ending = ending;
}

function updateSurface(dt) {
  if (!state.expedition) { state.mode = "space"; return; }
  const before = state.expedition.collected;
  updateExpedition(state.expedition, state.input, dt, state.treadsLevel);
  if (state.expedition.collected > before) playSamplePickup(state.synth);
  if (state.expedition.done) {
    const exp = state.expedition;
    state.samples += exp.collected;
    state.score += exp.collected * 60;
    if (exp.collected >= 3) {
      state.cores += 1;
      addLogEntry(state.log, state.sol, "Rover haul: " + exp.collected + " samples + 1 core!", "beacon");
    } else {
      addLogEntry(state.log, state.sol, "Rover returned from " + exp.world.name + ": " + exp.collected + " samples", "info");
    }
    exp.world.landed = true;
    state.expedition = null;
    state.mode = "space";
    setMessage("Rover home. Samples banked: +" + exp.collected);
  }
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#0a0e2a");
  grad.addColorStop(0.5, "#121038");
  grad.addColorStop(1, "#070812");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawNebula(0.35, "#3b2a6b", 420);
  drawNebula(0.22, "#7a3b5e", 320);
  drawNebula(0.5, "#1d4e6b", 260);
  for (const star of state.stars) {
    const sx = star.x - state.camera.x * 0.85 + W / 2;
    const sy = star.y - state.camera.y * 0.85 + H / 2;
    if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
    ctx.globalAlpha = 0.45 + Math.sin(state.time * 2 + star.tw * 9) * 0.3;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(sx, sy, star.r, star.r);
  }
  ctx.globalAlpha = 1;
}

function drawNebula(parallax, color, radius) {
  const cx = W / 2 - (state.camera.x - 3000) * parallax * 0.12;
  const cy = H / 2 - (state.camera.y - 3000) * parallax * 0.12;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
  g.addColorStop(0, color + "66");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

function drawSectorRings() {
  const c = toScreen(3000, 3000);
  ctx.save();
  ctx.strokeStyle = "rgba(160,180,255,0.16)";
  ctx.lineWidth = 1.5;
  for (let s = 1; s <= 5; s++) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, 520 + s * 430, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScanRing(world) {
  const p = toScreen(world.x, world.y);
  ctx.save();
  ctx.strokeStyle = "#9df2ff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, world.radius + 42, -Math.PI / 2, -Math.PI / 2 + world.scanProgress * Math.PI * 2);
  ctx.stroke();
  const sweep = state.time * 2.4;
  ctx.strokeStyle = "rgba(157,242,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(sweep) * (world.radius + 42), p.y + Math.sin(sweep) * (world.radius + 42));
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(5,6,18,0.9)";
  ctx.lineWidth = 4;
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.strokeText("SCANNING " + Math.round(world.scanProgress * 100) + "%", p.x, p.y + world.radius + 78);
  ctx.fillText("SCANNING " + Math.round(world.scanProgress * 100) + "%", p.x, p.y + world.radius + 78);
  ctx.restore();
}

function drawWorldLabels() {
  ctx.save();
  ctx.textAlign = "center";
  const drawnLabels = [];
  for (const w of state.system.worlds) {
    const p = toScreen(w.x, w.y);
    if (p.x < -160 || p.x > W + 160 || p.y < -160 || p.y > H + 160) continue;
    const labelY = p.y + w.radius + 24;
    const collides = drawnLabels.some((d) => Math.abs(d.x - p.x) < 110 && Math.abs(d.y - labelY) < 22);
    if (!collides) {
      drawnLabels.push({ x: p.x, y: labelY });
      ctx.fillStyle = w.scanned ? "#ffe6b0" : "#cfe0ff";
      ctx.font = "bold 15px Verdana, sans-serif";
      ctx.strokeStyle = "rgba(5,6,18,0.85)";
      ctx.lineWidth = 4;
      ctx.strokeText(w.scanned ? "✓ " + w.name : w.name, p.x, labelY);
      ctx.fillText(w.scanned ? "✓ " + w.name : w.name, p.x, labelY);
    }
    if (w.scanned) {
      ctx.strokeStyle = "rgba(255,217,160,0.5)";
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, w.radius + 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

function drawHomeDock() {
  const p = toScreen(state.system.home.x, state.system.home.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = "#7CFC9B";
  ctx.lineWidth = 3;
  ctx.strokeRect(-22, -16, 44, 32);
  ctx.fillStyle = "#7CFC9B";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HOME DOCK", 0, 34);
  ctx.restore();
}

function drawSpaceScene() {
  drawBackground();
  drawSectorRings();
  for (const h of state.system.hazards) {
    const p = toScreen(h.x, h.y);
    if (p.x > -h.radius - 60 && p.x < W + h.radius + 60 && p.y > -h.radius - 60 && p.y < H + h.radius + 60) {
      drawHazardZone(ctx, h, p.x, p.y, state.time);
    }
  }
  const bh = toScreen(state.system.blackHole.x, state.system.blackHole.y);
  drawBlackHole(ctx, state.system.blackHole, bh.x, bh.y, state.time);
  const sunP = toScreen(state.system.sun.x, state.system.sun.y);
  drawDyingSun(ctx, sunP.x, sunP.y, state.system.sun.radius, 1 - state.sol / state.solLimit, state.time);
  ctx.fillStyle = "#ffe6b0";
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THE DYING SUN", sunP.x, sunP.y + state.system.sun.radius + 26);
  for (const b of state.system.beacons) {
    const p = toScreen(b.x, b.y);
    drawBeacon(ctx, b, p.x, p.y, state.time);
    ctx.fillStyle = b.lit ? "#ffd23f" : "#aab4cc";
    ctx.font = "bold 14px Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((b.lit ? "✦ " : "◇ ") + b.name, p.x, p.y + 46);
  }
  const st = toScreen(state.system.station.x, state.system.station.y);
  drawStation(ctx, state.system.station, st.x, st.y, state.time);
  drawHomeDock();
  drawRouteLine(ctx, state.ship, state.planner, toScreen);
  for (const w of state.system.worlds) {
    const p = toScreen(w.x, w.y);
    if (p.x < -220 || p.x > W + 220 || p.y < -220 || p.y > H + 220) continue;
    if (!sectorRevealed(state.system, w.sector) && !state.shotMode) {
      ctx.fillStyle = "rgba(10,12,30,0.55)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, w.radius + 8, 0, Math.PI * 2);
      ctx.fill();
    }
    drawPlanet(ctx, w, p.x, p.y, state.time);
  }
  drawWorldLabels();
  if (state.scanTarget) drawScanRing(state.scanTarget);
  ctx.save();
  for (const t of state.ship.trail) {
    const p = toScreen(t.x, t.y);
    ctx.fillStyle = "rgba(255,180,90," + Math.max(0, t.life * 0.5) + ")";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4 + t.life * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const shipP = toScreen(state.ship.x, state.ship.y);
  drawShipSilhouette(ctx, shipP.x, shipP.y, state.ship.angle, state.ship.thrusting || state.shotMode === "cover" || state.shotMode === "finale", state.time);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EMBER MOTH", shipP.x, shipP.y - 34);
}

function drawFinaleChartOverlay() {
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.88)";
  ctx.fillRect(330, 96, 620, 150);
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 3;
  ctx.strokeRect(330, 96, 620, 150);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.fillText("✦ ALL FIVE LANTERNS LIT ✦", W / 2, 126);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px Georgia, serif";
  ctx.fillText("The chart is complete — head home!", W / 2, 160);
  ctx.fillStyle = "#9df2ff";
  ctx.font = "16px Verdana, sans-serif";
  ctx.fillText("24 worlds charted · every sector revealed · HOME DOCK awaits", W / 2, 188);
  ctx.strokeStyle = "#7CFC9B";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(390, 222);
  ctx.lineTo(560, 205);
  ctx.lineTo(700, 222);
  ctx.lineTo(890, 205);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function currentPrompt() {
  if (state.messageTimer > 0 && state.message) return state.message;
  if (state.mode === "surface") return "← → drive rover · collect ◆ samples · return to LANDER · avoid red hazards";
  const warn = hazardWarningText(state.currentHazard);
  if (warn) return warn;
  if (state.scanTarget) return "Hold position — scanning " + state.scanTarget.name + "…";
  const nw = nearestWorld(state.system, state.ship.x, state.ship.y);
  if (nw.world && nw.world.scanned && nw.distance < nw.world.radius + 130) return "Press L to land the rover on " + nw.world.name + " · orbit ring harvests samples";
  const nb = nearestBeacon(state.system, state.ship.x, state.ship.y);
  if (nb.distance < 170 && !nb.beacon.lit) return "Press E to relight " + nb.beacon.name + " (needs 1 core — you have " + state.cores + ")";
  const stationDist = Math.hypot(state.system.station.x - state.ship.x, state.system.station.y - state.ship.y);
  if (stationDist < 190) return "Press E to dock at Hearth Station — trade samples for fuel, cores, upgrades";
  return "WASD fly · click a world for route + fuel cost · E interact · L land · J jump · P pause";
}

function drawHud() {
  drawResourceBar(ctx, state, W);
  drawMinimap(ctx, state, W - 236, 96, 224);
  drawDiscoveryLogPanel(ctx, state.log, 12, H - 232, 360, 220);
  drawDriveBadges(ctx, state, 386, H - 34);
  drawRouteReadout(ctx, state.planner, 386, 96);
  if (state.mode === "surface" && state.expedition) {
    ctx.save();
    ctx.fillStyle = "rgba(10,14,34,0.9)";
    ctx.fillRect(386, 96, 330, 86);
    ctx.strokeStyle = "#7CFC9B";
    ctx.lineWidth = 2;
    ctx.strokeRect(386, 96, 330, 86);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px Verdana, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("ROVER ON " + state.expedition.world.name.toUpperCase(), 398, 122);
    ctx.font = "15px Verdana, sans-serif";
    ctx.fillText("Samples aboard: " + state.expedition.collected + " · Time " + Math.ceil(state.expedition.timeLeft) + "s", 398, 146);
    ctx.fillText("Rover hull: " + Math.round(state.expedition.rover.hull) + "%", 398, 168);
    ctx.restore();
  }
  if (state.tradeOpen) drawTradePanel(ctx, state, W / 2 - 180, 120);
  drawDiscoveryCard(ctx, state.log, W / 2, 222);
  if (state.finaleBanner) drawFinaleChartOverlay();
  drawPromptBar(ctx, currentPrompt(), W, H);
  if (state.paused) {
    ctx.save();
    ctx.fillStyle = "rgba(6,8,22,0.6)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED — press P to fly on", W / 2, H / 2);
    ctx.restore();
  }
  if (state.ending) drawEndingOverlay(ctx, state.ending, state, W, H);
}

function drawTitleHint() {
  if (state.sol > 1.2 || state.shotMode) return;
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.88)";
  ctx.fillRect(W / 2 - 320, 110, 640, 120);
  ctx.strokeStyle = "#ffd9a0";
  ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - 320, 110, 640, 120);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Georgia, serif";
  ctx.fillText("Chart 30 worlds. Relight 5 beacons. Beat the dark.", W / 2, 148);
  ctx.fillStyle = "#9df2ff";
  ctx.font = "15px Verdana, sans-serif";
  ctx.fillText("Fly to a world and hold still to scan it. Land the rover for samples.", W / 2, 176);
  ctx.fillText("Trade at Hearth Station. Return home lit, or escape with 20+ worlds.", W / 2, 200);
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  if (!state.paused && !state.ending) {
    state.time += dt;
    if (state.shotMode) {
      // Staged screenshot scenes stay frozen so the frame reads exactly as composed.
    } else {
      updateDiscoveryCard(state.log, dt);
      if (state.messageTimer > 0) state.messageTimer -= dt;
      if (state.mode === "space") updateSpace(dt);
      else updateSurface(dt);
    }
  }
  if (state.mode === "surface" && state.expedition) {
    drawSurfaceExpedition(ctx, state.expedition, state.time, W, H);
  } else {
    drawSpaceScene();
  }
  drawHud();
  drawTitleHint();
  requestAnimationFrame(frame);
}

const shot = shotNameFromQuery();
if (shot) {
  stageShotScene(state, shot);
  if (state.plannerTargetWorld) planRouteTo(state.planner, state.ship, state.plannerTargetWorld);
  state.time = 3.7;
  state.camera.x = state.camera.x;
  state.camera.y = state.camera.y;
}
requestAnimationFrame(frame);
