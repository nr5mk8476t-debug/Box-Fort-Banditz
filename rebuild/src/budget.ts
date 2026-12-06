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
  /** GPU texture memory (MB), JS heap (MB) */
  textureMB: 64,
  heapMB: 250,
  /** the host's simulation step (ms), with every NPC */
  hostTickMs: 2,
  /** to first playable frame on broadband (s), and the download (MB, gzip) */
  loadS: 4,
  downloadMB: 5,
};
