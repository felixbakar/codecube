import { COLOR, PAINT, shade } from '../materials.js';

export const PARCEL_SIZE = [0.28, 0.22, 0.31];

/** Cardboard box with tape, a shipping label and a barcode. */
export function addParcel(shape, at, size, { tint = 1, paint = 0 } = {}) {
  const [x, y, z] = at;
  const [w, h, d] = size;
  shape.box(at, size, { color: shade(PAINT[paint], tint), material: paint ? 0.45 : 0.12, radius: 0.008 });
  shape.box(at, [w + 0.003, h + 0.003, d * 0.16], { color: shade(paint ? COLOR.redTape : COLOR.tape, tint), material: 0.55 });
  shape.box([x + w * 0.22, y + h * 0.08, z + d / 2], [w * 0.36, h * 0.42, 0.004], { color: COLOR.paper });
  for (let i = 0; i < 5; i++) {
    shape.box([x + w * (0.1 + i * 0.055), y + h * 0.03, z + d / 2 + 0.002], [w * (i % 2 ? 0.018 : 0.03), h * 0.2, 0.004], { color: [0.08, 0.08, 0.08], material: 0.2 });
  }
  shape.box([x - w * 0.24, y + h / 2, z + d * 0.28], [w * 0.32, 0.004, d * 0.24], { color: COLOR.paper });
}

/** A single parcel in one of the colors from src/game/colors.js. */
export const parcel = (paint) => (shape) => addParcel(shape, [0, 0, 0], PARCEL_SIZE, { paint });
