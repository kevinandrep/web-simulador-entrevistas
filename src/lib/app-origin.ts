/** Resolve the canonical application origin; never accept a redirect destination from a query parameter. */
export function appOrigin(requestUrl: string): string {
  const environment = process.env;
  const configured = environment.APP_ORIGIN?.trim();
  if (!configured && environment.NODE_ENV === "production") {
    throw new Error("APP_ORIGIN_REQUIRED");
  }
  const url = new URL(configured || requestUrl);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (configured && (url.pathname !== "/" || url.search || url.hash)) ||
    (environment.VERCEL === "1" && url.protocol !== "https:")
  ) {
    throw new Error("APP_ORIGIN_INVALID");
  }
  return url.origin;
}

/** PKCE must start on the same host that receives the authentication cookie. */
export function canonicalLoginRedirect(
  requestHost: string | null,
): string | null {
  if (!process.env.APP_ORIGIN?.trim() || !requestHost) return null;
  const canonical = appOrigin("http://localhost:3000");
  const host = requestHost.split(",")[0].trim().toLowerCase();
  return host === new URL(canonical).host
    ? null
    : new URL("/login", canonical).toString();
}
