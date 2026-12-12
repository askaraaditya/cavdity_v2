import type { LucideIcon } from "lucide-react";
import {
  BadgeDollarSign,
  Briefcase,
  CircleHelp,
  ExternalLink,
  FileText,
  FolderKanban,
  ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LayoutTemplate,
  ListOrdered,
  Palette,
  Plus,
  Quote,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra words the command palette also matches. */
  keywords?: string;
}

/** The admin sections, in sidebar order. Shared by the sidebar and the command palette. */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, keywords: "home dashboard stats" },
  { href: "/admin/profile", label: "Profile", icon: UserRound, keywords: "photo avatar name role tagline hero" },
  { href: "/admin/content", label: "Content", icon: FileText, keywords: "words text copy tagline description heading button label footer seo title meta hero about contact" },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban, keywords: "work portfolio case studies" },
  { href: "/admin/skills", label: "Skills", icon: Sparkles, keywords: "tools stack technologies" },
  { href: "/admin/assets", label: "Assets", icon: ImageIcon, keywords: "icons svg png images pictures upload library logos illustrations import" },
  { href: "/admin/experience", label: "Experience", icon: Briefcase, keywords: "education timeline jobs work history school degree" },
  { href: "/admin/testimonials", label: "Testimonials", icon: Quote, keywords: "reviews clients quotes" },
  { href: "/admin/services", label: "Services", icon: Layers, keywords: "offer what i do packages work with me" },
  { href: "/admin/pricing", label: "Pricing", icon: BadgeDollarSign, keywords: "plans price rates cost packages" },
  { href: "/admin/process", label: "Process", icon: ListOrdered, keywords: "steps workflow how i work timeline stages" },
  { href: "/admin/faq", label: "FAQ", icon: CircleHelp, keywords: "questions answers frequently asked" },
  { href: "/admin/templates", label: "Templates", icon: LayoutTemplate, keywords: "website design hero footer sections stats call to action gallery" },
  { href: "/admin/templates/manager", label: "Template manager", icon: LayoutGrid, keywords: "reference pdf pages status compare duplicate preview section order inspector tests" },
  { href: "/admin/appearance", label: "Appearance", icon: Palette, keywords: "theme design layout style colour mode animation" },
  { href: "/admin/security", label: "Security", icon: ShieldCheck, keywords: "password two-step 2fa authenticator recovery codes devices sessions sign in login activity" },
];

/** The Template manager owns every page under /admin/templates/ (a template's own page, the comparison), so only the plain Templates page keeps the Templates entry lit. */
const TEMPLATE_MANAGER_HREF = "/admin/templates/manager";

/**
 * The one menu entry that is lit for a URL: the longest entry whose address
 * the URL is on or under. Overview is only lit on its own URL, and the two
 * template entries never light together.
 */
export function activeNavHref(pathname: string): string | null {
  if (pathname === "/admin") return "/admin";
  if (pathname.startsWith("/admin/templates/")) return TEMPLATE_MANAGER_HREF;
  let best: string | null = null;
  for (const item of ADMIN_NAV) {
    if (item.href === "/admin") continue;
    const matches = pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (matches && (best === null || item.href.length > best.length)) best = item.href;
  }
  return best;
}

export interface AdminAction {
  href: string;
  label: string;
  icon: LucideIcon;
  keywords?: string;
  /** Opens the public site rather than an admin page. */
  external?: boolean;
}

/** Shortcuts offered by the command palette and the overview's quick actions. */
export const ADMIN_ACTIONS: readonly AdminAction[] = [
  { href: "/admin/projects/new", label: "New project", icon: Plus, keywords: "add create" },
  { href: "/admin/skills/categories/new", label: "New skill category", icon: Plus, keywords: "add create" },
  { href: "/admin/assets/new", label: "Add an asset (SVG or PNG)", icon: Plus, keywords: "add create upload import icon svg png image" },
  { href: "/admin/testimonials/new", label: "New testimonial", icon: Plus, keywords: "add create review" },
  { href: "/admin/services/new", label: "New service", icon: Plus, keywords: "add create offer" },
  { href: "/admin/pricing/new", label: "New pricing plan", icon: Plus, keywords: "add create price" },
  { href: "/admin/process/new", label: "New process step", icon: Plus, keywords: "add create workflow" },
  { href: "/admin/faq/new", label: "New FAQ question", icon: Plus, keywords: "add create answer" },
  { href: "/admin/experience/new", label: "New experience or education entry", icon: Plus, keywords: "add create job school timeline" },
  { href: "/", label: "View public site", icon: ExternalLink, keywords: "open homepage live", external: true },
];
