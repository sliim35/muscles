import type { Page } from "@playwright/test";

/**
 * The 3D picture alone. The canvas fills the window, so a plain screenshot of it also holds the words, the card, the
 * dot, the line and the buttons that lie over it, and those change with every page and every muscle.
 */
export async function picture(page: Page): Promise<Buffer> {
  const shot = await page.locator("canvas").screenshot({
    style:
      "body * { visibility: hidden !important } body canvas { visibility: visible !important }",
  });
  // Playwright can return before this style is gone, and a hidden field cannot take the focus.
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("header") as Element)
        .visibility === "visible",
  );
  return shot;
}
