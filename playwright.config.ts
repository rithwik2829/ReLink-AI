import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const systemChrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const hasLocalChrome = !process.env.CI && fs.existsSync(systemChrome);
const hasPlaywrightBrowsers = Boolean(
  process.env.LOCALAPPDATA &&
    fs.existsSync(path.join(process.env.LOCALAPPDATA, "ms-playwright"))
);
const hasBuild = fs.existsSync(path.join(process.cwd(), ".next", "BUILD_ID"));

export default defineConfig({
  testDir: "./tests/e2e",
  reporter: "list",
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
    ...(hasLocalChrome && !hasPlaywrightBrowsers ? { channel: "chrome" } : {}),
  },
  webServer: {
    command: hasBuild
      ? "npx next start -p 3000 -H 127.0.0.1"
      : "npx next dev -p 3000 -H 127.0.0.1",
    url: "http://127.0.0.1:3000/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 90_000,
  },
});
