import { defineConfig } from "@playwright/test";

// WebKit does not launch on this machine (missing system libraries on Arch),
// so the suite runs Chromium with iPhone style emulation. Real Safari is only
// proven on the phone.
const PORT = 4173;
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  // Most tests run four at a time. The few that measure exact times run alone afterwards.
  fullyParallel: true,
  workers: 4,
  projects: [
    { name: "main", grepInvert: /@timing/ },
    { name: "timing", grep: /@timing/, workers: 1, dependencies: ["main"] },
  ],
  reporter: [["list"]],
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    browserName: "chromium",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    locale: "en-GB",
  },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
