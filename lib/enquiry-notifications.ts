import type { LeadRecord } from "@/lib/leads";

function escapeHtml(value: unknown) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

export async function notifyNewEnquiry(lead: LeadRecord) {
  const apiKey = process.env.RESEND_API_KEY;
  const recipients = process.env.ENQUIRY_NOTIFICATION_TO?.split(",").map((item) => item.trim()).filter(Boolean);
  if (!apiKey || !recipients?.length) return { sent: false, reason: "not-configured" } as const;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://resibond.com";
  const rows = [
    ["Reference", lead.id], ["Category", lead.enquiry_category], ["Priority", lead.priority],
    ["Name", lead.name], ["Mobile", lead.mobile], ["Email", lead.email], ["City", lead.city],
    ["Customer type", lead.user_type], ["Product", lead.product_slug],
    ["Application / project", lead.application], ["Source", lead.source],
  ];
  const table = rows.filter(([, value]) => value).map(([label, value]) => `<tr><th style="padding:8px 14px 8px 0;text-align:left;vertical-align:top">${escapeHtml(label)}</th><td style="padding:8px 0">${escapeHtml(value)}</td></tr>`).join("");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.ENQUIRY_FROM_EMAIL || "Resibond Enquiries <enquiries@resibond.com>",
      to: recipients,
      subject: `[${lead.priority === "urgent" ? "URGENT · " : ""}${lead.enquiry_category || "General"}] New Resibond enquiry`,
      html: `<div style="font-family:Arial,sans-serif;color:#0a1628"><h1 style="color:#052941">New website enquiry</h1><table>${table}</table><p><a href="${escapeHtml(siteUrl)}/admin/enquiries">Open enquiry portal</a></p></div>`,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Enquiry notification failed (${response.status}).`);
  return { sent: true } as const;
}
