// star-system-generator.js — builds the dying star system: 30 worlds in 6 sectors, 5 lost beacons, hazards.
export function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const WORLD_NAMES = [
  "Ashfall", "Cinder Reef", "Vesperine", "Tallowmere", "Gloam", "Serephine",
  "Umber Nine", "Kestrel", "Hollow Lantern", "Brine World", "Ochre Veil", "Pale Ember",
  "Thornbelt", "Marigold", "Duskhaven", "Salt Crown", "Fenlight", "Coral Ruin",
  "Wick", "Obsidian Choir", "Glassmere", "Rook", "Amber Shallows", "Night Orchard",
  "Copperfall", "Sable Throne", "Lumen Deep", "Iron Psalm", "Velvet Void", "Last Hearth",
];
const SECTOR_NAMES = ["Hearth Sector", "Amber Reach", "Vesper Belt", "Gloam Frontier", "Rim Expanse", "The Dark Edge"];
const WORLD_KINDS = ["lava", "ocean", "desert", "ice", "jungle", "crystal", "gas", "ruin"];
const LORE_LINES = [
  "Old charts call it a lighthouse that forgot the sea.",
  "The soil hums at dusk. Nobody knows the song.",
  "A vanished crew carved arrows pointing home.",
  "Rain here falls upward when the sun flares.",
  "The rings are dust from a moon that argued with gravity.",
  "Someone planted gardens and left before harvest.",
  "The aurora spells warnings in a dead language.",
  "Beneath the crust, bells toll once a year.",
  "Every map of this place disagrees. All are true.",
  "The beacon keepers hid a spare dawn in the ice.",
];

export function generateStarSystem(seed) {
  const rnd = makeSeededRandom(seed);
  const worlds = [];
  for (let i = 0; i < 30; i++) {
    const sector = Math.min(5, Math.floor(i / 5));
    const ringDist = 520 + sector * 430 + rnd() * 260;
    const angle = (i / 30) * Math.PI * 2 + rnd() * 0.7;
    const kind = WORLD_KINDS[Math.floor(rnd() * WORLD_KINDS.length)];
    worlds.push({
      id: i,
      name: WORLD_NAMES[i],
      sector,
      x: 3000 + Math.cos(angle) * ringDist,
      y: 3000 + Math.sin(angle) * ringDist,
      radius: 34 + rnd() * 30 + (kind === "gas" ? 26 : 0),
      kind,
      hasRing: rnd() < 0.3,
      hueSeed: rnd(),
      richness: 1 + sector * 0.55 + rnd() * 0.4,
      risk: sector * 0.16 + rnd() * 0.12,
      lore: LORE_LINES[Math.floor(rnd() * LORE_LINES.length)],
      scanned: false,
      landed: false,
      scanProgress: 0,
      orbitHarvest: 0,
      sampleStock: 2 + Math.floor(rnd() * 4),
    });
  }
  const beacons = [];
  for (let b = 0; b < 5; b++) {
    const sector = b + 1;
    const angle = (b / 5) * Math.PI * 2 + 0.55;
    const dist = 700 + sector * 400;
    beacons.push({
      id: b,
      name: ["First Lantern", "Second Lantern", "Third Lantern", "Fourth Lantern", "Last Lantern"][b],
      sector,
      x: 3000 + Math.cos(angle) * dist,
      y: 3000 + Math.sin(angle) * dist,
      lit: false,
      driveUnlock: ["Drift", "Boost", "Gravity Slingshot", "Ion Scoop", "Beacon Jump"][b],
    });
  }
  const hazards = [];
  for (let h = 0; h < 7; h++) {
    const angle = rnd() * Math.PI * 2;
    const dist = 900 + rnd() * 1900;
    hazards.push({
      id: h,
      kind: ["asteroid", "storm", "flare"][h % 3],
      x: 3000 + Math.cos(angle) * dist,
      y: 3000 + Math.sin(angle) * dist,
      radius: 150 + rnd() * 130,
      phase: rnd() * Math.PI * 2,
    });
  }
  return {
    worlds,
    beacons,
    hazards,
    sectorNames: SECTOR_NAMES,
    sun: { x: 3000, y: 3000, radius: 120 },
    blackHole: { x: 3000 + 2350, y: 3000 - 1800, radius: 90 },
    station: { x: 3000 + 420, y: 3000 + 300, name: "Hearth Station" },
    home: { x: 3000 + 380, y: 3000 - 260, name: "Home Dock" },
    worldSize: 6000,
  };
}

export function sectorNameOf(system, sector) {
  return system.sectorNames[sector] || "Unknown Sector";
}

export function nearestWorld(system, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const w of system.worlds) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestDist) { bestDist = d; best = w; }
  }
  return { world: best, distance: bestDist };
}
