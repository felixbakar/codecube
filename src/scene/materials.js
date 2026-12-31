/**
 * Colors and surfaces for the 3D models.
 *
 * A vertex carries one material number. From 0 to 1 it is plain gloss (0 matt,
 * 1 shiny). The numbers below switch on special looks in shaders.js.
 */
export const SURFACE = { GLOW: 2, FLOOR: 3, BRICK: 4, WALL_PANEL: 5, ROLLER_DOOR: 6, SCREEN_LIGHT: 7, BEACON: 8 };

export const COLOR = {
  shell: [0.93, 0.94, 0.95],
  teal: [0.05, 0.55, 0.45],
  dark: [0.13, 0.14, 0.16],
  rubber: [0.06, 0.06, 0.07],
  yellow: [0.96, 0.70, 0.06],
  steelBlue: [0.08, 0.26, 0.58],
  beamOrange: [0.93, 0.38, 0.06],
  board: [0.62, 0.49, 0.33],
  pallet: [0.62, 0.46, 0.29],
  screen: [0.012, 0.018, 0.028],
  paper: [0.95, 0.95, 0.94],
  cardboard: [0.68, 0.48, 0.30],
  tape: [0.78, 0.62, 0.40],
  redBox: [0.74, 0.12, 0.10],
  redTape: [0.90, 0.88, 0.85],
  greenBox: [0.14, 0.52, 0.26],
  blueBox: [0.12, 0.34, 0.74],
  plaster: [0.90, 0.86, 0.78],
  brick: [0.70, 0.36, 0.25],
  wood: [0.60, 0.42, 0.25],
  darkWood: [0.36, 0.24, 0.15],
  roofTile: [0.62, 0.22, 0.15],
  barnRed: [0.60, 0.13, 0.10],
  glass: [0.42, 0.62, 0.72],
  leaf: [0.20, 0.46, 0.16],
  darkLeaf: [0.13, 0.34, 0.14],
  dryLeaf: [0.62, 0.52, 0.22],
  bark: [0.32, 0.22, 0.14],
  soil: [0.30, 0.19, 0.12],
  dirt: [0.50, 0.37, 0.24],
  clay: [0.72, 0.38, 0.24],
  stone: [0.62, 0.62, 0.60],
  steel: [0.60, 0.63, 0.67],
  white: [0.95, 0.95, 0.93],
  blueprint: [0.55, 0.85, 1],
  done: [0.35, 1, 0.55],
};

/** Paint for parcels and roofs, by the numbers in src/game/colors.js. */
export const PAINT = [COLOR.cardboard, COLOR.redBox, COLOR.greenBox, COLOR.blueBox];
/** What the cube's screen shows when it scans a color. */
export const SCREEN_PAINT = [[0.85, 0.62, 0.38], [1, 0.22, 0.18], [0.25, 0.95, 0.40], [0.25, 0.55, 1]];

/** Colors for the cube's face. */
export const MOOD = { calm: [0.25, 0.95, 1], happy: [0.35, 1, 0.45], angry: [1, 0.22, 0.15], puzzled: [1, 0.75, 0.2] };

export const shade = (color, amount) => color.map((c) => c * amount);
