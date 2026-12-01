import express from "express";
import crypto from "crypto";
import { protect, vendorOrAdmin } from "../middleware/auth.js";

const router = express.Router();

const ALLOWED_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

router.post("/image", protect, vendorOrAdmin, async (req, res) => {
  try {
    const supabaseUrl = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
    const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    const bucket = (process.env.SUPABASE_BUCKET || "product-images").trim();

    if (!supabaseUrl || !serviceKey) {
      return res.status(503).json({
        message:
          "Supabase Storage is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env, or paste an image URL.",
      });
    }

    const { contentType, base64Data } = req.body;
    const ext = ALLOWED_MIME[contentType];
    if (!ext) {
      return res.status(400).json({
        message: "Only JPG, PNG, WEBP, and GIF images are allowed.",
      });
    }

    if (typeof base64Data !== "string" || !base64Data.length) {
      return res.status(400).json({ message: "Image payload is required." });
    }

    // Strip optional data URI prefix
    const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");

    if (!buffer.length || buffer.length > MAX_BYTES) {
      return res.status(400).json({
        message: "Image must be non-empty and under 4 MB.",
      });
    }

    const fileKey = `products/${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
    const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${fileKey}`;

    const uploadRes = await fetch(uploadEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": contentType,
        "x-upsert": "true",
      },
      body: buffer,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return res.status(502).json({
        message: `Supabase upload failed (${uploadRes.status}): ${errText.slice(0, 200)}`,
      });
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${fileKey}`;
    res.status(201).json({ url: publicUrl, path: fileKey, bucket });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
