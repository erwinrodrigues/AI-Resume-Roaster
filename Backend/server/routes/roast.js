import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const PROMPT =
  "You are a witty, brutally honest resume reviewer. Read this resume and provide a short roast that is funny but also genuinely useful. End with three concrete suggestions.";

router.post("/roast", async (req, res) => {
  const resumeText = String(req.body?.resumeText ?? "").trim();

  if (resumeText.length < 200) {
    return res.status(400).json({
      error: "resumeText is required and must be at least 200 characters.",
    });
  }

  if (resumeText.length > 12000) {
    return res.status(413).json({ error: "Resume text is too large." });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set.");
    return res.status(500).json({ error: "Failed to generate a roast." });
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: `${PROMPT}\n\n${resumeText}`,
        },
      ],
    });

    const block = response.content[0];
    if (!block || block.type !== "text") {
      console.error("The model did not return text.");
      return res.status(500).json({ error: "Failed to generate a roast." });
    }

    return res.json({ roast: block.text });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to generate a roast." });
  }
});

export default router;
