import { randomBytes, scryptSync } from "node:crypto";

// Used only by the Playwright development server.
export const testAdminPassword = "playwright-only-admin-password";

export function testAdminEnvironment() {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(testAdminPassword, salt, 64).toString("hex");
  return {
    ADMIN_LEGACY_ENABLED: "true",
    ADMIN_EMAIL: "admin@resibond.in",
    ADMIN_PASSWORD_HASH: `scrypt:${salt}:${hash}`,
    ADMIN_SESSION_SECRET: randomBytes(32).toString("hex"),
  };
}
