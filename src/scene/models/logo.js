import { COLOR } from '../materials.js';

/**
 * The "Cc" mark, built from bars. `at` is its center and `size` the height of
 * the big C. With `sideways` it lies in the z/y plane instead of x/y.
 */
export function addLogo(shape, at, size, { sideways = false, color = COLOR.teal } = {}) {
  const thick = 0.16 * size;
  const letters = [{ dx: -0.32, dy: 0, scale: 1 }, { dx: 0.30, dy: -0.14, scale: 0.72 }];
  for (const { dx, dy, scale } of letters) {
    const height = scale * size;
    const end = 0.5 - 0.08 / scale;
    const bar = (u, v, w, h) => {
      const across = u * height + dx * size;
      const y = at[1] + v * height + dy * size;
      if (sideways) shape.box([at[0], y, at[2] + across], [0.012, h, w], { color, material: 0.7, radius: 0.004 });
      else shape.box([at[0] + across, y, at[2]], [w, h, 0.03], { color, material: 0.7, radius: 0.008 });
    };
    bar(-0.27, 0, thick, height);
    bar(0.02, end, height * 0.6, thick);
    bar(0.02, -end, height * 0.6, thick);
  }
}
