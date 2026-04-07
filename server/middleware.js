const jwt = require("jsonwebtoken");
const { TeamMember } = require("./models");

const JWT_SECRET = process.env.JWT_SECRET || "changeme_secret";

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(auth.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

async function requireTeamMember(req, res, next) {
  const teamId = req.params.teamId || req.body.team_id;
  if (!teamId) return next();
  const member = await TeamMember.findOne({ team_id: teamId, user_id: req.user.id });
  if (!member) return res.status(403).json({ error: "Not a team member" });
  req.teamMember = member;
  next();
}

module.exports = { authMiddleware, requireTeamMember, JWT_SECRET };
