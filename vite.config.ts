import { defineConfig } from "vitest/config";

// Relative base so the same build works on any host and sub path.
// React JSX is compiled by Vite's built in transformer (tsconfig "jsx": "react-jsx"),
// so no React plugin is needed. vite-plugin-pwa is installed and gets wired in Milestone 4.
export default defineConfig({
  base: "./",
  build: { target: "es2022", assetsInlineLimit: 0 },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
