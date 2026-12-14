import { expect, test } from "@playwright/test";

test.describe("Smoke, i18n i nawigacja kotwic", () => {
  test("strona główna ładuje się bez błędów konsoli i błędów 5xx", async ({ page }) => {
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 500 && !(process.env.NO_LOCAL_DB === "1" && res.url().includes("/api/"))) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("#news")).toBeAttached();
    await expect(page.locator("#gallery")).toBeAttached();
    await expect(page.locator("#contact")).toBeAttached();

    expect(failedResponses).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("przełączanie języka PL -> EN -> DE -> HU aktualizuje URL i hash", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    await page.goto("/#galeria");
    const langBtn = page.locator("header button[aria-expanded]").first();
    await expect(langBtn).toBeVisible();

    await langBtn.click();
    await page.getByRole("button", { name: /English/i }).click();
    await expect(page).toHaveURL(/\?lang=en#gallery/);

    await langBtn.click();
    await page.getByRole("button", { name: /Deutsch/i }).click();
    await expect(page).toHaveURL(/\?lang=de#galerie/);

    await langBtn.click();
    await page.getByRole("button", { name: /Magyar/i }).click();
    await expect(page).toHaveURL(/\?lang=hu#fotok/);
  });

  test("brak poziomego overflow", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    await page.goto("/", { waitUntil: "networkidle" });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
