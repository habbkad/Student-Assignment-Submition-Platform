const mongoose = require("mongoose");

const aiSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.ObjectId,
    ref: "users",
    required: true,
  },
  scope: {
    type: String,
    enum: ["assignment_feedback", "submission_precheck", "resource_qa", "assignment_coaching"],
    required: true,
  },
  assignment: {
    type: mongoose.Schema.ObjectId,
    ref: "assignments",
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "courses",
  },
  module: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "resources",
  },
  prompt: {
    type: String,
  },
  response: {
    type: mongoose.Schema.Types.Mixed,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
  },
}, { timestamps: true });

module.exports = mongoose.model("ai_sessions", aiSessionSchema);
