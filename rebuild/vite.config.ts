import { defineConfig } from "vite";
import { execSync } from "node:child_process";

// The rebuild's client (RB1). Its own ports, so it can run beside the old game's dev server and preview.
let source = "unknown", build = "dev";
try { source = execSync("git rev-parse HEAD").toString().trim(); build = execSync("git rev-parse --short HEAD").toString().trim(); } catch { /* not a git checkout */ }

export default defineConfig({
  define: { __SOURCE__: JSON.stringify(source), __BFB_BUILD__: JSON.stringify(build) },
  server: { port: 5183, host: true, fs: { allow: [".."] } }, // (the models are read from ../assets, the shared rules from ../shared)
  assetsInclude: ["**/*.glb"],
  preview: { port: 4183, host: true },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes("node_modules/three")) return "three";
          if (id.includes("@colyseus")) return "net";
        },
      },
    },
  },
});
