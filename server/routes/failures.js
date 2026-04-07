const router = require("express").Router({ mergeParams: true });
const { Failure, Comment } = require("../models");
const { authMiddleware, requireTeamMember } = require("../middleware");
const Groq = require("groq-sdk");

function getGroq() {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  return new Groq({ apiKey: key });
}

// PUBLIC - Get failures for a team
router.get("/", async (req, res) => {
  try {
    const failures = await Failure.find({ team_id: req.params.teamId }).sort({ createdAt: -1 });
    res.json(failures.map(f => ({ ...f.toObject(), id: f._id, created_at: f.createdAt, updated_at: f.updatedAt })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBLIC - Get single failure
router.get("/:failureId", async (req, res) => {
  try {
    const failure = await Failure.findById(req.params.failureId);
    if (!failure) return res.status(404).json({ error: "Not found" });
    res.json({ ...failure.toObject(), id: failure._id, created_at: failure.createdAt, updated_at: failure.updatedAt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PROTECTED - Create failure (team members only)
router.post("/", authMiddleware, requireTeamMember, async (req, res) => {
  try {
    const failure = await Failure.create({ ...req.body, team_id: req.params.teamId, reported_by: req.user.id });
    res.json({ ...failure.toObject(), id: failure._id, created_at: failure.createdAt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PROTECTED - Update failure (team members only)
router.patch("/:failureId", authMiddleware, requireTeamMember, async (req, res) => {
  try {
    const failure = await Failure.findByIdAndUpdate(req.params.failureId, req.body, { new: true });
    res.json({ ...failure.toObject(), id: failure._id, created_at: failure.createdAt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBLIC - Get comments
router.get("/:failureId/comments", async (req, res) => {
  try {
    const comments = await Comment.find({ failure_id: req.params.failureId })
      .sort({ createdAt: 1 })
      .populate("user_id", "display_name");
    res.json(comments.map(c => ({
      id: c._id,
      content: c.content,
      created_at: c.createdAt,
      guest_name: c.guest_name,
      profiles: c.user_id ? { display_name: c.user_id.display_name } : { display_name: c.guest_name || "Anonymous" },
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBLIC - Add comment (anyone can comment, guests provide a name)
router.post("/:failureId/comments", async (req, res) => {
  try {
    const { content, guest_name } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: "Content required" });

    // Check if request has a valid token (optional auth)
    let userId = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      try {
        const jwt = require("jsonwebtoken");
        const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET || "changeme_secret");
        userId = decoded.id;
      } catch { /* guest */ }
    }

    const comment = await Comment.create({
      failure_id: req.params.failureId,
      user_id: userId || null,
      guest_name: userId ? null : (guest_name?.trim() || "Anonymous"),
      content: content.trim(),
    });

    const populated = userId ? await comment.populate("user_id", "display_name") : comment;
    res.json({
      id: populated._id,
      content: populated.content,
      created_at: populated.createdAt,
      guest_name: populated.guest_name,
      profiles: { display_name: userId ? populated.user_id?.display_name : (populated.guest_name || "Anonymous") },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PROTECTED - AI analyze (team members only)
router.post("/:failureId/analyze", authMiddleware, requireTeamMember, async (req, res) => {
  try {
    const groq = getGroq();
    if (!groq) return res.status(500).json({ error: "AI not configured" });

    const { title, category, severity, whatBroke, reproductionSteps, errorLogs, rootCause, impact } = req.body;

    const prompt = `Analyze this software failure and provide structured insights:
Title: ${title}
Category: ${category}
Severity: ${severity}
What broke: ${whatBroke}
${reproductionSteps ? `Steps to reproduce: ${reproductionSteps}` : ""}
${errorLogs ? `Error logs: ${errorLogs}` : ""}
${rootCause ? `Root cause: ${rootCause}` : ""}
${impact?.length ? `Impact: ${impact.join(", ")}` : ""}

Respond with ONLY a valid JSON object with these fields:
- summary: A 1-line executive summary (max 100 chars)
- prevention_steps: An array of exactly 3 actionable prevention steps
- tags: An array of 3-5 relevant tags (lowercase)
- impact_score: A number from 1-10
- root_cause_class: A short classification (e.g. "Configuration Error", "Race Condition")`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are a senior software reliability engineer. Always respond with valid JSON only, no markdown, no code blocks." },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
    });

    let content = completion.choices[0]?.message?.content || "";
    content = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const analysis = JSON.parse(content);

    await Failure.findByIdAndUpdate(req.params.failureId, {
      ai_summary: analysis.summary,
      ai_prevention_steps: analysis.prevention_steps,
      ai_tags: analysis.tags,
      ai_impact_score: Math.min(10, Math.max(1, Math.round(analysis.impact_score))),
      ai_root_cause_class: analysis.root_cause_class,
    });

    res.json({ success: true, analysis });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
