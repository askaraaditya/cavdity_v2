import type { Locator, Page } from "@playwright/test";

/** The font a browser really used for a piece of text. */
export interface PlatformFont {
  familyName: string;
  /** True for a web font (a file the page loaded), false for a font of the device. */
  isCustomFont: boolean;
  glyphCount: number;
}

const PROBE_ATTRIBUTE = "data-platform-font-probe";

/**
 * Asks the browser (Chromium only, through its debugging protocol) which fonts it drew the element's text with. This is the browser's own
 * record, so it tells a web font from a fallback that stepped in, which the computed style of the element cannot.
 */
export async function platformFontsOf(page: Page, element: Locator): Promise<PlatformFont[]> {
  await element.evaluate((node, attribute) => node.setAttribute(attribute, ""), PROBE_ATTRIBUTE);
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector: `[${PROBE_ATTRIBUTE}]` });
    const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts.map((font) => ({ familyName: font.familyName, isCustomFont: font.isCustomFont, glyphCount: font.glyphCount }));
  } finally {
    await session.detach();
    await element.evaluate((node, attribute) => node.removeAttribute(attribute), PROBE_ATTRIBUTE);
  }
}
