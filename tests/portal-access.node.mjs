import assert from "node:assert/strict";
import test from "node:test";
import { canManageUsers } from "../lib/admin-users.ts";
import { canEditLeads, hasGlobalLeadAccess, leadScope } from "../lib/lead-access.ts";
import { getLead, listLeads, updateLead } from "../lib/leads.ts";

const agent = { active: true, team: "sales", role: "agent" };

for (const [role, scope, edit, global, manage] of [
  ["super_admin", "all", true, true, true],
  ["manager", "all", true, true, false],
  ["agent", "sales", true, false, false],
  ["viewer", "sales", false, false, false],
  ["unknown", null, false, false, false],
]) {
  test(`portal permissions for ${role}`, () => {
    const user = { ...agent, role };
    assert.equal(leadScope("enquiries", user), scope);
    assert.equal(leadScope("tds_downloads", user), global ? "all" : null);
    assert.equal(canEditLeads(user), edit);
    assert.equal(hasGlobalLeadAccess(user), global);
    assert.equal(canManageUsers(user), manage);
    const inactive = { ...user, active: false };
    assert.equal(leadScope("enquiries", inactive), null);
    assert.equal(leadScope("tds_downloads", inactive), null);
    assert.equal(canEditLeads(inactive), false);
    assert.equal(canManageUsers(inactive), false);
  });
}

test("team ownership is checked on reads and again during updates", async (t) => {
  const old = { SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY };
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  process.env.SUPABASE_URL = "https://database.example.test";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only";
  const row = { id: "sample", assigned_team: "sales" };
  const request = t.mock.method(globalThis, "fetch", async (url, options) => {
    const query = new URL(url).searchParams;
    assert.equal(query.get("assigned_team"), "eq.sales");
    if (query.has("id")) assert.equal(query.get("id"), "eq.sample");
    // The lead was transferred after the read, so the conditional write matches no rows.
    return Response.json(options.method === "PATCH" ? [] : [row]);
  });
  assert.deepEqual(await listLeads("tds_downloads", agent), []);
  assert.equal(await getLead("tds_downloads", row.id, agent), null);
  assert.equal(await updateLead("tds_downloads", row.id, {}, agent), null);
  assert.equal(await updateLead("enquiries", row.id, { assigned_team: "quality" }, agent), null);
  assert.equal(await updateLead("enquiries", row.id, {}, { ...agent, role: "viewer" }), null);
  assert.equal(request.mock.callCount(), 0);
  assert.deepEqual(await listLeads("enquiries", agent), [row]);
  assert.deepEqual(await getLead("enquiries", row.id, agent), row);
  assert.equal(await updateLead("enquiries", row.id, { status: "closed" }, agent), null);
  assert.equal(request.mock.callCount(), 3);
});
