import type { AdminUser } from "./admin-users";
import { enquiryTeams, type EnquiryTeam } from "./lead-options";

export type LeadTableName = "enquiries" | "tds_downloads";

export function hasGlobalLeadAccess(user: AdminUser) {
  return user.active && (user.role === "super_admin" || user.role === "manager");
}

export function canEditLeads(user: AdminUser) {
  return hasGlobalLeadAccess(user) || (user.active && user.role === "agent");
}

export function leadScope(table: LeadTableName, user: AdminUser): "all" | EnquiryTeam | null {
  if (hasGlobalLeadAccess(user)) return "all";
  // Downloads have no team column. Only global roles can handle unassigned records.
  if (table !== "enquiries" || !user.active || !enquiryTeams.includes(user.team)) return null;
  return user.role === "agent" || user.role === "viewer" ? user.team : null;
}
