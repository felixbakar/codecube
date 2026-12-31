/**
 * Parcel colors. In the game's C++ they are ready-made numbers, so the player
 * can write scan() == BLUE. The 3D view has its own paint for each one.
 */
export const COLORS = { BROWN: 0, RED: 1, GREEN: 2, BLUE: 3 };
export const colorName = (value) => Object.keys(COLORS).find((name) => COLORS[name] === value)?.toLowerCase() ?? 'unknown';
