const express = require("express");
const {
  get_all_courses,
  create_course,
  create_course_module,
  seed_sample_courses,
} = require("../controllers/courses");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router
  .route("/")
  .get(protect, authorize("tutor", "student"), get_all_courses)
  .post(protect, authorize("tutor"), create_course);

router
  .route("/seed-sample")
  .post(protect, authorize("tutor"), seed_sample_courses);

router
  .route("/:courseId/modules")
  .post(protect, authorize("tutor"), create_course_module);

module.exports = router;
