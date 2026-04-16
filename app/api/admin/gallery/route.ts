import { NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "gallery-data.json");

type GalleryPhoto = {
  id: string;
  url: string;
  caption: string;
};

function sign(value: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

function isAuthed(req: Request) {
  const cookie = req.headers.get("cookie") || "";
  const match = cookie.split(";").map(s => s.trim()).find(s => s.startsWith("skytech_admin="));
  if (!match) return false;

  const token = decodeURIComponent(match.split("=")[1] || "");
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) return false;

  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;

  return sign(payload, sessionSecret) === sig && payload.startsWith("admin:");
}

function readPhotos(): GalleryPhoto[] {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch { /* ignore */ }
  return [];
}

function writePhotos(photos: GalleryPhoto[]) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(photos, null, 2));
}

export async function GET(req: Request) {
  if (!isAuthed(req)) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  const photos = readPhotos();
  return NextResponse.json({ ok: true, photos });
}

export async function POST(req: Request) {
  if (!isAuthed(req)) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

  const { action, payload } = await req.json();
  const photos = readPhotos();

  if (action === "add") {
    if (!payload?.url) return NextResponse.json({ ok: false, message: "URL is required" });
    const newPhoto: GalleryPhoto = {
      id: payload.id || String(Date.now()),
      url: payload.url,
      caption: payload.caption || "",
    };
    photos.push(newPhoto);
    writePhotos(photos);
    return NextResponse.json({ ok: true, message: "Photo added" });
  }

  if (action === "update") {
    const idx = photos.findIndex(p => p.id === payload?.id);
    if (idx === -1) return NextResponse.json({ ok: false, message: "Photo not found" });
    photos[idx] = { ...photos[idx], ...payload };
    writePhotos(photos);
    return NextResponse.json({ ok: true, message: "Photo updated" });
  }

  if (action === "delete") {
    const idx = photos.findIndex(p => p.id === payload?.id);
    if (idx === -1) return NextResponse.json({ ok: false, message: "Photo not found" });
    photos.splice(idx, 1);
    writePhotos(photos);
    return NextResponse.json({ ok: true, message: "Photo deleted" });
  }

  return NextResponse.json({ ok: false, message: "Unknown action" });
}
