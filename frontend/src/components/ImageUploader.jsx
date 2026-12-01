"use client";
import { useState } from "react";
import { api } from "../lib/api";
import { useMarketplace } from "../context/MarketplaceContext";
import { fallbackProductImage } from "../data/constants";

export default function ImageUploader({ value, onChange, label = "Product Image" }) {
  const { showToast } = useMarketplace();
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      showToast("Please select a JPG, PNG, WEBP, or GIF image", "warn");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast("Image must be under 4 MB", "warn");
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const res = await api.uploadImage({
        fileName: file.name,
        contentType: file.type,
        base64Data,
      });
      onChange(res.url);
      showToast("Uploaded image to Supabase bucket!");
    } catch (err) {
      showToast(err.message || "Upload failed", "warn");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <label className="block font-bold text-slate-500 uppercase text-[11px]">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="url"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... or upload to Supabase bucket"
          className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-brand-500"
        />
        <label className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-brand-500 text-white text-[11px] font-bold cursor-pointer shrink-0 transition-colors">
          {uploading ? "Uploading..." : "Upload Bucket"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
      {value && (
        <img
          src={value}
          alt="Preview"
          onError={(e) => {
            e.currentTarget.src = fallbackProductImage("Preview");
          }}
          className="w-20 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
        />
      )}
    </div>
  );
}
