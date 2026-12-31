import { meadow } from '../../farm/parts.js';
import { brickBlock } from '../models/blocks.js';
import { addLowStack } from '../models/obstacles.js';
import { FLOOR, OUTDOORS } from './floors.js';

/**
 * The player's own farm. The cells show a part of it at a time, so everything
 * around them has to move along. src/scene/farmland.js takes care of that and
 * of what the cube builds.
 */
export const farm = {
  surroundings: meadow,
  rack: addLowStack,
  low: addLowStack,
  block: brickBlock,
  setting: {
    light: OUTDOORS,
    floor: { kind: FLOOR.PLOT, dark: [0.3, 0.45, 0.2], light: [0.45, 0.6, 0.28], mirror: false },
    sky: [0.68, 0.82, 0.93],
  },
};
