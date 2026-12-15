import { cmsOrigins } from "./cms-origins";

type CmsEnvironment = Record<string, string | undefined>;

export function cmsRuntimeAvailable(env: CmsEnvironment = process.env) {
  if (env.NODE_ENV !== "production") return true;
  if (!/^postgres(?:ql)?:\/\//i.test(env.DATABASE_URL || "") ||
    (env.PAYLOAD_SECRET?.length || 0) < 32 || !env.BLOB_READ_WRITE_TOKEN ||
    !/^[a-f0-9]{64}$/i.test(env.MFA_ENCRYPTION_KEY || "")) return false;
  try { return Boolean(cmsOrigins(env).serverURL); } catch { return false; }
}

export function cmsContentEnabled(env: CmsEnvironment = process.env) {
  return cmsRuntimeAvailable(env) && (env.PAYLOAD_CMS_ENABLED === "true" ||
    Boolean(env.DATABASE_URL && env.PAYLOAD_SECRET));
}

export function cmsUnavailableResponse() {
  return Response.json({ error: "CMS is not configured." }, {
    status: 503, headers: { "Cache-Control": "no-store" },
  });
}
