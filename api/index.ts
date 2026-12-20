import Groq from "groq-sdk";
import { createHash } from "node:crypto";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || "MISSING_API_KEY" });

export default async function handler(req: any, res: any) {
  res.setHeader("Content-Type", "application/json");

  if (req.method === "GET" && req.url === "/api/health") {
    return res.status(200).json({ status: "ok" });
  }

  let body = "";
  await new Promise((resolve, reject) => {
    req.on("data", (chunk: Buffer) => body += chunk.toString());
    req.on("end", resolve);
    req.on("error", reject);
  });

  const upstream = String(process.env.API_UPSTREAM || process.env.VITE_API_URL || "").replace(/\/+$/, "");
  const localPaths = ["/api/tts", "/api/tutor", "/api/grammar/analyze", "/api/grammar/verify", "/api/cloudinary-upload"];
  if (upstream && !localPaths.includes(req.url || "")) {
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(req.headers || {})) {
      if (["host", "content-length", "connection", "transfer-encoding"].includes(key) || value === undefined) continue;
      headers[key] = Array.isArray(value) ? value[0] : value;
    }
    try {
      const response = await fetch(`${upstream}${req.url}`, {
        method: req.method,
        headers,
        body: ["GET", "HEAD"].includes(req.method) || !body ? undefined : body,
      });
      const buffer = Buffer.from(await response.arrayBuffer());
      res.status(response.status);
      response.headers.forEach((value: string, key: string) => {
        if (!["content-length", "transfer-encoding", "connection"].includes(key)) res.setHeader(key, value);
      });
      return res.send(buffer);
    } catch (error) {
      console.error("[API proxy] Error:", error);
      return res.status(502).json({ error: "Backend no disponible" });
    }
  }

  if (req.method !== "POST") {
    return res.status(404).json({ error: "Not found" });
  }

  const data = JSON.parse(body || "{}");

  if (req.url === "/api/cloudinary-upload") {
    try {
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;
      if (!cloudName || !apiKey || !apiSecret) {
        return res.status(500).json({ ok: false, error: "cloudinary_not_configured" });
      }
      const raw = String(data.imageBase64 || data.fileBase64 || data.data || "");
      if (!raw) return res.status(400).json({ ok: false, error: "No se recibió archivo" });
      const folderBase = process.env.CLOUDINARY_UPLOAD_FOLDER || "teclingo";
      const folder = [folderBase, data.folder, data.email].filter(Boolean).join("/").replace(/[^a-zA-Z0-9/_@.\-]/g, "_");
      const parsed = /^data:([^;]+);base64,(.+)$/i.exec(raw);
      const mimeType = String(data.mimeType || parsed?.[1] || "image/jpeg");
      const dataUri = raw.startsWith("data:") ? raw : `data:${mimeType};base64,${parsed?.[2] || raw}`;
      const timestamp = Math.floor(Date.now() / 1000);
      const publicId = String(data.fileName || "").replace(/\.[^.]+$/, "") || undefined;
      const signedFields: Record<string, string | number> = { folder, timestamp };
      if (publicId) signedFields.public_id = publicId;
      const signature = createHash("sha1")
        .update(Object.entries(signedFields).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("&") + apiSecret)
        .digest("hex");
      const form = new FormData();
      form.append("file", dataUri);
      form.append("api_key", apiKey);
      form.append("timestamp", String(timestamp));
      form.append("signature", signature);
      form.append("folder", folder);
      form.append("resource_type", "auto");
      if (publicId) form.append("public_id", publicId);
      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
        method: "POST",
        body: form,
      });
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(String(uploadResult.error?.message || "cloudinary_upload_failed"));
      return res.status(200).json({ ok: true, fileUrl: uploadResult.secure_url, fileId: uploadResult.public_id, path: uploadResult.public_id, bucket: "cloudinary" });
    } catch (error) {
      console.error("[Cloudinary] Error:", error);
      return res.status(500).json({ ok: false, error: "cloudinary_upload_error", details: error instanceof Error ? error.message : "Error" });
    }
  }

  if (req.url === "/api/tts") {
    const { text, lang = "en-US" } = data;
    if (!text || typeof text !== "string" || !text.trim()) return res.status(400).json({ error: "Text is required" });
    try {
      const clean = text.trim().slice(0, 200);
      const tl = String(lang).toLowerCase().startsWith("es") ? "es" : "en";
      const q = encodeURIComponent(clean);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${q}&tl=${tl}&total=1&idx=0&textlen=${clean.length}&client=tw-ob&prev=input&ttsspeed=1`;
      const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!response.ok) return res.status(502).json({ error: "TTS upstream failed" });
      const audioBuffer = Buffer.from(await response.arrayBuffer());
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).send(audioBuffer);
    } catch (error) {
      console.error("[TTS] Error:", error);
      return res.status(500).json({ error: "TTS failed" });
    }
  }

  if (req.url === "/api/tutor") {
    const { message, history, systemPrompt, currentSpeed, conversationMode } = data;
    if (!message) return res.status(400).json({ error: "Message is required" });
    try {
      const mode = conversationMode || 'basic';
      let minWords = 0, maxWords = 0;
      if (mode === 'native') { minWords = 15; maxWords = 25; }
      else if (mode === 'casual') { minWords = 7; maxWords = 10; }
      else {
        const speed = parseFloat(currentSpeed) || 1.0;
        if (speed <= 0.60) { minWords = 1; maxWords = 3; }
        else if (speed <= 0.75) { minWords = 3; maxWords = 5; }
        else if (speed <= 0.88) { minWords = 5; maxWords = 10; }
        else { minWords = 10; maxWords = 15; }
      }
      const finalSystemPrompt = `CRITICAL: Your response MUST be between ${minWords} and ${maxWords} words. Count your words. DO NOT exceed ${maxWords} words. DO NOT write fewer than ${minWords} words. This is mandatory.`;
      const messages: any[] = [
        { role: "system", content: finalSystemPrompt || systemPrompt || "You are TECLINGO, an English tutor." }
      ];
      if (Array.isArray(history)) {
        history.forEach((h: any) => {
          if (h.role && h.parts) messages.push({ role: h.role === 'assistant' ? 'assistant' : 'user', content: h.parts.map((p: any) => p.text || "").join(" ") });
        });
      }
      messages.push({ role: "user", content: message });
      const result = await groq.chat.completions.create({ model: "llama-3.3-70b-versatile", messages: messages as any });
      const content = result.choices[0]?.message?.content || "Lo siento, no pude procesar.";
      return res.status(200).json({ content, sources: [] });
    } catch (error: any) {
      console.error("[Tutor] Error:", error);
      return res.status(200).json({ content: "An error occurred. Please try again.", fallback: true });
    }
  }

  if (req.url === "/api/grammar/analyze") {
    const { text, expertMode } = data;
    if (!text) return res.status(400).json({ error: "Text is required" });
    try {
      const prompt = expertMode
        ? `Analyze this English text for advanced style. Provide: 1. Quality score (0-100). 2. CEFR level (A1-C2). 3. Advanced style suggestion. Text: "${text}"`
        : `Analyze this English text. Provide: 1. Quality score (0-100). 2. CEFR level (A1-C2). 3. Brief style suggestion. Text: "${text}"`;
      const result = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: `You are an English grammar analyzer. Always respond with valid JSON: { "score": number (0-100), "cefr": string (A1/A2/B1/B2/C1/C2), "suggestion": string }. Output ONLY the JSON.` },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
      });
      const text2 = result.choices[0]?.message?.content;
      if (text2) return res.status(200).json(JSON.parse(text2));
      return res.status(200).json({ score: 75, cefr: "B1", suggestion: "Good effort." });
    } catch (error) {
      console.error("[Grammar Analyze] Error:", error);
      const sample = text.trim();
      let score = 80, cefr = "A2", suggestion = "Good work!";
      if (sample.length < 15) { score = 70; cefr = "A1"; suggestion = "Add more details."; }
      else if (sample.length < 40) { score = 80; cefr = "A2"; suggestion = "Try adding complexity."; }
      else if (sample.length < 80) { score = 85; cefr = "B1"; suggestion = "Nice structure!"; }
      else if (sample.length < 120) { score = 90; cefr = "B2"; suggestion = "Excellent!"; }
      else { score = 95; cefr = "C1"; suggestion = "Superb!"; }
      return res.status(200).json({ score, cefr, suggestion, fallback: true });
    }
  }

  if (req.url === "/api/grammar/verify") {
    const { spanish, studentEnglish, targetEnglish } = data;
    try {
      const prompt = `Evaluate the translation. Spanish: "${spanish}". Student: "${studentEnglish}". Reference: "${targetEnglish}"`;
      const result = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: `You are an evaluator. Respond with JSON: { "score": number (0-100), "details": string }. Only JSON.` },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
      });
      const text2 = result.choices[0]?.message?.content;
      if (text2) return res.status(200).json(JSON.parse(text2));
      return res.status(200).json({ score: 70, details: "Revisa la concordancia verbal." });
    } catch (error) {
      console.error("[Grammar Verify] Error:", error);
      const cleanStudent = (studentEnglish || "").toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
      const cleanTarget = (targetEnglish || "").toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
      if (cleanStudent === cleanTarget) return res.status(200).json({ score: 100, details: "Perfect!", fallback: true });
      const sWords = cleanStudent.split(/\s+/);
      const tWords = cleanTarget.split(/\s+/);
      const matches = tWords.filter((w: string) => sWords.includes(w)).length;
      const score = Math.max(30, Math.round((matches / Math.max(tWords.length, 1)) * 100));
      let details = `${Math.round((matches / Math.max(tWords.length, 1)) * 100)}% match with "${targetEnglish}".`;
      if (score >= 90) details += " Excellent!";
      else if (score >= 70) details += " Check word order.";
      else details += " Compare with the reference.";
      return res.status(200).json({ score, details, fallback: true });
    }
  }

  return res.status(404).json({ error: "Not found" });
}
