// Vercel serverless function: draws a picture scene for the practice page tool.
// Holds the OpenAI API key (OPENAI_API_KEY in Vercel → Settings → Environment Variables).
// Optional settings (also in Environment Variables):
//   OPENAI_IMAGE_MODEL    which OpenAI image model to use (default: gpt-image-2, falls back to gpt-image-1)
//   OPENAI_IMAGE_QUALITY  low | medium | high (default: medium)
// Never put the key in index.html.

const ALLOWED_ORIGINS = [
  "https://slpcarrie.github.io",
  "https://hub.speechandlanguagekids.com",
  "https://speechandlanguagekids.com",
  "https://www.speechandlanguagekids.com",
];

// The two looks a scene can be drawn in.
const NO_TEXT = "Absolutely no text, letters, numbers, words, signs or labels anywhere in the picture. Scene: ";
const STYLE_LINE =
  "A black-and-white line art coloring page for kids. Clean, bold, smooth black outlines on a pure white background. " +
  "No shading, no gray tones, no color, no filled black areas, no hatching. Simple, friendly cartoon style with clear, " +
  "separate shapes that are easy to color and easy to point to. Everything is clearly visible and not cluttered. " + NO_TEXT;
const STYLE_COLOR =
  "A bright, cheerful full-color children's picture-book illustration. Friendly cartoon style with clean outlines and " +
  "flat, vivid colors on a light, simple background. Clear, separate shapes that are easy to point to and talk about. " +
  "Everything is clearly visible and not cluttered. " + NO_TEXT;

async function draw(model, size, prompt, style) {
  const r = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + process.env.OPENAI_API_KEY,
    },
    body: JSON.stringify({
      model,
      prompt: style + prompt,
      size,
      quality: process.env.OPENAI_IMAGE_QUALITY || "medium",
      n: 1,
    }),
  });
  let data = {};
  try { data = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, data };
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: "The OpenAI key isn't set up in Vercel yet." });

  const prompt = req.body && typeof req.body.prompt === "string" ? req.body.prompt.trim() : "";
  if (!prompt || prompt.length > 2000) return res.status(400).json({ error: "Missing or oversized picture description." });

  const style = req.body && req.body.color === true ? STYLE_COLOR : STYLE_LINE;
  const models = [process.env.OPENAI_IMAGE_MODEL || "gpt-image-2", "gpt-image-1"];
  const sizes = ["1536x1024", "1024x1024"];
  let last = null;
  try {
    for (const model of [...new Set(models)]) {
      for (const size of sizes) {
        last = await draw(model, size, prompt, style);
        const img = last.ok && last.data && last.data.data && last.data.data[0];
        if (img && img.b64_json) {
          return res.status(200).json({ b64: img.b64_json, mime: "image/png" });
        }
        const msg = ((last.data && last.data.error && last.data.error.message) || "").toLowerCase();
        const code = ((last.data && last.data.error && (last.data.error.code || last.data.error.type)) || "").toLowerCase();
        if (code.includes("moderation") || msg.includes("safety")) {
          return res.status(422).json({ error: "The image AI's safety filter declined this picture. Try asking for a different scene." });
        }
        // Size not supported by this model: try the next size. Model not available: try the next model.
        if (msg.includes("size")) continue;
        break;
      }
    }
  } catch (e) {
    return res.status(500).json({ error: "The picture couldn't be drawn (server error)." });
  }
  const detail = last && last.data && last.data.error && last.data.error.message;
  return res.status(502).json({ error: "The picture couldn't be drawn" + (detail ? ": " + detail : ".") });
};

// Drawing can take up to a minute.
module.exports.config = { maxDuration: 120 };
