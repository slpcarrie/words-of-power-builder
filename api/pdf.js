// Vercel serverless function: saves a finished practice-page PDF to Vercel Blob storage
// and returns a normal web address for it, so it can open in any browser or app
// (the Mighty Networks app can't open PDFs the tool builds on the fly).
// Setup: Vercel → this project → Storage → create a Blob store and connect it to the project.
// That adds BLOB_READ_WRITE_TOKEN automatically. Saved PDFs delete themselves after 7 days.

const { put } = require("@vercel/blob");

const ALLOWED_ORIGINS = [
  "https://slpcarrie.github.io",
  "https://hub.speechandlanguagekids.com",
  "https://speechandlanguagekids.com",
  "https://www.speechandlanguagekids.com",
];
const MAX_BYTES = 4 * 1024 * 1024; // Vercel accepts uploads up to about 4.5 MB

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: "PDF storage isn't set up in Vercel yet." });

  try {
    // Read the raw PDF bytes.
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BYTES) return res.status(413).json({ error: "This PDF is too large to save." });
      chunks.push(chunk);
    }
    const pdf = Buffer.concat(chunks);
    if (pdf.slice(0, 5).toString() !== "%PDF-") return res.status(400).json({ error: "That isn't a PDF." });

    const raw = String((req.query && req.query.name) || "practice-page.pdf");
    const name = raw.replace(/[^a-z0-9.-]/gi, "-").replace(/-+/g, "-").slice(0, 80).replace(/(\.pdf)?$/i, ".pdf");

    const blob = await put("practice-pages/" + name, pdf, {
      access: "public",
      contentType: "application/pdf",
      addRandomSuffix: true,
      ttlDays: 7,
    });
    return res.status(200).json({ url: blob.url });
  } catch (e) {
    return res.status(500).json({ error: "The PDF couldn't be saved. Please try again." });
  }
};

module.exports.config = { maxDuration: 30 };
