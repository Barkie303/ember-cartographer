// hud-panels.js — big readable instruments: resources, sol timer, score, minimap and prompts.
import { chartedCount } from "./discovery-log.js";
import { litBeaconCount } from "./beacon-network.js";
import { paletteForKind } from "./planet-renderer.js";

export function drawResourceBar(ctx, state, W) {
  const ship = state.ship;
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.9)";
  ctx.fillRect(12, 10, W - 24, 74);
  ctx.strokeStyle = "#ffd9a0";
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 10, W - 24, 74);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd9a0";
  ctx.font = "bold 19px Georgia, serif";
  ctx.fillText("EMBER CARTOGRAPHER", 24, 36);
  ctx.fillStyle = "#9df2ff";
  ctx.font = "13px Verdana, sans-serif";
  ctx.fillText("30 worlds · 5 lost beacons · one dying sun", 24, 56);
  const items = [
    ["FUEL", Math.round(ship.fuel) + "/" + ship.maxFuel, ship.fuel < 22 ? "#ff5964" : "#7CFC9B"],
    ["HULL", Math.round(ship.hull) + "%", ship.hull < 30 ? "#ff5964" : "#eaf2ff"],
    ["SAMPLES", String(state.samples), "#7CFC9B"],
    ["CORES", String(state.cores), "#ffd23f"],
    ["WORLDS", chartedCount(state.system) + "/30", "#ffffff"],
    ["BEACONS", litBeaconCount(state.system) + "/5", "#ffd23f"],
    ["SOL", Math.floor(state.sol) + "/" + state.solLimit, "#ffb84d"],
    ["SCORE", String(state.score), "#ffffff"],
  ];
  items.forEach((item, i) => {
    const x = 420 + i * 104;
    ctx.fillStyle = "#8fa3c8";
    ctx.font = "bold 12px Verdana, sans-serif";
    ctx.fillText(item[0], x, 32);
    ctx.fillStyle = item[2];
    ctx.font = "bold 24px Verdana, sans-serif";
    ctx.fillText(item[1], x, 62);
  });
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(420, 68, 180, 8);
  ctx.fillStyle = ship.fuel < 22 ? "#ff5964" : "#7CFC9B";
  ctx.fillRect(420, 68, 180 * Math.max(0, ship.fuel / ship.maxFuel), 8);
  ctx.restore();
}

export function drawMinimap(ctx, state, x, y, size) {
  const system = state.system;
  const scale = size / system.worldSize;
  ctx.save();
  ctx.fillStyle = "rgba(8,10,28,0.92)";
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = "#ffd9a0";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, size, size);
  ctx.fillStyle = "#ffd9a0";
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("STAR CHART", x + 8, y + 16);
  ctx.strokeStyle = "rgba(160,180,255,0.25)";
  for (let s = 1; s <= 5; s++) {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, (520 + s * 430) * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.arc(x + system.sun.x * scale, y + system.sun.y * scale, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const w of system.worlds) {
    ctx.fillStyle = paletteForKind(w.kind).light;
    ctx.beginPath();
    ctx.arc(x + w.x * scale, y + w.y * scale, w.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (w.scanned) {
      ctx.strokeStyle = "#ffd23f";
      ctx.stroke();
    }
  }
  for (const b of system.beacons) {
    ctx.fillStyle = b.lit ? "#ffd23f" : "#5a6070";
    ctx.fillRect(x + b.x * scale - 4, y + b.y * scale - 4, 8, 8);
  }
  ctx.fillStyle = "#9df2ff";
  ctx.fillRect(x + system.station.x * scale - 4, y + system.station.y * scale - 4, 8, 8);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x + state.ship.x * scale, y + state.ship.y * scale, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff5964";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawPromptBar(ctx, text, W, H) {
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.9)";
  ctx.fillRect(W / 2 - 330, H - 48, 660, 36);
  ctx.strokeStyle = "#ffd9a0";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(W / 2 - 330, H - 48, 660, 36);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, W / 2, H - 25);
  ctx.restore();
}

export function drawDriveBadges(ctx, state, x, y) {
  const modes = [
    ["DRIFT", state.ship.driveModes.drift],
    ["BOOST", state.ship.driveModes.boost],
    ["SLINGSHOT", state.ship.driveModes.slingshot],
    ["SCOOP", state.ship.driveModes.scoop],
    ["JUMP", state.ship.driveModes.jump],
  ];
  ctx.save();
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.textAlign = "left";
  modes.forEach((m, i) => {
    const xx = x + i * 96;
    ctx.fillStyle = m[1] ? "rgba(255,210,63,0.9)" : "rgba(60,66,88,0.8)";
    ctx.fillRect(xx, y, 90, 20);
    ctx.fillStyle = m[1] ? "#241a05" : "#aab4cc";
    ctx.fillText(m[1] ? "◆ " + m[0] : "◇ " + m[0], xx + 7, y + 14);
  });
  ctx.restore();
}
