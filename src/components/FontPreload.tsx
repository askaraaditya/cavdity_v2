import type { Template, Theme } from "@/lib/appearance";
import { FONT_FILES } from "@/lib/fonts/font-files";
import { fontFilesFor } from "@/lib/fonts/template-fonts";

/**
 * Starts the download of the web fonts the page is about to use, from the head of the document (before the stylesheets have
 * been fetched), so the fonts are more likely to have arrived when the first text is drawn. The files are the ones the active
 * template and theme ask for (src/lib/fonts/template-fonts.ts). crossOrigin matches the request the stylesheet makes for a font,
 * which is always made in anonymous CORS mode; without it the browser fetches the file twice.
 */
export function FontPreload({ template, theme }: { template: Template; theme: Theme }) {
  return fontFilesFor(template, theme).map((file) => {
    const href = FONT_FILES[file];
    return <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="anonymous" />;
  });
}
