const mongoose = require("mongoose");

const assignment_schema = mongoose.Schema({
  title: {
    type: String,
    required: [true, "please add a title"],
  },
  indexNumber: {
    type: Number,
    required: [true, "Provide your index number"],
  },
  student: {
    type: mongoose.Schema.ObjectId,
    ref: "students",
    required: true,
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: "users",
    required: true,
  },
  gen: {
    type: Number,
    required: [true, "Please provide your index number"],
  },
  week: {
    type: String,
    required: true,
  },
  github_link: {
    type: String,
  },
  demo_link: {
    type: String,
  },
  topic: {
    type: String,
  },
  courseSlug: {
    type: String,
    lowercase: true,
    trim: true,
  },
  courseName: {
    type: String,
    trim: true,
  },
  moduleName: {
    type: String,
    trim: true,
  },
  pdfUrl: {
    type: String,
    required: [true, "please provide assignment file"],
  },
  approved: {
    type: Boolean,
    default: false,
  },
  comment: [{ tutor: String, comment: String }],
  finalFeedback: {
    type: String,
  },
  aiFeedbackDraft: {
    type: String,
  },
  extractedText: {
    type: String,
  },
  aiSignals: {
    completeness: Number,
    clarity: Number,
    repoQuality: Number,
    demoQuality: Number,
    rubricConfidence: Number,
    riskFlags: [String],
  },
  rubricScores: [
    {
      criterion: String,
      score: Number,
      rationale: String,
    },
  ],
  date: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("assignments", assignment_schema);
