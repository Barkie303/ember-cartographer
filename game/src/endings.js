// endings.js — three ways the voyage can close: relight and return, chart and escape, or drift stranded.
import { litBeaconCount } from "./beacon-network.js";
import { chartedCount } from "./discovery-log.js";

export function computeScore(state) {
  const charted = chartedCount(state.system);
  const lit = litBeaconCount(state.system);
  return Math.round(charted * 180 + lit * 600 + state.samples * 40 + state.ship.fuel * 2 + state.ship.hull);
}

export function checkEnding(state) {
  const charted = chartedCount(state.system);
  const lit = litBeaconCount(state.system);
  const homeDist = Math.hypot(state.system.home.x - state.ship.x, state.system.home.y - state.ship.y);
  if (lit >= 5 && homeDist < 170) {
    return {
      id: "best",
      title: "THE SUN REMEMBERS",
      text: "All five lanterns burn again. The Ember Moth comes home through lit dark, and the chart you drew becomes the road every ship after you will follow.",
    };
  }
  if (charted >= 20 && homeDist < 170) {
    return {
      id: "escape",
      title: "A CHART IS ENOUGH",
      text: "Twenty worlds named, drawn and known. The sun still fades, but your chart carries the fleet out before the dark closes.",
    };
  }
  if (state.ship.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 4) {
    return {
      id: "stranded",
      title: "DRIFTING IN THE DARK",
      text: "The tanks sigh empty. Your log keeps broadcasting the worlds you found, a small bright voice between the stars.",
    };
  }
  if (state.sol >= state.solLimit || state.ship.hull <= 0) {
    return {
      id: "stranded",
      title: "THE LAST SOL",
      text: "The sun goes dark on an unfinished chart. What you found still matters: every named world is a place someone can now reach.",
    };
  }
  return null;
}

export function drawEndingOverlay(ctx, ending, state, W, H) {
  ctx.save();
  ctx.fillStyle = "rgba(6,8,22,0.72)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(16,20,44,0.95)";
  ctx.fillRect(W / 2 - 330, 150, 660, 330);
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 3;
  ctx.strokeRect(W / 2 - 330, 150, 660, 330);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.fillText("✦ VOYAGE COMPLETE ✦", W / 2, 190);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px Georgia, serif";
  ctx.fillText(ending.title, W / 2, 232);
  ctx.fillStyle = "#ffe6b0";
  ctx.font = "16px Georgia, serif";
  wrapText(ctx, ending.text, W / 2, 262, 580, 22);
  ctx.fillStyle = "#9df2ff";
  ctx.font = "bold 20px Verdana, sans-serif";
  ctx.fillText("SCORE " + computeScore(state) + " · WORLDS " + chartedCount(state.system) + "/30 · BEACONS " + litBeaconCount(state.system) + "/5", W / 2, 380);
  ctx.fillStyle = "#ffffff";
  ctx.font = "15px Verdana, sans-serif";
  ctx.fillText("Press R to chart the dark again", W / 2, 420);
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, cx, yy);
      yy += lineHeight;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}
