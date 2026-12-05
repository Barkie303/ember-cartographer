// shot-scenes.js — staged scenes for screenshots: dense cover, discovery, surface landing and finale.
import { addLogEntry, showDiscoveryCard } from "./discovery-log.js";
import { createExpedition } from "./surface-expedition.js";

export function stageShotScene(state, shotName) {
  const system = state.system;
  state.shotMode = shotName;
  state.sol = 14;
  state.samples = 9;
  state.cores = 2;
  state.ship.fuel = 68;
  state.ship.hull = 86;
  state.score = 2840;
  const logLines = [
    "Charted Vesperine — ocean world",
    "Orbit harvest: +3 samples",
    "First Lantern relit — DRIFT online",
    "Charted Ochre Veil — rich rim",
    "Rover back from Gloam: 3 samples",
    "Ion storm skirted at Thornbelt",
  ];
  logLines.forEach((line, i) => addLogEntry(state.log, 8 + i, line, i === 2 ? "beacon" : "info"));
  system.worlds.forEach((w, i) => { if (i < 9) w.scanned = true; });
  system.beacons[0].lit = true;
  system.beacons[1].lit = true;
  state.ship.driveModes.boost = true;

  if (shotName === "cover") {
    const anchor = system.worlds[7];
    const beacon = system.beacons[1];
    const midX = (anchor.x + beacon.x) / 2;
    const midY = (anchor.y + beacon.y) / 2;
    state.ship.x = midX - 60;
    state.ship.y = midY + 130;
    state.ship.vx = 150;
    state.ship.vy = -70;
    state.ship.thrusting = true;
    state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);
    state.ship.trail = [];
    for (let i = 1; i <= 14; i++) {
      state.ship.trail.push({ x: state.ship.x - i * 13, y: state.ship.y + i * 6, life: 1 - i * 0.05 });
    }
    state.camera.x = midX;
    state.camera.y = midY + 95;
    state.plannerTargetWorld = system.worlds[8];
  } else if (shotName === "discovery") {
    const target = system.worlds[4];
    target.scanned = false;
    target.scanProgress = 0.82;
    state.ship.x = target.x - target.radius - 170;
    state.ship.y = target.y + 120;
    state.ship.vx = 20;
    state.ship.vy = 0;
    state.ship.angle = -0.5;
    state.ship.thrusting = true;
    state.camera.x = target.x - 70;
    state.camera.y = target.y + 70;
    state.scanTarget = target;
    showDiscoveryCard(state.log, target, "+3 SAMPLES");
    addLogEntry(state.log, 14, "Charted " + target.name + " — scan done!", "beacon");
  } else if (shotName === "surface") {
    const world = system.worlds[3];
    world.scanned = true;
    state.expedition = createExpedition(world);
    state.expedition.rover.x = 520;
    state.expedition.samples[0].taken = true;
    state.expedition.samples[1].taken = true;
    state.expedition.collected = 2;
    state.expedition.timeLeft = 48;
    state.mode = "surface";
    addLogEntry(state.log, 14, "Rover on " + world.name + " — 2 samples aboard", "info");
  } else if (shotName === "finale") {
    system.beacons.forEach((b) => { b.lit = true; });
    system.worlds.forEach((w, i) => { if (i < 24) w.scanned = true; });
    state.ship.driveModes.slingshot = true;
    state.ship.driveModes.scoop = true;
    state.ship.driveModes.jump = true;
    state.samples = 14;
    state.cores = 0;
    state.score = 9120;
    const last = system.beacons[4];
    state.ship.x = last.x - 240;
    state.ship.y = last.y + 170;
    state.ship.vx = 80;
    state.ship.vy = -40;
    state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);
    state.ship.thrusting = true;
    state.ship.trail = [];
    for (let i = 1; i <= 12; i++) {
      state.ship.trail.push({ x: state.ship.x - i * 12, y: state.ship.y + i * 6, life: 1 - i * 0.06 });
    }
    state.camera.x = last.x - 60;
    state.camera.y = last.y + 60;
    state.plannerTargetWorld = null;
    addLogEntry(state.log, 15, "Last Lantern lit — 5 beacons burn!", "beacon");
    addLogEntry(state.log, 15, "Chart complete: 24 worlds. Go home!", "beacon");
    state.finaleBanner = true;
  }
}

export function shotNameFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get("shot");
}
