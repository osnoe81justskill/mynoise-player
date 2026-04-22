import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";

// https://vite.dev/config/
// Tauri expects a fixed port on 1420; fail on conflict so the dev workflow stays sane.
export default defineConfig({
  plugins: [svelte()],

  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: "0.0.0.0",
    hmr: {
      protocol: "ws",
      host: "localhost",
      port: 1421,
    },
    // Dev-only CORS workaround. In production (Tauri webview) the Rust
    // `fetch_page` / `fetch_audio` commands bypass CORS entirely, so these
    // proxies are never used. Their only purpose is to let the Svelte UI
    // be exercised end-to-end in a plain browser during development.
    proxy: {
      "/mn-html": {
        target: "https://mynoise.net",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/mn-html/, ""),
      },
      "/mn-cdn": {
        target: "https://mynoise.world",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/mn-cdn/, ""),
      },
      "/mn-img": {
        target: "https://mynoise.net",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/mn-img/, ""),
      },
    },
  },
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL("./src/lib", import.meta.url)),
    },
  },
  envPrefix: ["VITE_", "TAURI_"],
  build: {
    target: "es2022",
    minify: "esbuild",
    sourcemap: false,
  },
});
