// discovery-log.js — the always-visible log of what was found, plus discovery cards.
export function createDiscoveryLog() {
  return { entries: [], card: null, cardTimer: 0 };
}

export function addLogEntry(log, sol, text, kind) {
  log.entries.push({ sol: Math.floor(sol), text, kind: kind || "info" });
  if (log.entries.length > 60) log.entries.shift();
}

export function showDiscoveryCard(log, world, yieldText) {
  log.card = {
    title: world.name,
    kind: world.kind.toUpperCase() + " WORLD · SECTOR " + (world.sector + 1),
    yieldText,
    lore: world.lore,
  };
  log.cardTimer = 6;
}

export function updateDiscoveryCard(log, dt) {
  if (log.cardTimer > 0) {
    log.cardTimer -= dt;
    if (log.cardTimer <= 0) log.card = null;
  }
}

export function chartedCount(system) {
  return system.worlds.filter((w) => w.scanned).length;
}

export function drawDiscoveryLogPanel(ctx, log, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.88)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffd9a0";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#ffd9a0";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("DISCOVERY LOG", x + 12, y + 24);
  ctx.font = "13px Georgia, serif";
  ctx.fillStyle = "#9df2ff";
  ctx.fillText("what the Ember Moth found", x + 12, y + 42);
  const shown = log.entries.slice(-7);
  ctx.font = "14px Verdana, sans-serif";
  shown.forEach((e, i) => {
    const yy = y + 66 + i * 21;
    ctx.fillStyle = e.kind === "beacon" ? "#ffd23f" : e.kind === "warn" ? "#ff9f8a" : "#eaf2ff";
    const text = "Sol " + e.sol + " · " + e.text;
    ctx.fillText(text.length > 44 ? text.slice(0, 43) + "…" : text, x + 12, yy);
  });
  ctx.restore();
}

export function drawDiscoveryCard(ctx, log, cx, cy) {
  if (!log.card) return;
  const w = 430;
  const h = 118;
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  ctx.fillStyle = "rgba(16,20,44,0.94)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✦ NEW DISCOVERY ✦", cx, y + 24);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText(log.card.title, cx, y + 54);
  ctx.fillStyle = "#9df2ff";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillText(log.card.kind + " · " + log.card.yieldText, cx, y + 76);
  ctx.fillStyle = "#ffe6b0";
  ctx.font = "italic 14px Georgia, serif";
  ctx.fillText(log.card.lore, cx, y + 99);
  ctx.restore();
}
