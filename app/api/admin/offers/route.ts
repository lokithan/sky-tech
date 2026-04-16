import { NextResponse } from "next/server";
import crypto from "crypto";

const MAX_TOKEN_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours
const ALLOWED_ACTIONS = new Set(["add", "update", "delete"]);
const ALLOWED_PAYLOAD_KEYS = new Set(["id", "title", "description", "price", "validTill", "active"]);

function sign(value: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthed(req: Request) {
  const cookie = req.headers.get("cookie") || "";
  const match = cookie.split(";").map(s=>s.trim()).find(s=>s.startsWith("skytech_admin="));
  if (!match) return false;

  const token = decodeURIComponent(match.substring(match.indexOf("=") + 1));
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) return false;

  const dotIdx = token.lastIndexOf(".");
  if (dotIdx === -1) return false;
  const payload = token.substring(0, dotIdx);
  const sig = token.substring(dotIdx + 1);
  if (!payload || !sig) return false;

  if (!timingSafeEqual(sign(payload, sessionSecret), sig)) return false;
  if (!payload.startsWith("admin:")) return false;

  // Server-side token expiration check
  const ts = Number(payload.split(":")[1]);
  if (isNaN(ts) || Date.now() - ts > MAX_TOKEN_AGE_MS) return false;

  return true;
}

async function callScript(body: any) {
  const url = process.env.OFFERS_API_URL;
  const secret = process.env.OFFERS_API_SECRET;
  if (!url || !secret) return { ok: false, message: "Missing OFFERS_API_URL / OFFERS_API_SECRET" };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...body, secret }),
  });

  const data = await res.json().catch(()=>({ ok:false, message:"Invalid response from offers API" }));
  return data;
}

export async function POST(req: Request) {
  if (!isAuthed(req)) return NextResponse.json({ ok:false, message:"Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid JSON" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  if (!ALLOWED_ACTIONS.has(action)) {
    return NextResponse.json({ ok: false, message: "Invalid action. Must be add, update, or delete." }, { status: 400 });
  }

  // Sanitize payload to only allowed keys with string values
  const rawPayload = (typeof body.payload === "object" && body.payload !== null) ? body.payload as Record<string, unknown> : {};
  const sanitizedPayload: Record<string, string> = {};
  for (const key of Object.keys(rawPayload)) {
    if (ALLOWED_PAYLOAD_KEYS.has(key)) {
      sanitizedPayload[key] = String(rawPayload[key] ?? "");
    }
  }

  const out = await callScript({ action, payload: sanitizedPayload });
  return NextResponse.json(out);
}
