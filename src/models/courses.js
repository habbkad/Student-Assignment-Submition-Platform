const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    default: "Frontend",
  },
  stack: {
    type: String,
    default: "Frontend",
  },
  level: {
    type: String,
    default: "Beginner",
  },
  accentColor: {
    type: String,
    default: "#2563eb",
    trim: true,
  },
  learningOutcomes: {
    type: [{ type: String, trim: true }],
    default: [],
  },
  tags: {
    type: [{ type: String, lowercase: true, trim: true }],
    default: [],
  },
  published: {
    type: Boolean,
    default: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "users",
  },
}, { timestamps: true });

module.exports = mongoose.model("courses", courseSchema);
