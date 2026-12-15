import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
 testDir: "./tests",
 fullyParallel: true,
 forbidOnly: !!process.env.CI,
 retries: process.env.CI ? 1 : 0,
 reporter: "list",
 use: { baseURL: process.env.BASE_URL || "http://127.0.0.1:4173", trace: "retain-on-failure" },
 projects: [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  { name: "webkit", use: { ...devices["Desktop Safari"] } }
 ],
 webServer: {
  command: "npx http-server . -p 4173 -c-1",
  url: "http://127.0.0.1:4173",
  reuseExistingServer: !process.env.CI,
  timeout: 30000
 }
});
