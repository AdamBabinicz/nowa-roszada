import { expect, test } from "@playwright/test";

test.describe("Cookies, Spotlight Modal, Galeria i Obrazy", () => {
  test("baner cookies zapisuje zgodę i odblokowuje popup jubileuszowy", async ({ page }) => {
    await page.goto("/");

    const cookieDialog = page.getByRole("dialog").first();
    await expect(cookieDialog).toBeVisible();

    await cookieDialog
      .getByRole("button", { name: /akceptuj|accept|alle akzeptieren|összes/i })
      .click();
    await expect(cookieDialog).toBeHidden();

    const consentSaved = await page.evaluate(() =>
      Boolean(
        localStorage.getItem("roszada_consent_preferences") ||
          localStorage.getItem("roszada_consent") ||
          document.cookie.includes("roszada_consent=")
      )
    );
    expect(consentSaved).toBeTruthy();

    // Popup jubileuszowy działa do 2026-12-31T23:59:59
    if (Date.now() <= new Date("2026-12-31T23:59:59").getTime()) {
      const spotlight = page.getByRole("dialog").first();
      await expect(spotlight).toBeVisible({ timeout: 3000 });
      await page.keyboard.press("Escape");
      await expect(spotlight).toBeHidden();
    }
  });

  test("galeria otwiera lightbox i obsługuje klawiaturę", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    await page.goto("/#galeria");
    const gallerySection = page.locator("#gallery");
    await gallerySection.scrollIntoViewIfNeeded();

    const firstCard = gallerySection.locator(".group.relative.cursor-pointer, button.group").first();
    await firstCard.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("wszystkie obrazy ładują się poprawnie (naturalWidth > 0)", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    await page.goto("/", { waitUntil: "networkidle" });
    const brokenImages = await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll("img"));
      for (const img of imgs) img.scrollIntoView();
      await new Promise((r) => setTimeout(r, 800));
      return imgs
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute("src"));
    });
    expect(brokenImages).toEqual([]);
  });
});
