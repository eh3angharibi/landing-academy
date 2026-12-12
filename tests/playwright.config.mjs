import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "cms.spec.mjs",
  workers: 1,
  timeout: 90_000,
  outputDir: "../.cms/test-results",
  use: {
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
  },
});
