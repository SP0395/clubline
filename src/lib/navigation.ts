import type { IconName } from "@/components/Icon";

export interface NavLink {
  href: string;
  label: string;
  icon: IconName;
  section?: string;
}

export const ADMIN_NAV: NavLink[] = [
  { href: "/admin", label: "Overview", icon: "grid", section: "Platform" },
  { href: "/admin/analytics", label: "Analytics", icon: "chart", section: "Platform" },
  { href: "/admin/notifications", label: "Notifications", icon: "bell", section: "Platform" },
  { href: "/admin/customers", label: "Customer Management", icon: "users", section: "Customers" },
  { href: "/admin/websites", label: "Website Management", icon: "globe", section: "Customers" },
  { href: "/admin/users", label: "User Management", icon: "user", section: "Customers" },
  { href: "/admin/tickets", label: "Support Tickets", icon: "chat", section: "Customers" },
  { href: "/admin/templates", label: "Template Management", icon: "layout", section: "Content" },
  { href: "/admin/sections", label: "Section Library", icon: "layers", section: "Content" },
  { href: "/admin/widgets", label: "Widget Management", icon: "puzzle", section: "Content" },
  { href: "/admin/features", label: "Plans & Features", icon: "bolt", section: "Commerce" },
  { href: "/admin/subscriptions", label: "Subscription Management", icon: "credit", section: "Commerce" },
  { href: "/admin/billing", label: "Billing & Payments", icon: "cart", section: "Commerce" },
  { href: "/admin/domains", label: "Domain Management", icon: "domain", section: "Commerce" },
  { href: "/admin/media", label: "Media Storage", icon: "folder", section: "Commerce" },
  { href: "/admin/audit", label: "Audit Logs", icon: "history", section: "Governance" },
  { href: "/admin/settings", label: "Platform Settings", icon: "settings", section: "Governance" },
];

export const CLIENT_NAV: NavLink[] = [
  { href: "/dashboard", label: "Overview", icon: "grid", section: "Build" },
  { href: "/dashboard/website", label: "My Website", icon: "globe", section: "Build" },
  { href: "/dashboard/editor", label: "Visual Website Editor", icon: "monitor", section: "Build" },
  { href: "/dashboard/pages", label: "Pages", icon: "layout", section: "Build" },
  { href: "/dashboard/templates", label: "Templates", icon: "layers", section: "Build" },
  { href: "/dashboard/library", label: "Section Library", icon: "copy", section: "Build" },
  { href: "/dashboard/navigation", label: "Header and Footer", icon: "menu", section: "Design" },
  { href: "/dashboard/theme", label: "Theme and Branding", icon: "palette", section: "Design" },
  { href: "/dashboard/seo", label: "SEO", icon: "search", section: "Design" },
  { href: "/dashboard/domains", label: "Domains", icon: "domain", section: "Design" },
  { href: "/dashboard/teams", label: "Teams", icon: "shield", section: "Sports" },
  { href: "/dashboard/players", label: "Players", icon: "user", section: "Sports" },
  { href: "/dashboard/coaches", label: "Coaches", icon: "whistle", section: "Sports" },
  { href: "/dashboard/schedule", label: "Schedules", icon: "calendar", section: "Sports" },
  { href: "/dashboard/games", label: "Games and Results", icon: "trophy", section: "Sports" },
  { href: "/dashboard/standings", label: "Standings", icon: "list", section: "Sports" },
  { href: "/dashboard/events", label: "Events", icon: "calendar", section: "Sports" },
  { href: "/dashboard/news", label: "News and Blog", icon: "news", section: "Content" },
  { href: "/dashboard/gallery", label: "Gallery", icon: "image", section: "Content" },
  { href: "/dashboard/sponsors", label: "Sponsors", icon: "star", section: "Content" },
  { href: "/dashboard/forms", label: "Registration Forms", icon: "puzzle", section: "Content" },
  { href: "/dashboard/analytics", label: "Analytics", icon: "chart", section: "Growth" },
  { href: "/dashboard/subscription", label: "Subscription", icon: "credit", section: "Growth" },
  { href: "/dashboard/support", label: "Support", icon: "chat", section: "Growth" },
  { href: "/dashboard/settings", label: "Settings", icon: "settings", section: "Growth" },
];

export function navGroups(links: NavLink[]) {
  const order = Array.from(new Set(links.map((link) => link.section)));
  return order.map((section) => ({
    section: section ?? "",
    items: links.filter((link) => link.section === section),
  }));
}
