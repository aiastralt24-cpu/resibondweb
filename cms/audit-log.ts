import { trackAudit } from "../lib/security-events";
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook, PayloadRequest } from "payload";

type Change = { field: string; before: string; after: string };
const ignoredFields = /(?:^id$|createdAt|updatedAt|createdBy|updatedBy|password|salt|hash|token|secret|otp|recovery|loginAttempts|lockUntil)/i;

function snapshot(value: unknown) {
  if (value === undefined) return "";
  if (value === null) return "null";
  let text: string;
  try { text = typeof value === "string" ? value : JSON.stringify(value); }
  catch { text = "[unavailable]"; }
  return text.length > 1600 ? text.slice(0, 1597) + "..." : text;
}

function changesBetween(before: Record<string, unknown> = {}, after: Record<string, unknown> = {}): Change[] {
  const fields = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...fields].filter(field => !ignoredFields.test(field) && snapshot(before[field]) !== snapshot(after[field]))
    .sort().map(field => ({ field, before: snapshot(before[field]), after: snapshot(after[field]) }));
}

function labelFor(doc: Record<string, unknown>) {
  for (const field of ["name", "path", "source", "filename", "email", "slug", "key"]) {
    if (typeof doc[field] === "string" && doc[field]) return (doc[field] as string).slice(0, 240);
  }
  return String(doc.id || "").slice(0, 240);
}

async function writeLog(args: {
  req: PayloadRequest;
  action: "create" | "update" | "delete";
  entity: string;
  id: string | number;
  label: string;
  changes: Change[];
}) {
  if (args.req.context.skipAuditLog || !args.req.user || !args.changes.length) return;
  const actor = args.req.user;
  await trackAudit("cms", () => args.req.payload.create({
    collection: "audit-logs" as never,
    overrideAccess: true,
    req: args.req,
    context: { skipAuditLog: true },
    data: {
      action: args.action,
      entity: args.entity,
      documentId: String(args.id),
      documentLabel: args.label,
      actorEmail: actor.email || "Unknown user",
      actorRole: actor.role || "editor",
      changes: args.changes,
    },
  } as never));
}

export const logCollectionChange: CollectionAfterChangeHook = async ({ collection, doc, previousDoc, operation, req }) => {
  await writeLog({ req, action: operation, entity: collection.labels?.singular?.toString() || collection.slug,
    id: doc.id, label: labelFor(doc), changes: changesBetween(previousDoc || {}, doc) });
  return doc;
};

export const logCollectionDelete: CollectionAfterDeleteHook = async ({ collection, doc, id, req }) => {
  const changes = changesBetween(doc, {});
  await writeLog({ req, action: "delete", entity: collection.labels?.singular?.toString() || collection.slug,
    id, label: labelFor(doc), changes });
  return doc;
};

export const logGlobalChange: GlobalAfterChangeHook = async ({ global, doc, previousDoc, req }) => {
  await writeLog({ req, action: "update", entity: global.label?.toString() || global.slug,
    id: global.slug, label: global.label?.toString() || global.slug, changes: changesBetween(previousDoc || {}, doc) });
  return doc;
};
