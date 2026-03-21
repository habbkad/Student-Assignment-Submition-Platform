const mongoose = require("mongoose");

const { Schema } = mongoose;

const resourceSchema = new Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "courses",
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
  topicSlug: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  topicName: {
    type: String,
    required: true,
    trim: true,
  },
  topicDescription: {
    type: String,
  },
  module: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  resourceLink: {
    type: String,
    required: true,
  },
  resource_text: {
    type: String,
  },
  week: {
    type: Number,
    required: true,
  },
  stack: {
    type: String,
    required: true,
  },
  accentColor: {
    type: String,
    default: "#2563eb",
  },
  locked: {
    type: Boolean,
  },
  time: {
    type: Date,
    default: Date.now(),
  },
});

const resourcesModel = mongoose.model("resources", resourceSchema);

module.exports = resourcesModel;
