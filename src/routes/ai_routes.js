const express = require("express");
const {
  createFeedbackDraft,
  precheckAssignment,
  askResources,
  coachAssignment,
} = require("../controllers/ai");
const { protect, authorize, active } = require("../middleware/auth");

const router = express.Router();

router
  .route("/assignments/precheck")
  .post(protect, authorize("student", "tutor"), active, precheckAssignment);

router
  .route("/assignments/:id/feedback-draft")
  .post(protect, authorize("tutor"), active, createFeedbackDraft);

router
  .route("/resources/ask")
  .post(protect, authorize("student", "tutor"), active, askResources);

router
  .route("/assignments/coach")
  .post(protect, authorize("student", "tutor"), active, coachAssignment);

module.exports = router;
