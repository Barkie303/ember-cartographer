// route-planner.js — click a world to see distance, exact fuel cost and whether the route is reachable.
import { fuelCostForDistance } from "./ship-physics.js";

export function createRoutePlanner() {
  return { target: null, courseX: null, courseY: null };
}

export function planRouteTo(planner, ship, world) {
  const distance = Math.hypot(world.x - ship.x, world.y - ship.y);
  const fuelCost = fuelCostForDistance(distance, ship);
  planner.target = {
    world,
    distance: Math.round(distance),
    fuelCost: Math.round(fuelCost * 10) / 10,
    reachable: fuelCost <= ship.fuel,
    margin: Math.round((ship.fuel - fuelCost) * 10) / 10,
  };
  planner.courseX = world.x;
  planner.courseY = world.y;
  return planner.target;
}

export function clearRoute(planner) {
  planner.target = null;
  planner.courseX = null;
  planner.courseY = null;
}

export function drawRouteLine(ctx, ship, planner, toScreen) {
  if (!planner.target) return;
  const a = toScreen(ship.x, ship.y);
  const b = toScreen(planner.target.world.x, planner.target.world.y);
  ctx.save();
  ctx.strokeStyle = planner.target.reachable ? "#7CFC9B" : "#ff5964";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 9]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, planner.target.world.radius + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawRouteReadout(ctx, planner, x, y) {
  if (!planner.target) return;
  const t = planner.target;
  ctx.save();
  ctx.fillStyle = "rgba(10,14,34,0.9)";
  ctx.fillRect(x, y, 300, 96);
  ctx.strokeStyle = t.reachable ? "#7CFC9B" : "#ff5964";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 300, 96);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ROUTE → " + t.world.name, x + 12, y + 24);
  ctx.font = "15px Verdana, sans-serif";
  ctx.fillStyle = "#eaf2ff";
  ctx.fillText("Distance " + t.distance + " · Fuel cost " + t.fuelCost, x + 12, y + 48);
  ctx.fillStyle = t.reachable ? "#7CFC9B" : "#ff5964";
  ctx.font = "bold 16px Verdana, sans-serif";
  ctx.fillText(t.reachable ? "✓ REACHABLE (spare " + t.margin + ")" : "✗ NOT ENOUGH FUEL", x + 12, y + 74);
  ctx.restore();
}
