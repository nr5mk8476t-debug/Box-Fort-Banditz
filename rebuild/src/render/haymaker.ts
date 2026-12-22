import { PUNCH } from "../sim/tune.js";

// Charge already drew the fist back. Drive straight through, hold the silhouette,
// then let the glove spring just past its resting position on the way home.
const smooth = (t: number) => t * t * (3 - 2 * t);
export function extension(t: number) {
  const since = t - PUNCH.haymakerWindup;
  if (since < 0) return 1 - (since / PUNCH.haymakerWindup) ** 2;
  if (since < 0.055) return 1;
  if (since < 0.265) return 1 - smooth((since - 0.055) / 0.21);
  if (since < 0.385) return -0.065 * Math.sin(Math.PI * (since - 0.265) / 0.12) ** 2;
  return 0;
}
