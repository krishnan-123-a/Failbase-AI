const router = require("express").Router();
const { nanoid } = require("nanoid");
const { Team, TeamMember, User } = require("../models");
const { authMiddleware, requireTeamMember } = require("../middleware");

// Get my teams
router.get("/", authMiddleware, async (req, res) => {
  try {
    const memberships = await TeamMember.find({ user_id: req.user.id }).populate("team_id");
    const teams = memberships.map((m) => ({
      ...m.team_id.toObject(),
      id: m.team_id._id,
      role: m.role,
    }));
    res.json(teams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single team - PUBLIC
router.get("/:teamId", async (req, res) => {
  try {
    const team = await Team.findById(req.params.teamId);
    if (!team) return res.status(404).json({ error: "Team not found" });
    res.json({ ...team.toObject(), id: team._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get team members - PUBLIC
router.get("/:teamId/members", async (req, res) => {
  try {
    const members = await TeamMember.find({ team_id: req.params.teamId }).populate("user_id", "display_name avatar_url");
    res.json(members.map((m) => ({
      id: m._id,
      role: m.role,
      joined_at: m.joined_at,
      user_id: m.user_id._id,
      profiles: { display_name: m.user_id.display_name, avatar_url: m.user_id.avatar_url },
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create team
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: "Name required" });
    const team = await Team.create({ name, description: description || null, invite_code: nanoid(8), created_by: req.user.id });
    await TeamMember.create({ team_id: team._id, user_id: req.user.id, role: "admin" });
    res.json({ ...team.toObject(), id: team._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Join team by invite code
router.post("/join", authMiddleware, async (req, res) => {
  try {
    const { invite_code } = req.body;
    const team = await Team.findOne({ invite_code });
    if (!team) return res.status(404).json({ error: "Invalid invite code" });
    const count = await TeamMember.countDocuments({ team_id: team._id });
    if (count >= 10) return res.status(400).json({ error: "Team is full (max 10 members)" });
    const existing = await TeamMember.findOne({ team_id: team._id, user_id: req.user.id });
    if (!existing) {
      await TeamMember.create({ team_id: team._id, user_id: req.user.id, role: "member" });
    }
    res.json({ team_id: team._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
