/** Kinds of floor the shader can draw, see uFloorKind in shaders.js. */
export const FLOOR = { CONCRETE: 0, DIRT: 1, ASPHALT: 2, PAVING: 3, MEADOW: 4, TILES: 5, MAT: 6, PLOT: 7 };

/** Sunlight outdoors, shared by the stages under open sky. */
export const OUTDOORS = { sun: [2.7, 2.5, 2.15], sky: [0.46, 0.55, 0.68], ground: [0.24, 0.25, 0.18] };
