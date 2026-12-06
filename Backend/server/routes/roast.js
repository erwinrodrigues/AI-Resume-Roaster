import { Router } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import Anthropic from "@anthropic-ai/sdk";
import { PDFParse } from "pdf-parse";
import { requireAuth } from "../auth.js";
import { getSupabase } from "../supabase.js";

const router = Router();

const PERSONA =
  "You are a witty, brutally honest resume reviewer. You are funny, specific, and useful. You never invent employers, dates, or metrics that are not in the resume.";

const TASK =
  "Read the resume below. Write a short roast of its weak spots, then give exactly three concrete suggestions the candidate can apply.";

const OUTPUT_FORMAT = `Return only a JSON object with this shape and no markdown:
{"roast":"string","suggestions":["string","string","string"]}`;

const roastLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many roasts. Try again later." },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      cb(new Error("PDF_ONLY"));
      return;
    }
    cb(null, true);
  },
});

function uploadResume(req, res, next) {
  upload.single("resume")(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Resume file is too large." });
    }
    return res.status(400).json({ error: "Upload a PDF resume." });
  });
}

async function resumeTextFromRequest(req) {
  if (req.file) {
    const parser = new PDFParse({ data: req.file.buffer });
    try {
      const result = await parser.getText();
      return { text: String(result.text || "").trim(), filename: req.file.originalname };
    } finally {
      await parser.destroy();
    }
  }

  return {
    text: String(req.body?.resumeText ?? "").trim(),
    filename: null,
  };
}

function parseRoast(text) {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed = JSON.parse(cleaned);
  const roast = typeof parsed.roast === "string" ? parsed.roast.trim() : "";
  const suggestions = Array.isArray(parsed.suggestions)
    ? parsed.suggestions.map((item) => String(item).trim()).filter(Boolean)
    : [];

  if (!roast || suggestions.length !== 3) {
    throw new Error("Roast JSON did not match the required shape.");
  }

  return { roast, suggestions };
}

router.get("/history", requireAuth, async (req, res) => {
  const supabase = getSupabase();
  if (!supabase) {
    console.error("Supabase is not configured.");
    return res.status(500).json({ error: "Failed to load roast history." });
  }

  const { data, error } = await supabase
    .from("roasts")
    .select("id, filename, roast, suggestions, created_at")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to load roast history." });
  }

  return res.json({ history: data });
});

router.post("/roast", roastLimiter, requireAuth, uploadResume, async (req, res) => {
  let resumeText = "";
  let filename = null;

  try {
    const extracted = await resumeTextFromRequest(req);
    resumeText = extracted.text;
    filename = extracted.filename;
  } catch (error) {
    console.error(error);
    return res.status(400).json({ error: "Could not read that PDF." });
  }

  if (!resumeText) {
    return res.status(400).json({ error: "Upload a PDF resume." });
  }

  if (resumeText.length < 200) {
    return res.status(400).json({
      error: "The resume must contain at least 200 characters of text.",
    });
  }

  if (resumeText.length > 12000) {
    return res.status(413).json({ error: "Resume text is too large." });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set.");
    return res.status(500).json({ error: "Failed to generate a roast." });
  }

  const supabase = getSupabase();
  if (!supabase) {
    console.error("Supabase is not configured.");
    return res.status(500).json({ error: "Failed to generate a roast." });
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 1000,
      system: PERSONA,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `Task:\n${TASK}` },
            { type: "text", text: `Output format:\n${OUTPUT_FORMAT}` },
            { type: "text", text: `User content:\n${resumeText}` },
          ],
        },
      ],
    });

    const block = response.content[0];
    if (!block || block.type !== "text") {
      console.error("The model did not return text.");
      return res.status(500).json({ error: "Failed to generate a roast." });
    }

    const roast = parseRoast(block.text);
    const { error } = await supabase.from("roasts").insert({
      user_id: req.user.id,
      user_email: req.user.email ?? null,
      filename,
      roast: roast.roast,
      suggestions: roast.suggestions,
    });

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Failed to generate a roast." });
    }

    return res.json(roast);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to generate a roast." });
  }
});

export default router;
