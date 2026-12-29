// The rebuild's per-frame budgets (RB1). They're for the FULL city (many stores and NPCs in view), at 1920x1080 on
// Blake's PC, worst view. The reasoning is in docs/rebuild/budgets.md; the overlay and the e2e check against these.
export const BUDGET = {
  /** the 99th-percentile frame (ms): 60 FPS with room to spare */
  frameP99Ms: 20,
  /** meshes the renderer walks, and draw calls it makes, in one frame */
  meshes: 250,
  draws: 250,
  triangles: 700_000,
  /** KB/s each way, per player */
  netKBs: 30,
  /** The JavaScript heap as Chrome reports it (MB): the game's objects AND every array it holds. Blake raised it from 250 (RB27.1) for the
   *  whole city: 13 shops, 4 landmarks, 8 merchants, 4 full forts, the square and TNN. It says nothing about the graphics card: */
  heapMB: 400,
  /** what the graphics card is asked to hold (MB), all three kinds together: meshes, pictures, drawing surfaces (render/meter.ts) */
  gpuMB: 512,
  /** the host's simulation step (ms), with every NPC */
  hostTickMs: 2,
  /** to first playable frame on broadband (s), and the download (MB, gzip) */
  loadS: 4,
  downloadMB: 5,
};

/**
 * (RB27.1) EACH PLACE'S ALLOWANCE, for the city Blake has settled on: five low, four middling and four high-end shops, four landmarks,
 * eight merchants, four full forts, the square and TNN. A place is measured against its own number BEFORE it is dressed any further
 * (test/stream.test.ts fails if one goes over): one greedy shop must not slow down the whole city.
 *   triangles = its streamed inside, outlines included. mb = that inside on the graphics card. Neither counts loot, which is shared.
 */
export const ALLOW = {
  low: { triangles: 90_000, mb: 10 }, mid: { triangles: 90_000, mb: 10 }, high: { triangles: 110_000, mb: 12 },
  /** (RB38) a small business: one room (Blake: ten to thirty thousand triangles) */
  small: { triangles: 30_000, mb: 4 },
  landmark: { triangles: 220_000, mb: 24 }, // (as several insides, room by room, so no more than about half is ever in view)
  /** one merchant's pavilion and its goods; one fort at level 6; TNN's tower (all always loaded: they are in the middle of everything) */
  merchant: { triangles: 7_000, mb: 0.8 }, fort: { triangles: 40_000, mb: 4.5 }, tnn: { triangles: 20_000, mb: 2.2 },
  /** everything that is always there: streets, buildings, forts, the square, every kind of loot, the people */
  always: { mb: 170 },
  /** ... and the most all meshes together may take on the graphics card */
  meshesMB: 240,
};
/** which allowance each shop that exists today comes under */
const TIER: Record<string, "low" | "mid" | "high" | "small"> = { pawn: "small", suds: "small", reel: "small", grind: "small", battery: "small", cheap: "small", sole: "small", stan: "small", snip: "small", flash: "small", tock: "small", crust: "small", rivet: "low", bass: "mid", bowl: "mid", bearly: "mid" };
export const allowanceOf = (id: string) => ALLOW[TIER[id] ?? "low"];
