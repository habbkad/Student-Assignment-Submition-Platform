const mongoose = require("mongoose");

const assignmentTemplateSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "courses",
      required: true,
      index: true,
    },
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "resources",
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    week: { type: String, required: true, trim: true },
    brief: { type: String, required: true, trim: true },
    deliverables: {
      type: [{ type: String, trim: true }],
      default: [],
      validate: {
        validator: (items) => items.every(Boolean),
        message: "deliverables cannot contain empty values",
      },
    },
    isPublished: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
  },
  { timestamps: true },
);

module.exports = mongoose.model(
  "assignment_templates",
  assignmentTemplateSchema,
);
