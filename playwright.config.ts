import { defineConfig } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { testAdminEnvironment } from "./tests/admin-test-credentials";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  use: { baseURL: "http://127.0.0.1:3210", trace: "retain-on-failure" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 -p 3210",
    url: "http://127.0.0.1:3210",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ...testAdminEnvironment(),
      MFA_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
      PAYLOAD_SERVER_URL: "http://127.0.0.1:3210",
      SEO_AUDIT_ORIGIN: "http://127.0.0.1:3210",
      DATABASE_URL: `file:${join(tmpdir(), `resibond-test-${randomUUID()}.db`)}`,
      BLOB_READ_WRITE_TOKEN: "",
      PAYLOAD_CMS_ENABLED: process.env.TEST_CMS_CONTENT === "true" ? "true" : "false",
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      SUPABASE_ANON_KEY: "",
      RESEND_API_KEY: "",
    },
  },
});
