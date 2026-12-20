import { expect, test } from "@playwright/test";

const pages = [
  "/",
  "/ru/",
  "/en/",
  "/ru/about/",
  "/en/about/",
  "/ru/credits/",
  "/en/credits/",
  "/nonexistent-page/",
];

test.describe("icons", () => {
  for (const path of pages) {
    test(`${path} links the three icons and each file answers 200`, async ({
      page,
      request,
    }) => {
      await page.goto(path);
      const icons = await page.evaluate(() =>
        [...document.querySelectorAll("head link")]
          .filter((l) => /icon/.test(l.getAttribute("rel") ?? ""))
          .map((l) => ({
            rel: l.getAttribute("rel"),
            href: l.getAttribute("href"),
            type: l.getAttribute("type"),
            sizes: l.getAttribute("sizes"),
          })),
      );
      expect(icons).toEqual([
        { rel: "icon", href: "/favicon.ico", type: null, sizes: "48x48" },
        {
          rel: "icon",
          href: "/favicon.svg",
          type: "image/svg+xml",
          sizes: null,
        },
        {
          rel: "apple-touch-icon",
          href: "/apple-touch-icon.png",
          type: null,
          sizes: null,
        },
      ]);
      for (const icon of icons) {
        const response = await request.get(icon.href ?? "");
        expect(response.status(), icon.href ?? "").toBe(200);
      }
    });
  }
});
