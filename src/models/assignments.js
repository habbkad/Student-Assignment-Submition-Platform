const mongoose = require("mongoose");

const assignment_schema = new mongoose.Schema({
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
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "courses",
    index: true,
  },
  module: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "resources",
    index: true,
  },
  assignmentTemplate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "assignment_templates",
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
    trim: true,
  },
  attachments: [
    {
      url: { type: String, required: true, trim: true },
      originalName: { type: String, trim: true },
      mimeType: { type: String, trim: true },
      size: { type: Number, min: 0 },
      uploadedAt: { type: Date, default: Date.now },
    },
  ],
  approved: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
    enum: ["submitted", "in_review", "changes_requested", "approved"],
    default: "submitted",
    index: true,
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  comment: [
    {
      tutor: String,
      tutorUser: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
      comment: { type: String, trim: true },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "users",
  },
  reviewedAt: Date,
  reviewHistory: [
    {
      reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
      approved: { type: Boolean, required: true },
      feedback: { type: String, trim: true },
      reviewedAt: { type: Date, default: Date.now },
    },
  ],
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
}, { timestamps: true });

module.exports = mongoose.model("assignments", assignment_schema);
