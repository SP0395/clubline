import { NextResponse, type NextRequest } from "next/server";

/**
 * Host-based routing for published websites:
 *  - lakeside-united.localhost / lakeside-united.clubline.app -> /s/lakeside-united
 *  - any customer custom domain -> /d/<host>
 * The app itself (admin, dashboards, API, assets, its own deployment hosts) is never rewritten.
 */
function toHostname(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value.includes("://") ? value : `https://${value}`).hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

// Hosts that serve this app rather than a customer's published site: the
// deployment's own domains (Vercel preview/production) and the configured
// public origin. Without this, clubline.vercel.app was rewritten to
// /d/clubline.vercel.app and rendered a not-found page.
const APP_HOSTS = new Set(
  [process.env.NEXT_PUBLIC_SITE_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]
    .map(toHostname)
    .filter((host): host is string => Boolean(host)),
);

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase() ?? "";
  if (!host) return NextResponse.next();

  const pathname = request.nextUrl.pathname;
  const search = request.nextUrl.search;
  const platform = (process.env.PLATFORM_DOMAIN ?? "clubline.app").toLowerCase();

  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return NextResponse.next();
  if (APP_HOSTS.has(host) || host.endsWith(".vercel.app")) return NextResponse.next();

  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    if (sub) return NextResponse.rewrite(new URL(`/s/${sub}${pathname}${search}`, request.url));
    return NextResponse.next();
  }

  if (host.endsWith(`.${platform}`)) {
    const sub = host.slice(0, -(platform.length + 1));
    if (sub && !["www", "app", "admin", "api"].includes(sub)) {
      return NextResponse.rewrite(new URL(`/s/${sub}${pathname}${search}`, request.url));
    }
    return NextResponse.next();
  }

  if (host === platform || host === `www.${platform}`) return NextResponse.next();

  return NextResponse.rewrite(new URL(`/d/${host}${pathname}${search}`, request.url));
}

export const config = {
  matcher: ["/((?!_next/|api/|admin|dashboard|editor|edit|login|signup|onboarding|uploads/|images/|favicon.ico).*)"],
};
