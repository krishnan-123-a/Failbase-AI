const router = require("express").Router();
const Groq = require("groq-sdk");
const { authMiddleware } = require("../middleware");
const { Failure, TeamMember } = require("../models");

router.post("/", authMiddleware, async (req, res) => {
  try {
    const key = process.env.GROQ_API_KEY;
    if (!key) return res.status(500).json({ error: "AI not configured. Add GROQ_API_KEY to server/.env" });

    const { message, teamId } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });

    const groq = new Groq({ apiKey: key });

    // Build context from team failures if teamId provided
    let context = "";
    if (teamId) {
      const member = await TeamMember.findOne({ team_id: teamId, user_id: req.user.id });
      if (member) {
        const failures = await Failure.find({ team_id: teamId }).sort({ createdAt: -1 }).limit(20);
        if (failures.length) {
          context = `\n\nContext - Recent failures from this team:\n` +
            failures.map(f =>
              `- [${f.severity}] ${f.title} (${f.category}, ${f.status})${f.ai_summary ? `: ${f.ai_summary}` : ""}`
            ).join("\n");
        }
      }
    }

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are FailBot, an AI assistant for FailBase — a software failure tracking tool.
You help engineering teams understand their failures, identify patterns, suggest prevention strategies, and improve reliability.
Be concise, technical, and actionable. When team failure data is provided, reference it in your answers.`,
        },
        { role: "user", content: message + context },
      ],
      temperature: 0.7,
    });

    res.json({ reply: completion.choices[0]?.message?.content || "No response" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
