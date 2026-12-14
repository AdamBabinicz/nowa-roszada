import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Audyt SEO, A11y (WCAG 2.1 AA), Security i API", () => {
  test("brak naruszeń WCAG 2.1 A/AA (Axe-core)", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    await page.goto("/", { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test("brak naruszeń WCAG 2.1 A/AA w trybie ciemnym (Axe-core)", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => {
      localStorage.setItem("roszada_consent", "accepted");
      localStorage.setItem("roszada_jubilee_spotlight_v1", String(Date.now()));
    });

    await page.goto("/", { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test("SEO: brak podwójnego title, canonical, JSON-LD, robots i sitemap", async ({ page, request }) => {
    await page.goto("/polityka-prywatnosci");
    const privacyTitle = await page.title();
    expect(privacyTitle.match(/UKS Roszada Radom/g)?.length).toBe(1);

    await page.goto("/");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toContain("roszada.radom.pl");

    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLd).toContain("SportsClub");

    expect((await request.get("/robots.txt")).status()).toBe(200);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
    expect((await request.get("/site.webmanifest")).status()).toBe(200);
  });

  test("nagłówki bezpieczeństwa i ochrona API przed zapisem bez sesji", async ({ request }) => {
    const homeRes = await request.get("/");
    const headers = homeRes.headers();

    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBeTruthy();
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");

    expect((await request.post("/api/news", { data: { title_pl: "t", content_pl: "t" } })).status()).toBe(401);
    expect((await request.post("/api/gallery", { data: { image: "/gallery/17.avif", title_pl: "t", caption_pl: "t" } })).status()).toBe(401);
  });
});
