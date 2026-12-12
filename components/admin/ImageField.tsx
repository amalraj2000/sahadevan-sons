"use client";
import { useState } from "react";
import { uploadImageAction } from "@/app/admin/actions";
import { ProductImage } from "../ProductImage";

export function ImageField({ defaultValue, error }: { defaultValue: string | null; error?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setMsg(null);
    const fd = new FormData(); fd.append("file", file);
    const r = await uploadImageAction(fd);
    setBusy(false);
    if (r.url) setUrl(r.url); else setMsg(r.error ?? "Upload failed");
    e.target.value = "";
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        <ProductImage src={url || null} alt="Preview" className="h-20 w-20 shrink-0 rounded-lg border border-line" />
        <div className="flex-1 space-y-2">
          <input id="imageUrl" name="imageUrl" className="input" placeholder="Image link (https://…) or upload" value={url} onChange={(e) => setUrl(e.target.value)} />
          <label className="btn btn-outline cursor-pointer text-sm">
            {busy ? "Uploading…" : "Upload image"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={busy} />
          </label>
          {url && <button type="button" className="ml-2 text-sm text-muted underline" onClick={() => setUrl("")}>Remove</button>}
        </div>
      </div>
      <p className="text-xs text-muted">JPG, PNG or WebP, up to 1 MB.</p>
      {(msg || error) && <p className="text-xs font-medium text-brand-dark">{msg || error}</p>}
    </div>
  );
}
