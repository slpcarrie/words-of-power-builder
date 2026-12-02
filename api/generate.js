// Vercel serverless function for the Words of Power Builder.
// Holds the Anthropic API key (ANTHROPIC_API_KEY in Vercel → Settings → Environment Variables).
// Never put the key in index.html.

const ALLOWED_ORIGINS = [
  "https://slpcarrie.github.io",
  "https://hub.speechandlanguagekids.com",
  "https://speechandlanguagekids.com",
  "https://www.speechandlanguagekids.com",
];

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const prompt = req.body && typeof req.body.prompt === "string" ? req.body.prompt : "";
  if (!prompt || prompt.length > 40000) return res.status(400).json({ error: "Missing or oversized prompt" });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 16000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || "Upstream error" });
    const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
    if (!text.trim()) {
      return res.status(502).json({ error: "The AI sent back an empty answer (" + (data.stop_reason || "unknown reason") + "). Please try again." });
    }
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
};

// Give Claude up to 60 seconds to write a full page.
module.exports.config = { maxDuration: 60 };
