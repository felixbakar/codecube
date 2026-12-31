import { bench } from './bench.js';
import { factory } from './factory.js';
import { farm } from './farm.js';
import { FLOOR } from './floors.js';
import { greenhouse } from './greenhouse.js';
import { site } from './site.js';
import { town } from './town.js';
import { vault } from './vault.js';
import { warehouse } from './warehouse.js';

/**
 * The places levels are set in. A chapter picks one with `theme`.
 *
 * To add a stage: copy one of these files and list it here. A stage has
 *   surroundings(shape)          everything around the 6 × 4 cells
 *   rack(shape, x, z, random)    what a tall obstacle looks like
 *   low(shape, x, z, random)     what a low obstacle looks like
 *   block(shape)                 one step of height, bottom at y = 0
 *   parcel(shape)                optional, what a brown parcel looks like here
 *   hasRoofs                     true if stacks of blocks get a roof
 *   setting                      { light, floor, sky, fog }
 */
export const stages = { warehouse, site, town, greenhouse, vault, factory, bench, farm };
export { FLOOR };
