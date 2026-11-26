import { defineConfig, devices } from "@playwright/test";

const origin = process.env.DEMO_ORIGIN;
if (!origin || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
  throw new Error("Start the local fixture with npm run test:playwright.");
}
const explicitBinary = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "./tests/playwright",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["junit", { outputFile: "artifacts/playwright/junit.xml" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: origin,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: explicitBinary ? { executablePath: explicitBinary } : {}
  }
});
