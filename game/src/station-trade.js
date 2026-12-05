// station-trade.js — Hearth Station: trade samples for fuel, repairs, Beacon Cores and upgrades.
export const UPGRADE_CATALOG = [
  { id: "tank", name: "Bigger Tank", cost: 3, desc: "+30 max fuel" },
  { id: "scanner", name: "Deep Scanner", cost: 3, desc: "scan 45% faster" },
  { id: "thrusters", name: "Ion Thrusters", cost: 4, desc: "faster, cheaper flight" },
  { id: "treads", name: "Rover Treads", cost: 2, desc: "rover drives faster" },
];

export function tradeAtStation(state, action) {
  if (action === "fuel") {
    if (state.samples < 1) return "Need 1 sample for fuel.";
    state.samples -= 1;
    state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + 34);
    return "Fuel +34. The dock crew waves you on.";
  }
  if (action === "repair") {
    if (state.samples < 1) return "Need 1 sample for repairs.";
    state.samples -= 1;
    state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + 30);
    return "Hull patched +30.";
  }
  if (action === "core") {
    if (state.samples < 4) return "A Beacon Core costs 4 samples.";
    state.samples -= 4;
    state.cores += 1;
    return "Beacon Core forged. Go light a lantern.";
  }
  const up = UPGRADE_CATALOG.find((u) => u.id === action);
  if (up) {
    if (state.samples < up.cost) return up.name + " costs " + up.cost + " samples.";
    state.samples -= up.cost;
    if (up.id === "tank") { state.ship.tankLevel += 1; state.ship.maxFuel += 30; state.ship.fuel += 30; }
    if (up.id === "scanner") state.scannerLevel += 1;
    if (up.id === "thrusters") state.ship.thrusterLevel += 1;
    if (up.id === "treads") state.treadsLevel += 1;
    return up.name + " installed: " + up.desc + ".";
  }
  return "";
}

export function drawStation(ctx, station, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = "#9df2ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#dff7ff";
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd9a0";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = time * 0.4 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HEARTH STATION", 0, 56);
  ctx.restore();
}

export function drawTradePanel(ctx, state, x, y) {
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.94)";
  ctx.fillRect(x, y, 360, 210);
  ctx.strokeStyle = "#9df2ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 360, 210);
  ctx.fillStyle = "#9df2ff";
  ctx.font = "bold 18px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("HEARTH STATION — TRADE", x + 14, y + 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "15px Verdana, sans-serif";
  ctx.fillText("Samples: " + state.samples + "   Cores: " + state.cores, x + 14, y + 52);
  const lines = [
    "[1] Fuel +34  — 1 sample",
    "[2] Repair +30 — 1 sample",
    "[3] Beacon Core — 4 samples",
    "[4] Bigger Tank — 3 samples",
    "[5] Deep Scanner — 3 samples",
    "[6] Ion Thrusters — 4 samples",
    "[7] Rover Treads — 2 samples",
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 14, y + 80 + i * 18));
  ctx.restore();
}
