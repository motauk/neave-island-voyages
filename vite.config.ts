import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

// Relative base so the same build works on any host and sub path.
// React JSX is compiled by Vite's built in transformer (tsconfig "jsx": "react-jsx"),
// so no React plugin is needed.
export default defineConfig({
  base: "./",
  build: { target: "es2022", assetsInlineLimit: 0 },
  plugins: [
    VitePWA({
      // The manifest is a plain file in public/, and src/pwa.ts registers the worker itself.
      manifest: false,
      injectRegister: false,
      // "prompt" means a new version is never forced in: it waits, and takes
      // over the next time the app is opened. Nothing reloads during play.
      registerType: "prompt",
      filename: "sw.js",
      workbox: {
        // Everything the app needs, voice and music included, so it opens with no network at all.
        globPatterns: ["**/*.{html,js,css,svg,png,webp,webmanifest,mp3}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        // The very first worker takes the open page straight away, so the app is
        // offline ready without a second visit. Later versions still wait.
        clientsClaim: true,
        skipWaiting: false,
      },
    }),
  ],
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
