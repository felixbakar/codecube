import { inputAt, isInput } from './board.js';
import { stepsLeft } from './farmwork.js';
import { blueprintMistakes } from './world.js';
import { countBoxesLeft } from './rules.js';

/** Short facts under the picture. Only shows what matters in this world. */
export function statusOf(world, start) {
  const facts = [];
  if (world.board) {
    const { board } = world;
    return [`Time: ${(board.time / 1000).toFixed(1)} s`, ...board.parts.filter(isInput).map((part) => `Pin ${part.pin}: ${part.kind === 'button' ? (inputAt(part, board.time) ? 'HIGH' : 'LOW') : inputAt(part, board.time)}`)].join('   ');
  }
  if (start.farm && stepsLeft(start.farm)) facts.push(`Work left: ${stepsLeft(world.farm)}`);
  if (start.order) facts.push(`Weights: ${[...world.boxes].sort((a, b) => a.x - b.x).map((b) => b.weight).join(' ')}`);
  else if (countBoxesLeft(start)) facts.push(`Parcels left: ${countBoxesLeft(world)}`);
  if (start.carried.length || (world.carried.length && (start.blocks.length || start.bins.length))) facts.push(`Carrying: ${world.carried.length}`);
  if (start.blueprint.length) facts.push(`Left to do: ${blueprintMistakes(world).filter((m) => m.planned).length}`);
  if (start.plants.length) facts.push(`Too dry: ${world.plants.filter((p) => p.soil < world.healthy[0]).length}`);
  if ((world.altitude && !start.order) || start.blocks.some((b) => b.height > 0) && !start.blueprint.length) facts.push(`Height: ${world.altitude}`);
  if (start.doors.length) facts.push(`Closed doors: ${world.doors.filter((d) => !d.open).length}`);
  if (world.lift !== null) facts.push(`Climbs left: ${world.lift}`);
  return facts.join('   ');
}
