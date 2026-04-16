"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { LogIn, LogOut, RefreshCcw, Plus, Pencil, Trash2, ShieldCheck, ImagePlus, Image as ImageIcon, X } from "lucide-react";
import Link from "next/link";

type Offer = {
  id: string;
  title: string;
  description: string;
  price?: string;
  validTill?: string;
  active?: string | boolean;
};

type GalleryPhoto = {
  id: string;
  url: string;
  caption: string;
};

function normalizeOffer(o: any): Offer {
  return {
    id: String(o?.id ?? ""),
    title: String(o?.title ?? ""),
    description: String(o?.description ?? ""),
    price: o?.price !== undefined ? String(o.price) : "",
    validTill: o?.validTill !== undefined ? String(o.validTill) : "",
    active: o?.active ?? "TRUE",
  };
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);

  const emptyForm: Offer = useMemo(
    () => ({ id: "", title: "", description: "", price: "", validTill: "", active: "TRUE" }),
    []
  );
  const [form, setForm] = useState<Offer>(emptyForm);

  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const emptyPhotoForm: GalleryPhoto = useMemo(
    () => ({ id: "", url: "", caption: "" }),
    []
  );
  const [photoForm, setPhotoForm] = useState<GalleryPhoto>(emptyPhotoForm);

  const offersGetUrl = process.env.NEXT_PUBLIC_OFFERS_API_URL;

  async function loadOffers() {
    if (!offersGetUrl) {
      alert("Missing NEXT_PUBLIC_OFFERS_API_URL in env 😅");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(offersGetUrl, { cache: "no-store" });
      const j = await res.json();
      const list = Array.isArray(j?.offers) ? j.offers.map(normalizeOffer) : [];
      setOffers(list);
    } catch {
      alert("Failed to load offers. Check Apps Script URL 🛠️");
    } finally {
      setLoading(false);
    }
  }

  async function login() {
    const r = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (r.ok) {
      setAuthed(true);
      await loadOffers();
      await loadPhotos();
    } else {
      alert("Wrong password macha 😅");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
  }

  async function save(action: "add" | "update" | "delete") {
    const r = await fetch("/api/admin/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload: form }),
    });
    const j = await r.json().catch(() => ({ ok: false, message: "Invalid response" }));

    if (!j.ok) {
      alert(j.message || "Something went wrong");
      return;
    }
    setForm(emptyForm);
    await loadOffers();
  }

  async function loadPhotos() {
    setGalleryLoading(true);
    try {
      const res = await fetch("/api/admin/gallery");
      const j = await res.json();
      if (j.ok) setPhotos(j.photos || []);
    } catch {
      alert("Failed to load gallery photos");
    } finally {
      setGalleryLoading(false);
    }
  }

  async function savePhoto(action: "add" | "update" | "delete") {
    const r = await fetch("/api/admin/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload: photoForm }),
    });
    const j = await r.json().catch(() => ({ ok: false, message: "Invalid response" }));

    if (!j.ok) {
      alert(j.message || "Something went wrong");
      return;
    }
    setPhotoForm(emptyPhotoForm);
    await loadPhotos();
  }

  return (
    <main className="min-h-screen bg-white text-gray-950">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl border grid place-items-center">
              <ShieldCheck />
            </div>
            <div>
              <div className="text-xs text-gray-500">Sky Tech • Admin</div>
              <h1 className="text-3xl font-bold">Admin Panel</h1>
            </div>
          </div>
          <Link href="/" className="text-sm underline">← Back to website</Link>
        </div>

        {!authed ? (
          <div className="mt-8 rounded-[2rem] border p-8 bg-gray-50">
            <div className="font-semibold">Admin Login</div>
            <input
              className="mt-3 w-full border rounded-2xl px-4 py-3 bg-white"
              placeholder="Enter password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <motion.button
              whileTap={{ scale: 0.98 }}
              className="mt-4 inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-black text-white font-semibold"
              onClick={login}
            >
              <LogIn size={18} /> Login
            </motion.button>
          </div>
        ) : (
          <>
            <div className="mt-8 flex flex-wrap gap-3">
              <motion.button
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border hover:bg-gray-50"
                onClick={loadOffers}
              >
                <RefreshCcw size={16} /> {loading ? "Loading..." : "Refresh"}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border hover:bg-gray-50"
                onClick={logout}
              >
                <LogOut size={16} /> Logout
              </motion.button>
            </div>

            {/* ── Offers Section ── */}
            <h2 className="mt-8 text-xl font-bold">Offers Manager</h2>
            <div className="mt-4 grid lg:grid-cols-2 gap-4">
              <div className="rounded-[2rem] border p-7">
                <div className="font-semibold text-lg">Offer Details</div>
                <div className="mt-4 grid gap-3">
                  <input className="border rounded-2xl px-4 py-3" placeholder="id (unique)"
                    value={form.id} onChange={(e)=>setForm({...form, id:e.target.value})} />
                  <input className="border rounded-2xl px-4 py-3" placeholder="title"
                    value={form.title} onChange={(e)=>setForm({...form, title:e.target.value})} />
                  <textarea className="border rounded-2xl px-4 py-3" placeholder="description" rows={4}
                    value={form.description} onChange={(e)=>setForm({...form, description:e.target.value})} />
                  <div className="grid grid-cols-2 gap-3">
                    <input className="border rounded-2xl px-4 py-3" placeholder="price (optional)"
                      value={form.price || ""} onChange={(e)=>setForm({...form, price:e.target.value})} />
                    <input className="border rounded-2xl px-4 py-3" placeholder="validTill (YYYY-MM-DD)"
                      value={form.validTill || ""} onChange={(e)=>setForm({...form, validTill:e.target.value})} />
                  </div>
                  <select className="border rounded-2xl px-4 py-3"
                    value={String(form.active ?? "TRUE")}
                    onChange={(e)=>setForm({...form, active:e.target.value})}>
                    <option value="TRUE">Active</option>
                    <option value="FALSE">Inactive</option>
                  </select>

                  <div className="mt-1 flex flex-wrap gap-2">
                    <motion.button whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-black text-white font-semibold"
                      onClick={()=>save("add")}>
                      <Plus size={16}/> Add
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border hover:bg-gray-50 font-semibold"
                      onClick={()=>save("update")}>
                      <Pencil size={16}/> Update
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border hover:bg-gray-50 font-semibold"
                      onClick={()=>save("delete")}>
                      <Trash2 size={16}/> Delete
                    </motion.button>
                  </div>

                  <div className="text-xs text-gray-500">
                    Delete/Update ku <b>id</b> correct-a irukanum ✅
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border p-7">
                <div className="font-semibold text-lg">Active Offers</div>
                <div className="mt-4 space-y-3">
                  {offers.length === 0 ? (
                    <div className="text-sm text-gray-600">{loading ? "Loading..." : "No offers"}</div>
                  ) : (
                    offers.map((o) => (
                      <button
                        key={o.id}
                        className="w-full text-left rounded-3xl border p-5 hover:bg-gray-50"
                        onClick={() => setForm({ ...o })}
                      >
                        <div className="font-semibold">{o.title}</div>
                        <div className="text-sm text-gray-600 mt-1 line-clamp-2">{o.description}</div>
                        <div className="text-xs text-gray-500 mt-2">
                          ID: {o.id} {o.price ? `• ₹${o.price}` : ""} {o.validTill ? `• till ${o.validTill}` : ""}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* ── Gallery Photos Section ── */}
            <h2 className="mt-10 text-xl font-bold flex items-center gap-2">
              <ImageIcon size={22} /> Gallery Photos
            </h2>
            <div className="mt-4 grid lg:grid-cols-2 gap-4">
              <div className="rounded-[2rem] border p-7">
                <div className="font-semibold text-lg">Photo Details</div>
                <div className="mt-4 grid gap-3">
                  <input className="border rounded-2xl px-4 py-3" placeholder="id (auto-generated if empty)"
                    value={photoForm.id} onChange={(e) => setPhotoForm({ ...photoForm, id: e.target.value })} />
                  <input className="border rounded-2xl px-4 py-3" placeholder="Image URL"
                    value={photoForm.url} onChange={(e) => setPhotoForm({ ...photoForm, url: e.target.value })} />
                  <input className="border rounded-2xl px-4 py-3" placeholder="Caption (optional)"
                    value={photoForm.caption} onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })} />

                  {photoForm.url && (
                    <div className="rounded-2xl border overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoForm.url} alt="Preview" className="w-full h-40 object-cover" />
                    </div>
                  )}

                  <div className="mt-1 flex flex-wrap gap-2">
                    <motion.button whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-black text-white font-semibold"
                      onClick={() => savePhoto("add")}>
                      <ImagePlus size={16} /> Add Photo
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border hover:bg-gray-50 font-semibold"
                      onClick={() => savePhoto("update")}>
                      <Pencil size={16} /> Update
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border hover:bg-gray-50 font-semibold"
                      onClick={() => savePhoto("delete")}>
                      <Trash2 size={16} /> Delete
                    </motion.button>
                  </div>

                  <div className="text-xs text-gray-500">
                    Paste any image URL • Delete/Update needs correct <b>id</b>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border p-7">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-lg">Gallery ({photos.length})</div>
                  <motion.button whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border text-sm hover:bg-gray-50"
                    onClick={loadPhotos}>
                    <RefreshCcw size={14} /> {galleryLoading ? "Loading..." : "Refresh"}
                  </motion.button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {photos.length === 0 ? (
                    <div className="col-span-2 text-sm text-gray-600">
                      {galleryLoading ? "Loading..." : "No photos yet"}
                    </div>
                  ) : (
                    photos.map((p) => (
                      <button
                        key={p.id}
                        className="group relative rounded-2xl border overflow-hidden hover:ring-2 hover:ring-black/10"
                        onClick={() => setPhotoForm({ ...p })}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={p.caption || "Gallery"} className="w-full h-28 object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute bottom-0 left-0 right-0 p-2 text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity truncate">
                          {p.caption || p.id}
                        </div>
                        <motion.div whileTap={{ scale: 0.9 }}
                          className="absolute top-1 right-1 bg-white/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => { e.stopPropagation(); setPhotoForm({ ...p }); savePhoto("delete"); }}>
                          <X size={12} />
                        </motion.div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
