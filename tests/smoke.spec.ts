import { test, expect } from "@playwright/test";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";

test.beforeEach(async ({ page }) => {
  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
});

test("homepage and primary sections render without horizontal overflow", async ({ page }) => {
  await expect(page).toHaveTitle(/Learn\.lit/i);
  await expect(page.locator("#timetable")).toHaveCount(1);
  await expect(page.locator("#cbc-pathways")).toHaveCount(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test("mobile navigation opens and closes", async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.locator("#mobile-menu-toggle");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator("#mobile-drawer")).toHaveJSProperty("classList", expect.anything());
  expect(await page.locator("#mobile-drawer").evaluate(el => el.classList.contains("hidden"))).toBe(false);
  const firstLink = page.locator(".mobile-nav-item").first();
  if (await firstLink.count()) await firstLink.click();
  expect(await page.locator("#mobile-drawer").evaluate(el => el.classList.contains("hidden"))).toBe(true);
});

test("login dialog opens from the header", async ({ page }) => {
  await page.locator("#auth-header-btn").click();
  await expect(page.locator("#auth-modal")).toBeVisible();
  await expect(page.locator("#auth-form")).toBeVisible();
});

test("live class content is gated for a signed-out visitor", async ({ page }) => {
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("#live-class-access-gate")).toBeVisible();
  await expect(page.locator("#live-class-protected-content")).toBeHidden();
});

test("public timetable and resource navigation targets exist", async ({ page }) => {
  await expect(page.locator("#public-timetable-wrap")).toBeAttached();
  await expect(page.locator("#learning-library")).toBeAttached();
  await expect(page.locator("#media-hub")).toBeAttached();
});
