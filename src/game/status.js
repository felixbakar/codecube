import { blueprintMistakes } from './world.js';
import { countBoxesLeft } from './rules.js';

/** Short facts under the picture. Only shows what matters in this world. */
export function statusOf(world, start) {
  const facts = [];
  if (countBoxesLeft(start)) facts.push(`Parcels left: ${countBoxesLeft(world)}`);
  if (start.carried.length || (world.carried.length && start.blocks.length)) facts.push(`Carrying: ${world.carried.length}`);
  if (start.blueprint.length) facts.push(`Left to do: ${blueprintMistakes(world).filter((m) => m.planned).length}`);
  if (start.plants.length) facts.push(`Too dry: ${world.plants.filter((p) => p.soil < world.healthy[0]).length}`);
  if (world.altitude || start.blocks.some((b) => b.height > 0) && !start.blueprint.length) facts.push(`Height: ${world.altitude}`);
  if (world.lift !== null) facts.push(`Climbs left: ${world.lift}`);
  return facts.join('   ');
}
