import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { cmsOrigins } from "@/lib/cms-origins";
import { csrfMfaCookieOptions, mfaCookie, mfaKey, pendingCookie, signMfaTicket, type MfaArea } from "@/lib/mfa-crypto";
import { mfaContext } from "@/lib/mfa-request";
import { allowMfaAttempt, beginEnrollment, confirmEnrollment, findCredential, identityFor, verifyFactor } from "@/lib/mfa-store";

export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
function areaFrom(value: unknown): MfaArea | null { return value === "cms" || value === "portal" ? value : null; }

export async function GET(request: NextRequest) {
  const area = areaFrom(request.nextUrl.searchParams.get("area"));
  if (!area) return reply({ error: "Invalid area." }, 400);
  try {
    mfaKey();
    const ctx = await mfaContext(request.headers, area);
    if (!ctx || (!ctx.verified && !ctx.fresh)) return reply({ error: "Please sign in again." }, 401);
    return reply({ state: ctx.verified ? "verified" : ctx.record?.active ? "verify" : "enroll", isAdmin: ctx.verified && ctx.isAdmin });
  } catch { return reply({ error: "MFA is unavailable. Contact your administrator." }, 503); }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || !cmsOrigins(process.env).csrf.includes(origin)) return reply({ error: "Forbidden." }, 403);
  const body = await request.json().catch(() => null);
  const area = areaFrom(body?.area);
  if (!area || !["begin", "confirm", "verify", "reset"].includes(body?.action)) return reply({ error: "Invalid request." }, 400);
  try {
    mfaKey();
    const ctx = await mfaContext(request.headers, area);
    if (!ctx || (!ctx.verified && !ctx.fresh)) return reply({ error: "Please sign in again." }, 401);
    if (body.action === "reset") {
      if (!ctx.verified || !ctx.isAdmin || !ctx.gate || Date.now() - ctx.gate.iat > 600000) return reply({ error: "A recent administrator MFA sign-in is required." }, 403);
      const target = typeof body.target === "string" ? body.target.trim() : "";
      if (!/^[a-zA-Z0-9_-]{1,150}$/.test(target) || target === ctx.subject) return reply({ error: "Enter another account ID." }, 400);
      const record = await findCredential(ctx.payload, identityFor(area, target));
      if (record) await ctx.payload.delete({ collection: "mfa-credentials" as never, id: record.id, overrideAccess: true });
      return reply({ ok: true });
    }
    if (ctx.verified) return reply({ error: "Already verified." }, 400);
    if (body.action === "begin") {
      if (ctx.record?.active) return reply({ error: "Authenticator is already enrolled." }, 409);
      const secret = await beginEnrollment(ctx.payload, ctx.identity);
      const uri = `otpauth://totp/${encodeURIComponent("Resibond " + area + ":" + ctx.email)}?${new URLSearchParams({ secret, issuer: "Resibond " + area, algorithm: "SHA1", digits: "6", period: "30" })}`;
      const qr = await QRCode.toDataURL(uri, { errorCorrectionLevel: "M", margin: 2, width: 260 });
      return reply({ secret, qr });
    }
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!code || code.length > 100) return reply({ error: "Enter a valid code." }, 400);
    if (!await allowMfaAttempt(ctx.payload, ctx.identity)) return reply({ error: "Too many attempts. Try again in 10 minutes." }, 429);
    let credential: string | null = null;
    let codes: string[] | undefined;
    if (body.action === "confirm" && !ctx.record?.active) {
      const result = await confirmEnrollment(ctx.payload, ctx.identity, code);
      credential = result?.credential || null;
      codes = result?.codes;
    } else if (body.action === "verify") {
      credential = await verifyFactor(ctx.payload, ctx.identity, code);
    }
    if (!credential) return reply({ error: "Invalid or already used code." }, 400);
    const response = reply({ ok: true, ...(codes ? { codes } : {}) });
    response.cookies.set(mfaCookie(area), signMfaTicket(area, ctx.subject, ctx.token, credential, 8 * 60 * 60), csrfMfaCookieOptions(8 * 60 * 60));
    if (area === "portal") response.cookies.set(pendingCookie, "", csrfMfaCookieOptions(0));
    return response;
  } catch { return reply({ error: "MFA is unavailable. Contact your administrator." }, 503); }
}
