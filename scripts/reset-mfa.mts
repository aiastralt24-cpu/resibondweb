import { getPayload } from "payload";

const args = process.argv.slice(2);
const value = (flag: string) => args[args.indexOf(flag) + 1];
const identity = args.includes("--confirm") ? value("--confirm") : "";
const expectedHost = args.includes("--database") ? value("--database") : "";
if (!/^(cms|portal):[a-zA-Z0-9_-]{1,150}$/.test(identity || "") || !expectedHost || args.length !== 4) {
  console.error("Usage: node --import tsx scripts/reset-mfa.mts --confirm <cms:ID|portal:ID> --database <host|sqlite-local>");
  process.exit(1);
}

let host = "sqlite-local";
if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith("file:")) {
  try { host = new URL(process.env.DATABASE_URL).hostname; }
  catch { console.error("Invalid database URL."); process.exit(1); }
}
if (host !== expectedHost) {
  console.error("Database host does not match the explicitly confirmed host.");
  process.exit(1);
}
const { default: config } = await import("../payload.config");
const payload = await getPayload({ config });
try {
  const found = await payload.find({ collection: "mfa-credentials", where: { identity: { equals: identity } }, limit: 1, overrideAccess: true });
  if (!found.docs[0]) {
    console.log("No matching authenticator exists.");
  } else {
    await payload.delete({ collection: "mfa-credentials", id: found.docs[0].id, overrideAccess: true });
    console.log("Authenticator reset. Existing MFA tickets for this account are invalid.");
  }
} finally {
  await payload.destroy();
}
