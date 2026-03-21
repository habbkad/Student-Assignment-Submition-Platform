const mongoose = require("mongoose");

const aiSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.ObjectId,
    ref: "users",
    required: true,
  },
  scope: {
    type: String,
    enum: ["assignment_feedback", "submission_precheck", "resource_qa"],
    required: true,
  },
  assignment: {
    type: mongoose.Schema.ObjectId,
    ref: "assignments",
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
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("ai_sessions", aiSessionSchema);
