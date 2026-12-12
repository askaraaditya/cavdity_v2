/**
 * The attributes of a link whose address an admin typed. Addresses are checked
 * when they are saved (https, mailto, a page of this site or an anchor), so
 * this only decides how the link opens: an address that leaves the site opens
 * in a new tab and never hands the new page a reference back to this one.
 */
export interface LinkAttributes {
  href: string;
  target?: "_blank";
  rel?: "noopener noreferrer";
}

export function linkAttributes(url: string): LinkAttributes {
  if (url.toLowerCase().startsWith("https://")) {
    return { href: url, target: "_blank", rel: "noopener noreferrer" };
  }
  return { href: url };
}
