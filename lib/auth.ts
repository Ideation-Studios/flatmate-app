// Demo-only sign-in. There is no backend yet, so the session is a plain cookie
// that middleware.ts checks. Replace with Supabase phone OTP (see CLAUDE.md
// roadmap step 2); nothing here is secure and it must not ship to real users.

export const DEMO_USERNAME = "admin";
export const DEMO_PASSWORD = "12345";

export const SESSION_COOKIE = "fm_session";
export const ONBOARDED_COOKIE = "fm_onboarded";

export function checkDemoLogin(username: string, password: string): boolean {
  return username.trim().toLowerCase() === DEMO_USERNAME && password === DEMO_PASSWORD;
}

/** Only allow same-site paths after login, never "//evil.com" or full URLs. */
export function safeNext(next: string | null | undefined, fallback: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

const YEAR = 60 * 60 * 24 * 365;

function setCookie(name: string, value: string, maxAge: number) {
  document.cookie = `${name}=${value}; path=/; max-age=${maxAge}; samesite=lax`;
}

export function startSession() {
  setCookie(SESSION_COOKIE, "demo", YEAR);
}

export function markOnboarded() {
  setCookie(ONBOARDED_COOKIE, "1", YEAR);
}

export function endSession() {
  setCookie(SESSION_COOKIE, "", 0);
}
