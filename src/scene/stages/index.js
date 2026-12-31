import { FLOOR } from './floors.js';
import { greenhouse } from './greenhouse.js';
import { site } from './site.js';
import { town } from './town.js';
import { warehouse } from './warehouse.js';

/**
 * The places levels are set in. A chapter picks one with `theme`.
 *
 * To add a stage: copy one of these files and list it here. A stage has
 *   surroundings(shape)          everything around the 6 × 4 cells
 *   rack(shape, x, z, random)    what a tall obstacle looks like
 *   low(shape, x, z, random)     what a low obstacle looks like
 *   block(shape)                 one step of height, bottom at y = 0
 *   hasRoofs                     true if stacks of blocks get a roof
 *   setting                      { light, floor, sky, fog }
 */
export const stages = { warehouse, site, town, greenhouse };
export { FLOOR };
