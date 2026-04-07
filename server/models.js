const mongoose = require("mongoose");
const { Schema } = mongoose;

// User
const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  display_name: { type: String, default: "" },
  avatar_url: { type: String, default: null },
}, { timestamps: true });

// Team
const teamSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: null },
  invite_code: { type: String, required: true, unique: true },
  created_by: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

// Team Member
const teamMemberSchema = new Schema({
  team_id: { type: Schema.Types.ObjectId, ref: "Team", required: true },
  user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
  role: { type: String, enum: ["member", "lead", "admin"], default: "member" },
  joined_at: { type: Date, default: Date.now },
});
teamMemberSchema.index({ team_id: 1, user_id: 1 }, { unique: true });

// Failure
const failureSchema = new Schema({
  team_id: { type: Schema.Types.ObjectId, ref: "Team", required: true },
  title: { type: String, required: true },
  category: { type: String, enum: ["API", "Database", "Frontend", "Deployment", "Infra", "Third-party"], required: true },
  severity: { type: String, enum: ["Critical", "High", "Medium", "Low"], required: true },
  what_broke: { type: String, required: true },
  reproduction_steps: { type: String, default: null },
  error_logs: { type: String, default: null },
  root_cause: { type: String, default: null },
  fix_implemented: { type: Boolean, default: false },
  fix_description: { type: String, default: null },
  resolution_time: { type: String, enum: ["<1h", "1-4h", "1day", "1week", "1month", null], default: null },
  impact: [{ type: String, enum: ["Prod down", "Data loss", "Perf degradation", "User complaint"] }],
  status: { type: String, enum: ["open", "resolved"], default: "open" },
  reported_by: { type: Schema.Types.ObjectId, ref: "User", required: true },
  resolved_by: { type: Schema.Types.ObjectId, ref: "User", default: null },
  upvotes: [{ type: Schema.Types.ObjectId, ref: "User" }],
  screenshots: [{ type: String }], // base64 or URLs
  ai_summary: { type: String, default: null },
  ai_prevention_steps: [String],
  ai_tags: [String],
  ai_impact_score: { type: Number, min: 1, max: 10, default: null },
  ai_root_cause_class: { type: String, default: null },
}, { timestamps: true });

// Failure Comment
const commentSchema = new Schema({
  failure_id: { type: Schema.Types.ObjectId, ref: "Failure", required: true },
  user_id: { type: Schema.Types.ObjectId, ref: "User", default: null },
  guest_name: { type: String, default: null },
  content: { type: String, required: true },
}, { timestamps: true });

module.exports = {
  User: mongoose.model("User", userSchema),
  Team: mongoose.model("Team", teamSchema),
  TeamMember: mongoose.model("TeamMember", teamMemberSchema),
  Failure: mongoose.model("Failure", failureSchema),
  Comment: mongoose.model("Comment", commentSchema),
};
