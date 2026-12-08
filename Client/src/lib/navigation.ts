import type { Language } from "./companion";

export const pagePaths = {
  dashboard: "/dashboard",
  companion: "/companion",
  reading: "/reading",
  notes: "/notes",
  spanish: "/companion/maria",
  japanese: "/companion/akira",
} as const;

export const accountPaths = { signIn: "/sign-in", signUp: "/sign-up" } as const;
export type AccountMode = keyof typeof accountPaths;

export function accountModeAt(pathname: string): AccountMode | undefined {
  const path = pathname.replace(/\/$/, "");
  if (path === accountPaths.signIn) return "signIn";
  if (path === accountPaths.signUp) return "signUp";
}

export function accountDestination(value: string | null): string {
  const origin = "https://swara.invalid";
  if (!value?.startsWith("/")) return pagePaths.dashboard;
  try {
    const target = new URL(value, origin);
    if (target.origin === origin && pageAt(target.pathname) !== "not-found") {
      return target.pathname + target.search + target.hash;
    }
  } catch { /* Malformed destinations fall back to Dashboard. */ }
  return pagePaths.dashboard;
}

export function accountPath(mode: AccountMode, destination: string) {
  const next = accountDestination(destination);
  return next === pagePaths.dashboard ? accountPaths[mode] : `${accountPaths[mode]}?${new URLSearchParams({ next })}`;
}

export type Page = keyof typeof pagePaths;
type Route = Page | "not-found";

export function pageAt(pathname: string): Route {
  if (readingArticleAt(pathname)) return "reading";
  if (pathname === "/") return "dashboard";
  const path = pathname.replace(/\/$/, "");
  return (Object.keys(pagePaths) as Page[]).find(page => pagePaths[page] === path) ?? "not-found";
}

export function readingArticleAt(pathname: string) {
  return /^\/reading\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
}

export function readingPath(articleId: string) {
  return `${pagePaths.reading}/${articleId}`;
}

export function validReadingId(id: string) {
  return /^[a-f\d]{24}$/i.test(id);
}

export function roomFor(page: Route): Language | null {
  return page === "spanish" || page === "japanese" ? page : null;
}
