// WhatsApp-OTP login endpoints.
//
// POST /api/auth/otp/send   { phone }            → { ok: true, resend_after_sec }
// POST /api/auth/otp/verify { phone, code }      → { ok: true, token_hash, email }
//
// The browser then calls supabase.auth.verifyOtp({ token_hash, type: "magiclink" })
// with the returned token_hash to mint a real Supabase session.
//
// Security notes
//   • OTPs are 6 digits, valid 5 minutes, single-use, max 5 verify attempts.
//   • Max 5 sends per phone per rolling hour (DB-counted).
//   • Codes are stored as sha256(code + OTP_PEPPER) — never plaintext.
//   • System-User WhatsApp token never leaves the server.
//   • The OTP table has RLS on with no policies — clients can't touch it.

import crypto from "node:crypto";
import { Router, type IRouter } from "express";
import { z } from "zod";
import { getSupabaseAdmin, isSupabaseAdminConfigured } from "../lib/supabase-admin";
import { isWhatsAppConfigured, sendWhatsAppAuthOtp } from "../lib/whatsapp";

const router: IRouter = Router();

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_SENDS_PER_HOUR = 5;
const MAX_VERIFY_ATTEMPTS = 5;
const SYNTHETIC_EMAIL_DOMAIN = "otp.heer.local";

function getPepper(): string {
  // Falls back to the Supabase service-role key so we never accidentally
  // hash with an empty pepper. Operators can override with OTP_PEPPER for
  // independent rotation.
  return (
    process.env["OTP_PEPPER"] ??
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ??
    ""
  );
}

function hashCode(code: string): string {
  return crypto
    .createHash("sha256")
    .update(`${code}::${getPepper()}`)
    .digest("hex");
}

/**
 * Normalize a phone number to E.164 for India (+91...). Accepts:
 *   "9876543210", "09876543210", "+91 9876543210", "91-98765-43210", etc.
 * Returns null if it isn't a recognisable 10-digit Indian mobile.
 */
function normaliseIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("91") && local.length === 12) local = local.slice(2);
  else if (local.startsWith("0") && local.length === 11) local = local.slice(1);
  if (local.length !== 10) return null;
  // Indian mobile numbers always begin 6/7/8/9.
  if (!/^[6-9]\d{9}$/.test(local)) return null;
  return `+91${local}`;
}

function syntheticEmailFor(e164: string): string {
  const slug = e164.replace(/\D/g, "");
  return `phone-${slug}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

const SendSchema = z.object({
  phone: z.string().min(4).max(40),
});

const VerifySchema = z.object({
  phone: z.string().min(4).max(40),
  code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
});

router.post("/auth/otp/send", async (req, res) => {
  if (!isSupabaseAdminConfigured()) {
    res.status(503).json({ error: "supabase_not_configured" });
    return;
  }
  if (!isWhatsAppConfigured()) {
    res.status(503).json({
      error: "whatsapp_not_configured",
      message:
        "WhatsApp Cloud API is not configured on the server. Set WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN and WHATSAPP_AUTH_TEMPLATE_NAME.",
    });
    return;
  }

  const parsed = SendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", details: parsed.error.flatten() });
    return;
  }

  const phone = normaliseIndianMobile(parsed.data.phone);
  if (!phone) {
    res.status(400).json({
      error: "invalid_phone",
      message: "Please enter a valid 10-digit Indian mobile number.",
    });
    return;
  }

  const sb = getSupabaseAdmin();

  // ── Rate limit: cooldown + per-hour cap ────────────────────────────────
  const now = Date.now();
  const hourAgoIso = new Date(now - 60 * 60 * 1000).toISOString();
  const { data: recent, error: recentErr } = await sb
    .from("otp_codes")
    .select("created_at")
    .eq("phone", phone)
    .gte("created_at", hourAgoIso)
    .order("created_at", { ascending: false });

  if (recentErr) {
    req.log.error({ err: recentErr }, "Failed to read otp_codes");
    res.status(500).json({ error: "otp_lookup_failed" });
    return;
  }

  if ((recent ?? []).length >= MAX_SENDS_PER_HOUR) {
    res.status(429).json({
      error: "too_many_sends",
      message: "You've requested too many codes. Please try again in an hour.",
    });
    return;
  }

  const lastIso = recent?.[0]?.created_at as string | undefined;
  if (lastIso) {
    const elapsed = now - new Date(lastIso).getTime();
    if (elapsed < RESEND_COOLDOWN_MS) {
      res.status(429).json({
        error: "cooldown",
        message: "Please wait before requesting another code.",
        retry_after_sec: Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000),
      });
      return;
    }
  }

  // ── Generate + persist ─────────────────────────────────────────────────
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const codeHash = hashCode(code);
  const expiresAt = new Date(now + OTP_TTL_MS).toISOString();

  const { error: insertErr } = await sb.from("otp_codes").insert({
    phone,
    code_hash: codeHash,
    expires_at: expiresAt,
  });

  if (insertErr) {
    req.log.error({ err: insertErr }, "Failed to insert otp_codes");
    res.status(500).json({ error: "otp_persist_failed" });
    return;
  }

  // ── Deliver via WhatsApp ───────────────────────────────────────────────
  try {
    await sendWhatsAppAuthOtp({ toE164: phone, code });
  } catch (err) {
    req.log.error({ err }, "WhatsApp delivery failed");
    res.status(502).json({
      error: "whatsapp_send_failed",
      message:
        "Could not send the WhatsApp code right now. Please try again in a minute.",
    });
    return;
  }

  res.json({
    ok: true,
    resend_after_sec: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    expires_in_sec: Math.ceil(OTP_TTL_MS / 1000),
  });
});

router.post("/auth/otp/verify", async (req, res) => {
  if (!isSupabaseAdminConfigured()) {
    res.status(503).json({ error: "supabase_not_configured" });
    return;
  }

  const parsed = VerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_request", details: parsed.error.flatten() });
    return;
  }

  const phone = normaliseIndianMobile(parsed.data.phone);
  if (!phone) {
    res.status(400).json({ error: "invalid_phone" });
    return;
  }

  const sb = getSupabaseAdmin();
  const nowIso = new Date().toISOString();

  // Most-recent unconsumed, unexpired code for this phone.
  const { data: row, error: lookupErr } = await sb
    .from("otp_codes")
    .select("id, code_hash, attempts, expires_at, consumed_at")
    .eq("phone", phone)
    .is("consumed_at", null)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lookupErr) {
    req.log.error({ err: lookupErr }, "Failed to read otp_codes for verify");
    res.status(500).json({ error: "otp_lookup_failed" });
    return;
  }

  if (!row) {
    res.status(400).json({
      error: "no_active_code",
      message: "Code expired or not found. Please request a new one.",
    });
    return;
  }

  const otpRow = row as {
    id: string;
    code_hash: string;
    attempts: number;
    expires_at: string;
    consumed_at: string | null;
  };

  if (otpRow.attempts >= MAX_VERIFY_ATTEMPTS) {
    // Burn the code so it can't be brute-forced further.
    await sb.from("otp_codes").update({ consumed_at: nowIso }).eq("id", otpRow.id);
    res.status(429).json({
      error: "too_many_attempts",
      message: "Too many wrong attempts. Please request a new code.",
    });
    return;
  }

  const submittedHash = hashCode(parsed.data.code);
  // Constant-time compare to avoid timing leaks.
  const a = Buffer.from(submittedHash, "hex");
  const b = Buffer.from(otpRow.code_hash, "hex");
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!match) {
    await sb
      .from("otp_codes")
      .update({ attempts: otpRow.attempts + 1 })
      .eq("id", otpRow.id);
    res.status(400).json({
      error: "wrong_code",
      message: "That code isn't right. Please try again.",
      attempts_remaining: Math.max(0, MAX_VERIFY_ATTEMPTS - otpRow.attempts - 1),
    });
    return;
  }

  // Burn the code immediately (single-use).
  await sb.from("otp_codes").update({ consumed_at: nowIso }).eq("id", otpRow.id);

  // ── Find or create the auth user keyed on synthetic email ─────────────
  // Try createUser first; if the email already exists, fall back to listing
  // users filtered by email. supabase-js v2 doesn't ship a typed
  // getUserByEmail helper, so listUsers is the portable lookup.
  const email = syntheticEmailFor(phone);

  const { data: created, error: createErr } = await sb.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: {
      name: phone,
      phone,
      signup_source: "website",
    },
  });

  if (createErr) {
    // Likely "User already registered" — find them and refresh metadata.
    // listUsers is paginated; the synthetic email is unique so page 1 is fine
    // for any realistic user count. If you ever need to scale, swap for an
    // RPC that does an email-equals lookup.
    const { data: list, error: listErr } = await sb.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    const users = (list?.users ?? []) as Array<{
      id: string;
      email?: string | null;
      user_metadata?: Record<string, unknown> | null;
    }>;
    const found = users.find((u) => u.email?.toLowerCase() === email);
    if (listErr || !found?.id) {
      req.log.error(
        { err: createErr, listErr },
        "Failed to create or find auth user for OTP",
      );
      res.status(500).json({ error: "auth_user_create_failed" });
      return;
    }
    await sb.auth.admin.updateUserById(found.id, {
      user_metadata: {
        ...(found.user_metadata ?? {}),
        phone,
        signup_source: "website",
      },
    });
  } else if (!created?.user?.id) {
    req.log.error({}, "createUser returned no user");
    res.status(500).json({ error: "auth_user_create_failed" });
    return;
  }

  // ── Link / create the customers row by phone ───────────────────────────
  // The signup_source='website' flag is what the ERP uses to recognise B2C
  // website signups. Phone is the natural key here — if a customer with the
  // same number already exists, reuse that row instead of creating a dupe.
  const { data: existingCustomer } = await sb
    .from("customers")
    .select("id, email, phone, name")
    .eq("phone", phone)
    .limit(1)
    .maybeSingle();

  if (!existingCustomer) {
    // Insert a fresh B2C customer row.
    const { error: insertCustErr } = await sb.from("customers").insert({
      name: phone, // user can edit later from the account page
      phone,
      email,
      category: "B2C",
      is_active: true,
      // signup_source is set if the column exists; if the schema doesn't
      // have it, supabase-js will surface a column error which we tolerate.
      signup_source: "website",
    } as Record<string, unknown>);
    if (insertCustErr) {
      // signup_source may not be a customers column on older schemas — retry
      // without it so the linkage still works.
      const { error: retryErr } = await sb.from("customers").insert({
        name: phone,
        phone,
        email,
        category: "B2C",
        is_active: true,
      });
      if (retryErr) {
        req.log.error(
          { err: retryErr, firstErr: insertCustErr },
          "Failed to insert customer for OTP signup",
        );
        // Non-fatal — auth still succeeds; checkout will reconcile later.
      }
    }
  }
  // If a customer with this phone already exists we deliberately do NOT
  // overwrite their email — checkout's auth middleware looks up by phone
  // (user_metadata.phone) first, so we don't need email parity here.

  // ── Mint a session via magic-link generation ───────────────────────────
  const { data: link, error: linkErr } = await sb.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  if (linkErr || !link?.properties?.hashed_token) {
    req.log.error({ err: linkErr }, "generateLink failed for OTP user");
    res.status(500).json({ error: "session_mint_failed" });
    return;
  }

  res.json({
    ok: true,
    token_hash: link.properties.hashed_token,
    email,
  });
});

export default router;
