const router = require("express").Router();
const { Failure, Team } = require("../models");

// GET /api/public/failures - all failures from all teams, public
router.get("/failures", async (req, res) => {
  try {
    const { search, category, severity, status, page = 1, limit = 20 } = req.query;

    const query = {};
    if (category && category !== "all") query.category = category;
    if (severity && severity !== "all") query.severity = severity;
    if (status && status !== "all") query.status = status;
    if (search) query.title = { $regex: search, $options: "i" };

    const skip = (Number(page) - 1) * Number(limit);
    const [failures, total] = await Promise.all([
      Failure.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).populate("team_id", "name"),
      Failure.countDocuments(query),
    ]);

    res.json({
      failures: failures.map(f => ({
        ...f.toObject(),
        id: f._id,
        created_at: f.createdAt,
        team_name: f.team_id?.name || "Unknown",
      })),
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
